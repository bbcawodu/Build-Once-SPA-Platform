import {
  createFailedResponse,
  createSuccessfulResponse,
} from '../constants/index.ts';
import type {
  CliCommandEventWithDeps,
  CliResponseEnvelope,
} from '../types/index.ts';
import { getOptionalFlag, getRequiredFlag } from './flagUtils.ts';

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
