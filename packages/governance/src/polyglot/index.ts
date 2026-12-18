export { loadExternalSarifFiles, parseExternalSarif } from './sarifIngest.ts';
export {
  DEFAULT_TARGET_RUNTIME_BY_LANGUAGE,
  POLYGLOT_TYPING_RULES,
  SUPPORTED_RUNTIMES_BY_LANGUAGE,
  isSupportedRuntimeForLanguage,
  resolveTargetSpec,
} from './typingRules.ts';
export {
  evaluatePolyglotTyping,
  normalizeTypingLevel,
  parseTypingStrictnessFlag,
  resolveFileTypingStrictness,
} from './typingTopology.ts';
export type {
  CppRuntime,
  CSharpAspNetRuntime,
  JavaScriptRuntime,
  PolyglotEvaluationResult,
  PolyglotFileInput,
  PolyglotTypingRule,
  PythonRuntime,
  ResolvedFileTypingStrictness,
  ResolvedTargetSpec,
  SarifIngestOptions,
  TargetLanguage,
  TargetRuntime,
  TargetSpec,
  TypeScriptRuntime,
  TypingStrictnessAlias,
  TypingStrictnessInput,
  TypingTopologySpec,
  TypingZoneRule,
} from './types.ts';
