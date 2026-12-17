import { formatRfcScoreMarkdown } from '@build-once-spa/governance';
import { createFailedResponse, createSuccessfulResponse } from '../constants/index.ts';
import type {
  CliCommandEventWithDeps,
  CliResponseEnvelope,
} from '../types/index.ts';
import { getOptionalFlag } from './flagUtils.ts';

function parseOptionalNumber(raw: string | undefined): number | undefined {
  if (raw === undefined) return undefined;
  const parsed = Number(raw);
  return Number.isFinite(parsed) ? parsed : undefined;
}

export async function rfcScoreController(
  event: CliCommandEventWithDeps,
): Promise<CliResponseEnvelope> {
  const rootDir = getOptionalFlag(event.flags, 'root') ?? event.cwd;
  const format = getOptionalFlag(event.flags, 'format') ?? 'json';

  try {
    const report = await event.dependencies.runRfcScore({
      rootDir,
      rfcSource: getOptionalFlag(event.flags, 'rfc-source'),
      rfcRepo: getOptionalFlag(event.flags, 'rfc-repo'),
      rfcRef: getOptionalFlag(event.flags, 'ref'),
      manifestPath: getOptionalFlag(event.flags, 'manifest-path'),
      baseRef: getOptionalFlag(event.flags, 'base'),
      allFiles: Boolean(event.flags['all']),
      failUnder: parseOptionalNumber(getOptionalFlag(event.flags, 'fail-under')),
      warnUnder: parseOptionalNumber(getOptionalFlag(event.flags, 'warn-under')),
      warnOnly: Boolean(event.flags['warn-only']),
      allowFloatingRef: Boolean(event.flags['allow-floating-ref']),
      strictRemote: Boolean(event.flags['strict-remote']),
      aiAdvisory: Boolean(event.flags['ai-advisory']),
      aiEndpoint: getOptionalFlag(event.flags, 'ai-endpoint'),
      aiModel: getOptionalFlag(event.flags, 'ai-model'),
      markdownOut: getOptionalFlag(event.flags, 'markdown-out'),
      sarifOut: getOptionalFlag(event.flags, 'sarif-out'),
    });

    const rawText = format === 'markdown' ? formatRfcScoreMarkdown(report) : undefined;
    if (!report.ok) {
      return {
        statusCode: 422,
        ok: false,
        rawText,
        body: {
          code: 422,
          type: 'RFC Compliance Failed',
          message: `RFC compliance score ${report.score}/100 failed gate (MUST=${report.mustFindings}, threshold=${report.failUnder}).`,
          data: report,
        },
      };
    }

    const res = createSuccessfulResponse(
      `RFC compliance ${report.status.toUpperCase()} (${report.score}/100)`,
      report,
      200,
    );
    return rawText ? { ...res, rawText } : res;
  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err);
    return createFailedResponse('RFC Score Configuration Error', msg, 400);
  }
}
