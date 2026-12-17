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
  CONFIG_FILE_CANDIDATES,
  DEFAULT_COVERAGE_THRESHOLDS,
  DEFAULT_GOVERNANCE_CONFIG,
  DEFAULT_LINT_CONFIG,
  DEFAULT_PR_POLICY,
  DEFAULT_RFC_SOURCE_CONFIG,
  DEFAULT_TICKET_SYNC_POLICY,
  FALLBACK_RFC_MANIFEST,
  GOVERNANCE_PRESETS,
  PR_COMMENT_MARKER,
  REQUIRED_PR_TEMPLATE_SECTIONS,
  RFC_SCORE_COMMENT_MARKER,
  auditTicketDrift,
  checkRepoQualityContract,
  checkSemanticReadability,
  createGitHubTrackerAdapter,
  defineGovernanceConfig,
  detectDependencyCycles,
  dispatchGovernanceCli,
  evaluatePullRequest,
  expandSimpleGlob,
  extractClosingTicketRefs,
  formatDriftAuditMarkdown,
  formatRfcScoreMarkdown,
  formatRfcScoreSarif,
  isFloatingGitRef,
  loadGovernanceConfig,
  loadRfcManifest,
  mergeGovernanceConfig,
  parseCoverageTotals,
  renderPrPreviewComment,
  runCoverageGate,
  runRfcLint,
  runRfcScore,
  syncParentIssue,
  validatePrTemplateContent,
} from '@build-once-spa/governance';
export type {
  ConventionalTitleConfig,
  CoverageConfig,
  CoverageGateOptions,
  CoverageGateReport,
  DiffSizeBudgetConfig,
  DriftAnomaly,
  DriftAuditPolicyConfig,
  DriftAuditReport,
  GitHubTrackerAdapterOptions,
  GovernanceConfig,
  GovernancePresetName,
  IssueHierarchyRecord,
  IssueRef,
  IssueTrackerAdapter,
  LintBoundaryDirsConfig,
  LintConfig,
  LoadedGovernanceConfig,
  LoadedRfcManifest,
  OpenIssueRecord,
  ParentSyncResult,
  ParsedCoverageTotals,
  PrChangedFileInput,
  PrGateFinding,
  PrGateInput,
  PrGateReport,
  PrPolicyConfig,
  PrTemplateValidationResult,
  ProjectBoardSyncConfig,
  PublishSafetyConfig,
  PullRequestRecord,
  ReadabilityConfig,
  RenderPrCommentInput,
  RepoQualityContractOptions,
  RepoQualityContractResult,
  ResolvedGovernanceConfig,
  RfcBreakdownEntry,
  RfcFetchLike,
  RfcLintOptions,
  RfcLintReport,
  RfcManifest,
  RfcManifestThresholds,
  RfcRuleEngine,
  RfcRuleSpec,
  RfcRuleTier,
  RfcScoreConfig,
  RfcScoreFinding,
  RfcScoreOptions,
  RfcScoreReport,
  RfcScoreStatus,
  SubIssueNode,
  TicketLinkPolicyConfig,
  TicketSyncConfig,
  TrackerFetchLike,
} from '@build-once-spa/governance';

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
