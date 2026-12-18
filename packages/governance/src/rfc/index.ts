export { runRfcAiAdvisory } from './rfcAiAdvisory.ts';
export type { RfcAiAdvisoryResult } from './rfcAiAdvisory.ts';
export { detectDependencyCycles } from './rfcCycleCheck.ts';
export type { DependencyCycleFinding } from './rfcCycleCheck.ts';
export {
  FALLBACK_RFC_MANIFEST,
  isFloatingGitRef,
  loadRfcManifest,
} from './rfcManifestLoader.ts';
export type { LoadedRfcManifest } from './rfcManifestLoader.ts';
export { validateProductSpecContract } from './rfcProductSpecCheck.ts';
export type {
  ProductSpecCheckOptions,
  ProductSpecCheckResult,
  ProductSpecViolation,
} from './rfcProductSpecCheck.ts';
export { evaluateProductSpecFindings } from './rfcScoreMetrics.ts';
export {
  classifyAstViolation,
  collectComplianceFiles,
  evaluateNonAstRuleOnFile,
  matchesGlobPatterns,
  parseViolationLocation,
} from './rfcRuleEvaluator.ts';
export { runRfcScore } from './rfcScoreEngine.ts';
export {
  RFC_SCORE_COMMENT_MARKER,
  formatRfcScoreMarkdown,
  formatRfcScoreSarif,
} from './rfcScoreFormatters.ts';
export { DEFAULT_RFC_SOURCE_CONFIG } from './rfcScoreTypes.ts';
export type {
  RfcBreakdownEntry,
  RfcFetchLike,
  RfcManifest,
  RfcManifestThresholds,
  RfcRuleEngine,
  RfcRuleSpec,
  RfcRuleTier,
  RfcScoreFinding,
  RfcScoreOptions,
  RfcScoreReport,
  RfcScoreStatus,
} from './rfcScoreTypes.ts';
