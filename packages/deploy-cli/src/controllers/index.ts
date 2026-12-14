import {
  CLI_USAGE_TEXT,
  createFailedResponse,
  createSuccessfulResponse,
} from '../constants/responses.ts';
import type { BrowserSmokeEngine } from '../browserSmoke.ts';
import type {
  CliCommandEventWithDeps,
  CliFlags,
  CliResponseEnvelope,
} from '../types/dependencies.ts';

function getRequiredFlag(flags: CliFlags, key: string): string | null {
  const value = flags[key];
  if (typeof value !== 'string' || !value.trim()) {
    return null;
  }
  return value.trim();
}

function getOptionalFlag(flags: CliFlags, key: string): string | undefined {
  const value = flags[key];
  return typeof value === 'string' && value.trim() ? value.trim() : undefined;
}

export async function helpController(): Promise<CliResponseEnvelope<string>> {
  return {
    ...createSuccessfulResponse('CLI usage displayed', CLI_USAGE_TEXT, 200),
    rawText: CLI_USAGE_TEXT,
  };
}

export async function stampController(
  event: CliCommandEventWithDeps,
): Promise<CliResponseEnvelope> {
  const distDir = getRequiredFlag(event.flags, 'dist');
  const commitSha = getRequiredFlag(event.flags, 'sha');
  const ref = getRequiredFlag(event.flags, 'ref');
  if (!distDir || !commitSha || !ref) {
    return createFailedResponse(
      'Invalid Request',
      'stamp requires --dist, --sha, and --ref flags.',
      400,
    );
  }

  const result = await event.dependencies.stampVersionManifest(distDir, {
    commitSha,
    ref,
    releaseId: getOptionalFlag(event.flags, 'release-id'),
    appName: getOptionalFlag(event.flags, 'app-name'),
  });

  return createSuccessfulResponse('Version manifest stamped', result, 201);
}

export async function planOrDeployController(
  event: CliCommandEventWithDeps,
): Promise<CliResponseEnvelope> {
  const mode = getRequiredFlag(event.flags, 'mode');
  const distDir = getRequiredFlag(event.flags, 'dist');
  const bucketName = getRequiredFlag(event.flags, 'bucket');
  if (!mode || !distDir || !bucketName) {
    return createFailedResponse(
      'Invalid Request',
      `${event.command} requires --mode, --dist, and --bucket flags.`,
      400,
    );
  }
  if (mode !== 'preview' && mode !== 'release') {
    return createFailedResponse(
      'Invalid Request',
      '--mode must be "preview" or "release".',
      400,
    );
  }

  const plan = event.dependencies.buildDeployPlan({
    mode,
    distDir,
    bucketName,
    prNumber:
      typeof event.flags.pr === 'string' ? Number(event.flags.pr) : undefined,
    releaseId: getOptionalFlag(event.flags, 'release-id'),
    distributionId: getOptionalFlag(event.flags, 'distribution-id'),
    siteUrl: getOptionalFlag(event.flags, 'site-url'),
    previewPrefix: getOptionalFlag(event.flags, 'preview-prefix'),
    releasePrefix: getOptionalFlag(event.flags, 'release-prefix'),
  });

  if (event.command === 'plan' || event.flags['dry-run']) {
    return createSuccessfulResponse('Deploy plan generated', plan, 200);
  }

  event.dependencies.executeDeployPlan(plan);
  return createSuccessfulResponse('Deploy plan executed', plan, 200);
}

export async function verifyController(
  event: CliCommandEventWithDeps,
): Promise<CliResponseEnvelope> {
  const url = getRequiredFlag(event.flags, 'url');
  if (!url) {
    return createFailedResponse(
      'Invalid Request',
      'verify requires --url flag.',
      400,
    );
  }

  const browserSmoke = event.flags.browser
    ? {
        engine: (getOptionalFlag(event.flags, 'browser-engine') ??
          'auto') as BrowserSmokeEngine,
        expectSelector: getOptionalFlag(event.flags, 'expect-selector'),
        expectText: getOptionalFlag(event.flags, 'expect-text'),
      }
    : undefined;

  const report = await event.dependencies.verifyLiveDeployment({
    url,
    expectedSha: getOptionalFlag(event.flags, 'expected-sha'),
    deepLinkPath: getOptionalFlag(event.flags, 'deep-link'),
    previewToken: getOptionalFlag(event.flags, 'preview-token'),
    browserSmoke,
  });

  if (!report.ok) {
    return {
      statusCode: 422,
      ok: false,
      body: {
        code: 422,
        type: 'Verification Failed',
        message: 'One or more deployment verification checks failed.',
        data: report,
      },
    };
  }

  return createSuccessfulResponse('Deployment verification succeeded', report, 200);
}

export async function prCommentController(
  event: CliCommandEventWithDeps,
): Promise<CliResponseEnvelope> {
  const previewUrl = getRequiredFlag(event.flags, 'preview-url');
  const manifestUrl = getRequiredFlag(event.flags, 'manifest-url');
  const commitSha = getRequiredFlag(event.flags, 'sha');
  if (!previewUrl || !manifestUrl || !commitSha) {
    return createFailedResponse(
      'Invalid Request',
      'pr-comment requires --preview-url, --manifest-url, and --sha flags.',
      400,
    );
  }

  const markdown = event.dependencies.renderPrPreviewComment({
    previewUrl,
    manifestUrl,
    commitSha,
    retentionDays:
      typeof event.flags['retention-days'] === 'string'
        ? Number(event.flags['retention-days'])
        : undefined,
    verified: event.flags.verified === true ? true : undefined,
  });

  return {
    ...createSuccessfulResponse('PR preview comment rendered', markdown, 200),
    rawText: markdown,
  };
}

export async function checkQualityController(
  event: CliCommandEventWithDeps,
): Promise<CliResponseEnvelope> {
  const root = getOptionalFlag(event.flags, 'root') ?? event.cwd;
  const result = await event.dependencies.checkRepoQualityContract(root);
  if (!result.ok) {
    return {
      statusCode: 422,
      ok: false,
      body: {
        code: 422,
        type: 'Quality Contract Failed',
        message: 'Repository quality contract validation failed.',
        data: result,
      },
    };
  }

  return createSuccessfulResponse('Quality contract verified', result, 200);
}
