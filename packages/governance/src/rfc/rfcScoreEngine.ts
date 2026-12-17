import fs from 'node:fs';
import path from 'node:path';
import { runRfcLint } from '../lint/rfcLint.ts';
import { runRfcAiAdvisory } from './rfcAiAdvisory.ts';
import { detectDependencyCycles } from './rfcCycleCheck.ts';
import { loadRfcManifest } from './rfcManifestLoader.ts';
import {
  classifyAstViolation,
  collectComplianceFiles,
  evaluateNonAstRuleOnFile,
  matchesGlobPatterns,
  parseViolationLocation,
} from './rfcRuleEvaluator.ts';
import {
  formatRfcScoreMarkdown,
  formatRfcScoreSarif,
} from './rfcScoreFormatters.ts';
import type {
  RfcBreakdownEntry,
  RfcRuleSpec,
  RfcScoreFinding,
  RfcScoreOptions,
  RfcScoreReport,
  RfcScoreStatus,
} from './rfcScoreTypes.ts';

function computeDeterministicPenalty(
  findings: readonly RfcScoreFinding[],
  rulesById: ReadonlyMap<string, RfcRuleSpec>,
): number {
  const byRule = new Map<string, number>();
  for (const f of findings) {
    if (f.engine === 'semantic') continue;
    const rule = rulesById.get(f.ruleId);
    const cap = (rule?.weight ?? f.penalty) * 2;
    const next = Math.min(cap, (byRule.get(f.ruleId) ?? 0) + f.penalty);
    byRule.set(f.ruleId, next);
  }

  let total = 0;
  for (const value of byRule.values()) total += value;
  return total;
}

function buildBreakdown(
  rules: readonly RfcRuleSpec[],
  findings: readonly RfcScoreFinding[],
): readonly RfcBreakdownEntry[] {
  const rfcNames = [...new Set(rules.map((r) => r.rfc))].sort();
  return rfcNames.map((rfc) => {
    const rfcRules = rules.filter((r) => r.rfc === rfc);
    const rfcFindings = findings.filter((f) => f.rfc === rfc && f.engine !== 'semantic');
    const ruleMap = new Map(rfcRules.map((r) => [r.id, r]));

    return {
      rfc,
      rulesEvaluated: rfcRules.length,
      mustFindings: rfcFindings.filter((f) => f.tier === 'MUST').length,
      shouldFindings: rfcFindings.filter((f) => f.tier !== 'MUST').length,
      penalty: computeDeterministicPenalty(rfcFindings, ruleMap),
    };
  });
}

export async function runRfcScore(
  options: RfcScoreOptions,
): Promise<RfcScoreReport> {
  const loaded = await loadRfcManifest(options);
  const { manifest } = loaded;
  const warnOnly = Boolean(options.warnOnly);
  const failUnder = options.failUnder ?? manifest.defaultThresholds.failUnder;
  const warnUnder = options.warnUnder ?? manifest.defaultThresholds.warnUnder;
  const failOnMust = options.failOnMust ?? manifest.defaultThresholds.failOnMust;

  const targetFiles = collectComplianceFiles(options);
  const targetSet = new Set(targetFiles);
  const findings: RfcScoreFinding[] = [];
  const astRuleMap = new Map<string, RfcRuleSpec>();

  for (const rule of manifest.rules) {
    if (rule.engine === 'ast' && rule.astRule) astRuleMap.set(rule.astRule, rule);
  }

  if (astRuleMap.size > 0 && targetFiles.some((f) => f.endsWith('.ts') && !f.endsWith('.d.ts'))) {
    const lintReport = await runRfcLint({
      rootDir: options.rootDir,
      skipDirs: options.skipDirs,
      ...options.lintOptions,
    });
    for (const violation of lintReport.violations) {
      const loc = parseViolationLocation(violation);
      if (!targetSet.has(loc.file)) continue;

      const astKey = classifyAstViolation(violation);
      const rule = astKey ? astRuleMap.get(astKey) : undefined;
      if (!rule || !matchesGlobPatterns(loc.file, rule.appliesTo, rule.exclude)) continue;

      findings.push({
        ruleId: rule.id,
        rfc: rule.rfc,
        section: rule.section,
        tier: rule.tier,
        engine: 'ast',
        blocking: !warnOnly && rule.tier === 'MUST',
        file: loc.file,
        line: loc.line,
        message: loc.message,
        why: rule.why,
        fixSuggestion: rule.fixSuggestion,
        docUrl: rule.docUrl,
        penalty: rule.weight,
      });
    }
  }

  for (const relPath of targetFiles) {
    const full = path.join(options.rootDir, relPath);
    if (!fs.existsSync(full) || fs.statSync(full).isDirectory()) continue;
    const content = fs.readFileSync(full, 'utf8');

    for (const rule of manifest.rules) {
      if (rule.engine !== 'file-metric' && rule.engine !== 'pattern') continue;
      findings.push(...evaluateNonAstRuleOnFile(rule, relPath, content, warnOnly));
    }
  }

  const graphCycleRule = manifest.rules.find(
    (r) => r.engine === 'graph' && r.graphRule === 'no-cycles',
  );
  if (
    graphCycleRule &&
    targetFiles.some((f) => matchesGlobPatterns(f, graphCycleRule.appliesTo, graphCycleRule.exclude))
  ) {
    for (const cycle of detectDependencyCycles(options.rootDir, options.skipDirs)) {
      findings.push({
        ruleId: graphCycleRule.id,
        rfc: graphCycleRule.rfc,
        section: graphCycleRule.section,
        tier: graphCycleRule.tier,
        engine: 'graph',
        blocking: !warnOnly && graphCycleRule.tier === 'MUST',
        file: cycle.file,
        line: 1,
        message: `Circular ${cycle.scope} dependency detected: ${cycle.cycle.join(' -> ')}`,
        why: graphCycleRule.why,
        fixSuggestion: graphCycleRule.fixSuggestion,
        docUrl: graphCycleRule.docUrl,
        penalty: graphCycleRule.weight,
      });
    }
  }

  const advisory = await runRfcAiAdvisory(manifest.rules, targetFiles, options);
  findings.push(...advisory.findings);

  const rulesById = new Map(manifest.rules.map((r) => [r.id, r]));
  const totalPenalty = computeDeterministicPenalty(findings, rulesById);
  const score = Math.max(0, 100 - totalPenalty);
  const mustFindings = findings.filter((f) => f.tier === 'MUST' && f.engine !== 'semantic').length;
  const shouldFindings = findings.filter((f) => f.tier !== 'MUST' && f.engine !== 'semantic').length;
  const advisoryFindings = advisory.findings.length;

  let status: RfcScoreStatus = 'pass';
  let ok = true;
  if (warnOnly) {
    status = findings.length > 0 ? 'warn' : 'pass';
  } else if ((failOnMust && mustFindings > 0) || score < failUnder) {
    status = 'fail';
    ok = false;
  } else if (score < warnUnder || findings.length > 0) {
    status = 'warn';
  }

  const report: RfcScoreReport = {
    ok,
    status,
    score,
    failUnder,
    warnUnder,
    warnOnly,
    manifestVersion: manifest.version,
    manifestSource: loaded.source,
    manifestSourceMode: loaded.sourceMode,
    filesEvaluated: targetFiles.length,
    mustFindings,
    shouldFindings,
    advisoryFindings,
    advisoryNote: advisory.note,
    breakdown: buildBreakdown(manifest.rules, findings),
    findings,
  };

  if (options.markdownOut) {
    const outPath = path.resolve(options.rootDir, options.markdownOut);
    fs.mkdirSync(path.dirname(outPath), { recursive: true });
    fs.writeFileSync(outPath, `${formatRfcScoreMarkdown(report)}\n`, 'utf8');
  }

  if (options.sarifOut) {
    const outPath = path.resolve(options.rootDir, options.sarifOut);
    fs.mkdirSync(path.dirname(outPath), { recursive: true });
    fs.writeFileSync(outPath, formatRfcScoreSarif(report), 'utf8');
  }

  return report;
}
