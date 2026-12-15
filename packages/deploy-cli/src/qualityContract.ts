import fs from 'node:fs/promises';
import path from 'node:path';

export const PR_COMMENT_MARKER = '<!-- build-once-spa-preview-comment -->';

export const REQUIRED_PR_TEMPLATE_SECTIONS: readonly string[] = Object.freeze([
  'PR Checklist',
  'Overview',
  'Description',
  'Reviewer Roles',
  'Testing Instructions',
  'Operational Readiness Checklist',
]);

/** Deployment metadata rendered into an idempotent GitHub PR preview status comment. */
export interface RenderPrCommentInput {
  previewUrl: string;
  manifestUrl: string;
  commitSha: string;
  retentionDays?: number;
  verified?: boolean;
}

export function renderPrPreviewComment(input: RenderPrCommentInput): string {
  const retentionDays = input.retentionDays ?? 14;
  const statusLine =
    input.verified === undefined
      ? '- **Smoke Verification:** Pending'
      : input.verified
        ? '- **Smoke Verification:** Passed (`version.json` SHA + deep-link rewrite verified)'
        : '- **Smoke Verification:** Failed — inspect workflow logs before merging';

  return [
    PR_COMMENT_MARKER,
    '### Live PR Preview Deployed',
    '',
    `- **Preview URL:** ${input.previewUrl}`,
    `- **Build Manifest:** ${input.manifestUrl}`,
    `- **Commit:** \`${input.commitSha.slice(0, 8)}\``,
    statusLine,
    `- **Retention:** Automatically expires ${retentionDays} days after last update via S3 lifecycle rule.`,
  ].join('\n');
}

/** Outcome of checking `.github/PULL_REQUEST_TEMPLATE.md` against mandatory review sections. */
export interface PrTemplateValidationResult {
  ok: boolean;
  missingSections: string[];
}

export function validatePrTemplateContent(
  markdown: string,
): PrTemplateValidationResult {
  const missingSections = REQUIRED_PR_TEMPLATE_SECTIONS.filter((section) => {
    const headingPattern = new RegExp(`^##\\s+${section}`, 'mi');
    return !headingPattern.test(markdown);
  });

  return {
    ok: missingSections.length === 0,
    missingSections,
  };
}

export async function checkRepoQualityContract(
  repoRoot: string,
): Promise<{ ok: boolean; templatePath: string; missingSections: string[] }> {
  const templatePath = path.join(repoRoot, '.github', 'PULL_REQUEST_TEMPLATE.md');
  try {
    const content = await fs.readFile(templatePath, 'utf8');
    const result = validatePrTemplateContent(content);
    return {
      ok: result.ok,
      templatePath,
      missingSections: result.missingSections,
    };
  } catch {
    return {
      ok: false,
      templatePath,
      missingSections: [...REQUIRED_PR_TEMPLATE_SECTIONS],
    };
  }
}
