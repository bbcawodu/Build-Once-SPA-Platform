export {
  createVersionManifest,
  stampVersionManifest,
  validateVersionManifest,
} from './manifest.ts';
export type { CreateManifestInput, VersionManifest } from './manifest.ts';

export {
  STATIC_HOST_ADAPTERS,
  injectBasePathMeta,
  normalizeStaticBasePath,
  stampStaticHost,
} from './staticHostStamp.ts';
export type {
  StampStaticHostOptions,
  StampStaticHostResult,
  StaticHostPlatform,
  StaticHostPlatformAdapter,
  StaticHostStampContext,
} from './staticHostStamp.ts';

export { buildDeployPlan, executeDeployPlan } from './deployPlan.ts';
export type {
  AwsCommandStep,
  DeployMode,
  DeployPlan,
  DeployPlanOptions,
} from './deployPlan.ts';

export {
  findSystemChromeExecutable,
  verifyBrowserSmoke,
} from './browserSmoke.ts';
export type {
  BrowserSmokeEngine,
  BrowserSmokeObservation,
  BrowserSmokeOptions,
  BrowserSmokeReport,
  BrowserSmokeRunner,
  ResolvedBrowserSmokeInput,
} from './browserSmoke.ts';

export { verifyLiveDeployment } from './verifyDeployment.ts';
export type {
  VerificationCheckResult,
  VerificationReport,
  VerifyDeploymentOptions,
} from './verifyDeployment.ts';

export {
  PR_COMMENT_MARKER,
  REQUIRED_PR_TEMPLATE_SECTIONS,
  checkRepoQualityContract,
  renderPrPreviewComment,
  validatePrTemplateContent,
} from './qualityContract.ts';
export type {
  PrTemplateValidationResult,
  RenderPrCommentInput,
} from './qualityContract.ts';

export {
  DEFAULT_RFC_SOURCE_CONFIG,
  FALLBACK_RFC_MANIFEST,
  RFC_SCORE_COMMENT_MARKER,
  checkSemanticReadability,
  detectDependencyCycles,
  expandSimpleGlob,
  formatRfcScoreMarkdown,
  formatRfcScoreSarif,
  isFloatingGitRef,
  loadRfcManifest,
  parseCoverageTotals,
  runCoverageGate,
  runRfcLint,
  runRfcScore,
} from './governance/index.ts';
export type {
  CoverageGateOptions,
  CoverageGateReport,
  LoadedRfcManifest,
  ParsedCoverageTotals,
  RfcBreakdownEntry,
  RfcFetchLike,
  RfcLintOptions,
  RfcLintReport,
  RfcManifest,
  RfcManifestThresholds,
  RfcRuleEngine,
  RfcRuleSpec,
  RfcRuleTier,
  RfcScoreFinding,
  RfcScoreOptions,
  RfcScoreReport,
  RfcScoreStatus,
} from './governance/index.ts';

export {
  CLI_USAGE_TEXT,
  createFailedResponse,
  createSuccessfulResponse,
} from './constants/responses.ts';
export { injectDependencies } from './middleware/injectDependencies.ts';
export { createServices } from './services/index.ts';
export {
  applyCliMiddleware,
  dispatchCliCommand,
  parseCliFlags,
} from './router/index.ts';
export type {
  CliCommandEvent,
  CliCommandEventWithDeps,
  CliDependencies,
  CliFlags,
  CliMiddleware,
  CliMiddlewareNext,
  CliResponseBody,
  CliResponseEnvelope,
  CliServices,
} from './types/dependencies.ts';
