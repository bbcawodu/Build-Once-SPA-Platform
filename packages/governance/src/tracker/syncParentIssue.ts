import { DEFAULT_TICKET_SYNC_POLICY } from '../config/defaults.ts';
import type { ResolvedGovernanceConfig } from '../config/types.ts';
import type { IssueRef, IssueTrackerAdapter, ParentSyncResult, SubIssueNode } from './types.ts';

function formatRef(ref: IssueRef): string {
  return `${ref.owner}/${ref.repo}#${ref.number}`;
}

function renderProgressComment(
  marker: string,
  subIssues: readonly SubIssueNode[],
  allClosed: boolean,
): string {
  const closedCount = subIssues.filter((s) => s.state === 'CLOSED').length;
  const header = allClosed
    ? `### ✅ All ${closedCount}/${subIssues.length} Sub-Issues Complete`
    : `### 🔄 Sub-Issue Rollup Progress: **${closedCount}/${subIssues.length}** Complete`;

  const rows = subIssues.map((sub) => {
    const box = sub.state === 'CLOSED' ? '[x]' : '[ ]';
    return `- ${box} ${formatRef(sub.ref)} — ${sub.title}`;
  });

  return [marker, header, '', ...rows].join('\n');
}

/** Evaluates a sub-issue's parent Epic, updates its idempotent progress comment, and auto-closes when 100% done. */
export async function syncParentIssue(
  adapter: IssueTrackerAdapter,
  target: IssueRef,
  policy: ResolvedGovernanceConfig['ticketSync'] = DEFAULT_TICKET_SYNC_POLICY,
  dryRun = false,
): Promise<ParentSyncResult> {
  const hierarchy = await adapter.getIssueHierarchy(target);
  if (!hierarchy.parent) {
    return {
      ok: true,
      hasParent: false,
      closedCount: 0,
      totalCount: 0,
      closedParent: false,
      updatedComment: false,
      summary: `${formatRef(target)} has no parent issue; nothing to sync.`,
    };
  }

  const { parent } = hierarchy;
  const subIssues = parent.subIssues;
  const closedCount = subIssues.filter((s) => s.state === 'CLOSED').length;
  const totalCount = subIssues.length;

  const allClosed = totalCount > 0 && closedCount === totalCount;
  const shouldClose = allClosed && policy.autoCloseParent && parent.state !== 'CLOSED';
  const parentRefLabel = formatRef(parent.ref);

  let updatedComment = false;
  if (policy.idempotentProgressComment && !dryRun) {
    const commentBody = renderProgressComment(policy.progressCommentMarker, subIssues, allClosed);
    await adapter.upsertMarkedComment(parent.ref, policy.progressCommentMarker, commentBody);
    updatedComment = true;
  }

  let closedParent = false;
  if (shouldClose && !dryRun) {
    await adapter.updateIssueState(parent.ref, 'closed');
    closedParent = true;
  }

  const summary = closedParent
    ? `Closed parent ${parentRefLabel} (${closedCount}/${totalCount} sub-issues complete).`
    : `Synced parent ${parentRefLabel} (${closedCount}/${totalCount} sub-issues complete${dryRun ? ', dry-run' : ''}).`;

  return {
    ok: true,
    hasParent: true,
    parentRef: parentRefLabel,
    closedCount,
    totalCount,
    closedParent,
    updatedComment,
    summary,
  };
}
