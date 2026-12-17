import { formatRfcScoreMarkdown } from '../rfc/rfcScoreFormatters.ts';
import { getCsvFlag, getOptionalFlag, getOptionalNumberFlag } from './flagUtils.ts';
import { createGovFailure, createGovSuccess } from './responses.ts';
import type { GovernanceCliEvent, GovernanceCliResponse } from './types.ts';

export async function handleLint(event: GovernanceCliEvent): Promise<GovernanceCliResponse> {
  const rootDir = getOptionalFlag(event.flags, 'root') ?? event.cwd;
  const loaded = await event.services.loadGovernanceConfig(
    rootDir,
    getOptionalFlag(event.flags, 'config'),
  );
  const cfg = loaded.config.lint;

  const report = await event.services.runRfcLint({
    rootDir,
    noFrameworks: Boolean(event.flags['no-frameworks']),
    skipDirs: cfg.skipDirs,
    allowedCastFiles: cfg.allowedCastFiles,
    forbiddenImports: cfg.forbiddenImports,
    boundaryDirs: cfg.boundaryDirs,
    readability: cfg.readability,
  });

  if (!report.ok) {
    return createGovFailure(
      'RFC-001 Lint Failed',
      `RFC-001 lint found ${report.violations.length} violation(s).`,
      422,
      report,
    );
  }

  return createGovSuccess('RFC-001 lint passed', report);
}

export async function handleCoverageGate(event: GovernanceCliEvent): Promise<GovernanceCliResponse> {
  const cwd = getOptionalFlag(event.flags, 'root') ?? event.cwd;
  const loaded = await event.services.loadGovernanceConfig(
    cwd,
    getOptionalFlag(event.flags, 'config'),
  );
  const cfg = loaded.config.coverage;
  const testFiles = getCsvFlag(event.flags, 'tests') ?? [...cfg.tests];

  if (testFiles.length === 0) {
    return createGovFailure(
      'Missing Required Flag',
      'Missing required flag "--tests" (or configure coverage.tests in build-once-spa.config.ts).',
      400,
    );
  }

  const report = event.services.runCoverageGate({
    cwd,
    testFiles,
    minLines: getOptionalNumberFlag(event.flags, 'min-lines') ?? cfg.minLines,
    minBranches: getOptionalNumberFlag(event.flags, 'min-branches') ?? cfg.minBranches,
    minFuncs: getOptionalNumberFlag(event.flags, 'min-funcs') ?? cfg.minFuncs,
    includes: getCsvFlag(event.flags, 'include') ?? cfg.includes,
    excludes: getCsvFlag(event.flags, 'exclude') ?? cfg.excludes,
  });

  if (!report.ok) {
    return createGovFailure(
      'Coverage Gate Failed',
      `Coverage gate failed: ${report.failures.join('; ')}`,
      422,
      report,
    );
  }

  return createGovSuccess('Coverage gate passed', report);
}

export async function handleCheckQuality(event: GovernanceCliEvent): Promise<GovernanceCliResponse> {
  const rootDir = getOptionalFlag(event.flags, 'root') ?? event.cwd;
  const loaded = await event.services.loadGovernanceConfig(
    rootDir,
    getOptionalFlag(event.flags, 'config'),
  );
  const result = await event.services.checkRepoQualityContract(rootDir, {
    templatePaths: loaded.config.prPolicy.templatePaths,
    requiredTemplateSections: loaded.config.prPolicy.requiredTemplateSections,
  });

  if (!result.ok) {
    return createGovFailure(
      'Quality Contract Failed',
      'Repository quality contract validation failed.',
      422,
      result,
    );
  }

  return createGovSuccess('Quality contract verified', result);
}

export async function handleRfcScore(event: GovernanceCliEvent): Promise<GovernanceCliResponse> {
  const rootDir = getOptionalFlag(event.flags, 'root') ?? event.cwd;
  const format = getOptionalFlag(event.flags, 'format') ?? 'json';
  const loaded = await event.services.loadGovernanceConfig(
    rootDir,
    getOptionalFlag(event.flags, 'config'),
  );
  const cfg = loaded.config.rfcScore;

  try {
    const report = await event.services.runRfcScore({
      rootDir,
      rfcSource: getOptionalFlag(event.flags, 'rfc-source'),
      rfcRepo: getOptionalFlag(event.flags, 'rfc-repo') ?? cfg.rfcRepo,
      rfcRef: getOptionalFlag(event.flags, 'ref') ?? cfg.rfcRef,
      rawBaseUrl: getOptionalFlag(event.flags, 'raw-base-url') ?? cfg.rawBaseUrl,
      manifestPath: getOptionalFlag(event.flags, 'manifest-path') ?? cfg.manifestPath,
      floatingRefs: cfg.floatingRefs,
      fetchTimeoutMs: cfg.fetchTimeoutMs,
      skipDirs: loaded.config.lint.skipDirs,
      lintOptions: loaded.config.lint,
      baseRef: getOptionalFlag(event.flags, 'base') ?? cfg.baseRef,
      allFiles: Boolean(event.flags['all']),
      failUnder: getOptionalNumberFlag(event.flags, 'fail-under') ?? cfg.failUnder,
      warnUnder: getOptionalNumberFlag(event.flags, 'warn-under') ?? cfg.warnUnder,
      failOnMust: cfg.failOnMust,
      warnOnly: Boolean(event.flags['warn-only']),
      allowFloatingRef: Boolean(event.flags['allow-floating-ref']),
      strictRemote: Boolean(event.flags['strict-remote']),
      aiAdvisory: Boolean(event.flags['ai-advisory']),
      aiEndpoint: getOptionalFlag(event.flags, 'ai-endpoint') ?? cfg.aiEndpoint,
      aiModel: getOptionalFlag(event.flags, 'ai-model') ?? cfg.aiModel,
      markdownOut: getOptionalFlag(event.flags, 'markdown-out'),
      sarifOut: getOptionalFlag(event.flags, 'sarif-out'),
    });

    const rawText = format === 'markdown' ? formatRfcScoreMarkdown(report) : undefined;
    if (!report.ok) {
      return createGovFailure(
        'RFC Compliance Failed',
        `RFC compliance score ${report.score}/100 failed gate (MUST=${report.mustFindings}, threshold=${report.failUnder}).`,
        422,
        report,
        rawText,
      );
    }

    return createGovSuccess(
      `RFC compliance ${report.status.toUpperCase()} (${report.score}/100)`,
      report,
      200,
      rawText,
    );
  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err);
    return createGovFailure('RFC Score Configuration Error', msg, 400);
  }
}
