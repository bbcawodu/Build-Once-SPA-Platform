import type { BrowserSmokeEngine } from '../browserSmoke.ts';
import {
  createFailedResponse,
  createSuccessfulResponse,
} from '../constants/index.ts';
import type {
  CliCommandEventWithDeps,
  CliResponseEnvelope,
} from '../types/index.ts';
import { MAX_VERIFY_RETRY_ATTEMPTS, VERIFY_PLATFORMS } from '../verify/index.ts';
import type { VerifyPlatform } from '../verify/index.ts';
import { getOptionalFlag, getRequiredFlag } from './flagUtils.ts';

function isVerifyPlatform(value: string): value is VerifyPlatform {
  return (VERIFY_PLATFORMS as readonly string[]).includes(value);
}

function parseBoundedIntFlag(
  raw: string | undefined,
  flagName: string,
  min: number,
  max?: number,
): { ok: true; value: number | undefined } | { ok: false; message: string } {
  if (raw === undefined) return { ok: true, value: undefined };

  if (!/^\d+$/.test(raw)) {
    return {
      ok: false,
      message: `${flagName} must be an integer${max !== undefined ? ` between ${min} and ${max}` : ` >= ${min}`}.`,
    };
  }

  const parsed = Number(raw);
  if (!Number.isSafeInteger(parsed) || parsed < min || (max !== undefined && parsed > max)) {
    return {
      ok: false,
      message: `${flagName} must be an integer${max !== undefined ? ` between ${min} and ${max}` : ` >= ${min}`}.`,
    };
  }

  return { ok: true, value: parsed };
}

export async function verifyController(
  event: CliCommandEventWithDeps,
): Promise<CliResponseEnvelope> {
  const url = getRequiredFlag(event.flags, 'url');
  if (!url) {
    return createFailedResponse('Invalid Request', 'verify requires --url flag.', 400);
  }

  const platformFlag = getOptionalFlag(event.flags, 'platform');
  let platform: VerifyPlatform | undefined;

  if (platformFlag !== undefined) {
    if (!isVerifyPlatform(platformFlag)) {
      return createFailedResponse(
        'Invalid Request',
        `Invalid --platform "${platformFlag}". Expected one of: ${VERIFY_PLATFORMS.join(', ')}.`,
        400,
      );
    }
    platform = platformFlag;
  }

  const attemptsParsed = parseBoundedIntFlag(
    getOptionalFlag(event.flags, 'retry-attempts'),
    '--retry-attempts',
    1,
    MAX_VERIFY_RETRY_ATTEMPTS,
  );
  if (!attemptsParsed.ok) {
    return createFailedResponse('Invalid Request', attemptsParsed.message, 400);
  }

  const delayParsed = parseBoundedIntFlag(
    getOptionalFlag(event.flags, 'retry-delay-ms'),
    '--retry-delay-ms',
    0,
  );
  if (!delayParsed.ok) {
    return createFailedResponse('Invalid Request', delayParsed.message, 400);
  }

  const ignoreUrlPatternRaw = getOptionalFlag(event.flags, 'ignore-url-pattern');
  const ignoreUrlPatterns = ignoreUrlPatternRaw
    ? ignoreUrlPatternRaw
        .split(',')
        .map((pattern) => pattern.trim())
        .filter((pattern) => pattern.length > 0)
    : undefined;

  const browserSmoke = event.flags.browser
    ? {
        engine: (getOptionalFlag(event.flags, 'browser-engine') ??
          'auto') as BrowserSmokeEngine,
        expectSelector: getOptionalFlag(event.flags, 'expect-selector'),
        expectText: getOptionalFlag(event.flags, 'expect-text'),
        ...(ignoreUrlPatterns && ignoreUrlPatterns.length > 0
          ? { ignoreUrlPatterns }
          : {}),
      }
    : undefined;

  const report = await event.dependencies.verifyLiveDeployment({
    url,
    platform,
    expectedSha: getOptionalFlag(event.flags, 'expected-sha'),
    deepLinkPath: getOptionalFlag(event.flags, 'deep-link'),
    previewToken: getOptionalFlag(event.flags, 'preview-token'),
    retryAttempts: attemptsParsed.value,
    retryDelayMs: delayParsed.value,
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
