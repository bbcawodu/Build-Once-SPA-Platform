import fs from 'node:fs';
import path from 'node:path';
import { matchesGlobPatterns } from './rfcRuleEvaluator.ts';
import {
  DEFAULT_RFC_SOURCE_CONFIG,
  type RfcFetchLike,
  type RfcRuleSpec,
  type RfcScoreFinding,
  type RfcScoreOptions,
} from './rfcScoreTypes.ts';

/** Result of the strictly advisory, non-blocking semantic RFC review pass (RFC-001 §10.5 FM-2). */
export interface RfcAiAdvisoryResult {
  readonly findings: readonly RfcScoreFinding[];
  readonly note?: string;
}

interface RawAdvisoryItem {
  readonly ruleId?: string;
  readonly file?: string;
  readonly line?: number;
  readonly message?: string;
  readonly fixSuggestion?: string;
}

function buildCompactPrompt(
  rules: readonly RfcRuleSpec[],
  rootDir: string,
  files: readonly string[],
): string {
  const ruleLines = rules.map(
    (r) => `- ${r.id} (${r.rfc} ${r.section}): ${r.rubric ?? r.title}`,
  );
  const snippets = files.slice(0, 8).map((rel) => {
    const text = fs.readFileSync(path.join(rootDir, rel), 'utf8').slice(0, 1200);
    return `FILE: ${rel}\n${text}`;
  });

  return [
    'Review the changed files strictly against these RFC advisory rubrics.',
    'Return ONLY valid JSON: {"findings":[{"ruleId":"","file":"","line":1,"message":"","fixSuggestion":""}]}.',
    'Return {"findings":[]} if compliant.',
    '',
    'RUBRICS:',
    ...ruleLines,
    '',
    'FILES:',
    ...snippets,
  ].join('\n');
}

function extractAdvisoryItems(rawResponse: string): readonly RawAdvisoryItem[] {
  const outer = JSON.parse(rawResponse) as {
    choices?: Array<{ message?: { content?: string } }>;
  };
  const content = outer.choices?.[0]?.message?.content ?? '{"findings":[]}';
  const jsonStart = content.indexOf('{');
  const jsonEnd = content.lastIndexOf('}');
  if (jsonStart < 0 || jsonEnd <= jsonStart) return [];

  const inner = JSON.parse(content.slice(jsonStart, jsonEnd + 1)) as {
    findings?: RawAdvisoryItem[];
  };
  return Array.isArray(inner.findings) ? inner.findings : [];
}

export async function runRfcAiAdvisory(
  rules: readonly RfcRuleSpec[],
  files: readonly string[],
  options: RfcScoreOptions,
): Promise<RfcAiAdvisoryResult> {
  const semanticRules = rules.filter((r) => r.engine === 'semantic');
  if (!options.aiAdvisory || semanticRules.length === 0) return { findings: [] };

  const token = options.aiToken ?? process.env['RFC_AI_TOKEN'] ?? process.env['GITHUB_TOKEN'];
  if (!token) {
    return {
      findings: [],
      note: 'AI advisory skipped (no RFC_AI_TOKEN or GITHUB_TOKEN present; deterministic gate unaffected per FM-2).',
    };
  }

  const matchedFiles = files.filter((f) =>
    semanticRules.some((r) => matchesGlobPatterns(f, r.appliesTo, r.exclude)),
  );
  if (matchedFiles.length === 0) return { findings: [] };

  const endpoint = options.aiEndpoint ?? DEFAULT_RFC_SOURCE_CONFIG.aiEndpoint;
  const model = options.aiModel ?? DEFAULT_RFC_SOURCE_CONFIG.aiModel;
  const fetchImpl: RfcFetchLike = options.fetchImpl ?? ((u, init) => fetch(u, init));
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 12000);

  try {
    const res = await fetchImpl(endpoint, {
      method: 'POST',
      signal: controller.signal,
      headers: {
        authorization: `Bearer ${token}`,
        'content-type': 'application/json',
      },
      body: JSON.stringify({
        model,
        temperature: 0,
        messages: [
          { role: 'system', content: 'You are a concise RFC compliance reviewer emitting strict JSON.' },
          { role: 'user', content: buildCompactPrompt(semanticRules, options.rootDir, matchedFiles) },
        ],
      }),
    });

    if (!res.ok) {
      return {
        findings: [],
        note: `AI advisory skipped (HTTP ${res.status} from ${endpoint}; deterministic gate unaffected per FM-2).`,
      };
    }

    const ruleMap = new Map(semanticRules.map((r) => [r.id, r]));
    const items = extractAdvisoryItems(await res.text());
    const findings: RfcScoreFinding[] = [];

    for (const item of items) {
      const rule = item.ruleId ? ruleMap.get(item.ruleId) : undefined;
      if (!rule || !item.file || !item.message) continue;

      findings.push({
        ruleId: rule.id,
        rfc: rule.rfc,
        section: rule.section,
        tier: 'SHOULD',
        engine: 'semantic',
        blocking: false,
        file: item.file,
        line: Math.max(1, Number(item.line ?? 1)),
        message: `[Advisory] ${item.message}`,
        why: rule.why,
        fixSuggestion: item.fixSuggestion || rule.fixSuggestion,
        docUrl: rule.docUrl,
        penalty: 0,
      });
    }

    return { findings };
  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err);
    return {
      findings: [],
      note: `AI advisory failed open (${msg}; deterministic gate unaffected per FM-2).`,
    };
  } finally {
    clearTimeout(timer);
  }
}
