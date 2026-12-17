import fs from 'node:fs/promises';
import path from 'node:path';
import { DEFAULT_PR_POLICY } from '../config/defaults.ts';

/** Default HTML comment marker used for idempotent live PR preview comments. */
export const PR_COMMENT_MARKER = DEFAULT_PR_POLICY.previewCommentMarker;

/** Default required markdown sections verified inside `.github/PULL_REQUEST_TEMPLATE.md`. */
export const REQUIRED_PR_TEMPLATE_SECTIONS: readonly string[] = Object.freeze([
  ...DEFAULT_PR_POLICY.requiredTemplateSections,
]);

/** Deployment metadata rendered into an idempotent GitHub PR preview status comment. */
export interface RenderPrCommentInput {
  readonly previewUrl: string;
  readonly manifestUrl: string;
  readonly commitSha: string;
  readonly retentionDays?: number;
  readonly verified?: boolean;
  readonly commentMarker?: string;
}

/** Outcome of checking a PR template or PR body against required section headings. */
export interface PrTemplateValidationResult {
  readonly ok: boolean;
  readonly missingSections: readonly string[];
}

/** Parameterized options for checking repository PR template hygiene. */
export interface RepoQualityContractOptions {
  readonly templatePaths?: readonly string[];
  readonly requiredTemplateSections?: readonly string[];
}

/** Structured outcome returned by `checkRepoQualityContract`. */
export interface RepoQualityContractResult {
  readonly ok: boolean;
  readonly templatePath: string;
  readonly missingSections: readonly string[];
}

export function renderPrPreviewComment(input: RenderPrCommentInput): string {
  const retentionDays = input.retentionDays ?? DEFAULT_PR_POLICY.previewRetentionDays;
  const marker = input.commentMarker ?? PR_COMMENT_MARKER;
  const statusLine =
    input.verified === undefined
      ? '- **Smoke Verification:** Pending'
      : input.verified
        ? '- **Smoke Verification:** Passed (`version.json` SHA + deep-link rewrite verified)'
        : '- **Smoke Verification:** Failed — inspect workflow logs before merging';

  return [
    marker,
    '### Live PR Preview Deployed',
    '',
    `- **Preview URL:** ${input.previewUrl}`,
    `- **Build Manifest:** ${input.manifestUrl}`,
    `- **Commit:** \`${input.commitSha.slice(0, 8)}\``,
    statusLine,
    `- **Retention:** Automatically expires ${retentionDays} days after last update via S3 lifecycle rule.`,
  ].join('\n');
}

export function validatePrTemplateContent(
  markdown: string,
  requiredSections: readonly string[] = REQUIRED_PR_TEMPLATE_SECTIONS,
): PrTemplateValidationResult {
  const missingSections = requiredSections.filter((section) => {
    const escaped = section.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const headingPattern = new RegExp(`^##\\s+${escaped}`, 'mi');
    return !headingPattern.test(markdown);
  });

  return {
    ok: missingSections.length === 0,
    missingSections,
  };
}

export async function checkRepoQualityContract(
  repoRoot: string,
  options: RepoQualityContractOptions = {},
): Promise<RepoQualityContractResult> {
  const templatePaths = options.templatePaths ?? DEFAULT_PR_POLICY.templatePaths;
  const requiredSections = options.requiredTemplateSections ?? REQUIRED_PR_TEMPLATE_SECTIONS;

  for (const relPath of templatePaths) {
    const fullPath = path.join(repoRoot, relPath);
    try {
      const content = await fs.readFile(fullPath, 'utf8');
      const result = validatePrTemplateContent(content, requiredSections);
      return { ok: result.ok, templatePath: fullPath, missingSections: result.missingSections };
    } catch {
      // Try the next configured template path candidate.
    }
  }

  return {
    ok: false,
    templatePath: path.join(repoRoot, templatePaths[0] ?? '.github/PULL_REQUEST_TEMPLATE.md'),
    missingSections: [...requiredSections],
  };
}
