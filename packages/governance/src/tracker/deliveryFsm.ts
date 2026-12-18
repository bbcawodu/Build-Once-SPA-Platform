import { DELIVERY_EVENTS, DELIVERY_LABEL_SPECS, DELIVERY_STATES } from './deliveryTypes.ts';
import type {
  DeliveryEvent,
  DeliveryLabelSpec,
  DeliveryState,
  DeliveryTransitionInput,
  DeliveryTransitionPlan,
} from './deliveryTypes.ts';

export { DELIVERY_EVENTS, DELIVERY_LABEL_SPECS, DELIVERY_STATES };
export type {
  DeliveryEvent,
  DeliveryLabelSpec,
  DeliveryState,
  DeliveryTransitionInput,
  DeliveryTransitionPlan,
};

function formatVerificationFailedComment(input: DeliveryTransitionInput): string {
  const lines = [
    '### 🚨 Post-Deploy Verification Failed (`delivery:verification-failed`)',
    '',
    `- **Commit:** \`${input.commitSha ?? 'unknown'}\``,
    ...(input.liveUrl ? [`- **Live URL:** ${input.liveUrl}`] : []),
    ...(input.packageSpec ? [`- **Package:** \`${input.packageSpec}\``] : []),
    `- **Reason:** ${input.failureReason?.trim() || 'Live regression check failed.'}`,
    ...(input.runUrl ? [`- **CI Run:** ${input.runUrl}`] : []),
    '',
    'This ticket has been automatically marked `delivery:verification-failed` (and reopened if closed) until a remediation PR passes live verification.',
  ];
  return lines.join('\n');
}

function formatLiveVerifiedComment(input: DeliveryTransitionInput): string {
  const lines = [
    '### ✅ Live Delivery Verified (`delivery:live-verified`)',
    '',
    `- **Commit:** \`${input.commitSha ?? 'unknown'}\``,
    ...(input.liveUrl ? [`- **Live URL:** ${input.liveUrl}`] : []),
    ...(input.packageSpec ? [`- **Package:** \`${input.packageSpec}\``] : []),
    ...(input.runUrl ? [`- **CI Run:** ${input.runUrl}`] : []),
    '',
    'Post-deploy live verification succeeded; transitioning ticket to `delivery:live-verified` and closing.',
  ];
  return lines.join('\n');
}

/** Extracts deduplicated, ascending GitHub issue numbers from `Closes/Fixes/Resolves/Refs #N` text. */
export function extractDeliveryIssueNumbers(text: string): number[] {
  const matches = new Set<number>();
  const regex = /\b(?:close[sd]?|fix(?:e[sd])?|resolve[sd]?|refs?)\s+#(\d+)\b/gi;

  for (const match of text.matchAll(regex)) {
    const parsed = Number(match[1]);
    if (Number.isSafeInteger(parsed) && parsed > 0) matches.add(parsed);
  }

  return [...matches].sort((a, b) => a - b);
}

/** Resolves the active `DeliveryState` label from an issue's label list, if any. */
export function resolveCurrentDeliveryState(
  labels: readonly string[],
): DeliveryState | undefined {
  const stateSet = new Set<string>(DELIVERY_STATES);
  const found = labels.find((label) => stateSet.has(label));
  return found as DeliveryState | undefined;
}

/** Pure deterministic 5-state FSM transition planner enforcing single-state label exclusion. */
export function computeDeliveryTransition(
  input: DeliveryTransitionInput,
): DeliveryTransitionPlan {
  let nextState: DeliveryState;
  if (input.event === 'pr-opened') {
    nextState =
      input.currentState === 'delivery:verification-failed'
        ? 'delivery:remediating'
        : 'delivery:in-progress';
  } else if (input.event === 'fix-pr-opened') {
    nextState = 'delivery:remediating';
  } else if (input.event === 'pr-merged') {
    nextState = 'delivery:merged-pending-prod';
  } else if (input.event === 'verification-failed') {
    nextState = 'delivery:verification-failed';
  } else {
    nextState = 'delivery:live-verified';
  }

  const labelsToRemove = DELIVERY_STATES.filter((state) => state !== nextState);
  const reopenIssue =
    nextState === 'delivery:verification-failed' && Boolean(input.issueWasClosed);
  const closeIssue =
    nextState === 'delivery:live-verified' && !input.issueWasClosed;

  let commentBody: string | undefined;
  if (nextState === 'delivery:verification-failed') {
    commentBody = formatVerificationFailedComment(input);
  } else if (nextState === 'delivery:live-verified') {
    commentBody = formatLiveVerifiedComment(input);
  }

  return {
    previousState: input.currentState,
    nextState,
    labelToAdd: nextState,
    labelsToRemove,
    reopenIssue,
    closeIssue,
    commentBody,
  };
}
