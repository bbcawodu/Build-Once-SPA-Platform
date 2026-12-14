import type { BrowserSmokeEngine } from '../browserSmoke.ts';
import {
  createFailedResponse,
  createSuccessfulResponse,
} from '../constants/index.ts';
import type {
  CliCommandEventWithDeps,
  CliResponseEnvelope,
} from '../types/index.ts';
import { getOptionalFlag, getRequiredFlag } from './flagUtils.ts';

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
