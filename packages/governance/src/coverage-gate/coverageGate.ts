import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { DEFAULT_COVERAGE_THRESHOLDS } from '../config/defaults.ts';

/** Thresholds, globs, and optional command runner for RFC-001 §10.4 coverage enforcement. */
export interface CoverageGateOptions {
  readonly cwd: string;
  readonly minLines?: number;
  readonly minBranches?: number;
  readonly minFuncs?: number;
  readonly includes?: readonly string[];
  readonly excludes?: readonly string[];
  readonly testFiles: readonly string[];
  readonly runner?: (nodeArgs: readonly string[], cwd: string) => {
    status: number | null;
    stdout: string;
    stderr: string;
  };
}

/** Parsed coverage totals extracted from Node's native test runner coverage table. */
export interface ParsedCoverageTotals {
  readonly linesPct: number;
  readonly branchesPct: number;
  readonly funcsPct: number;
}

/** Structured evaluation summary returned by `runCoverageGate`. */
export interface CoverageGateReport {
  readonly ok: boolean;
  readonly testFiles: number;
  readonly totals: ParsedCoverageTotals | null;
  readonly thresholds: {
    readonly lines: number;
    readonly branches: number;
    readonly functions: number;
  };
  readonly failures: readonly string[];
}

export function expandSimpleGlob(pattern: string, cwd: string): string[] {
  if (!pattern.includes('*')) {
    return fs.existsSync(path.resolve(cwd, pattern)) ? [pattern] : [];
  }

  const parts = pattern.split('/');
  let matches = [cwd];

  for (const part of parts) {
    const next: string[] = [];

    for (const base of matches) {
      if (!fs.existsSync(base) || !fs.statSync(base).isDirectory()) continue;

      if (!part.includes('*')) {
        const candidate = path.join(base, part);
        if (fs.existsSync(candidate)) next.push(candidate);
        continue;
      }

      const re = new RegExp(`^${part.replace(/[.+^${}()|[\]\\]/g, '\\$&').replace(/\*/g, '.*')}$`);
      for (const entry of fs.readdirSync(base)) {
        if (re.test(entry)) next.push(path.join(base, entry));
      }
    }

    matches = next;
  }

  return matches
    .filter((p) => fs.statSync(p).isFile())
    .map((p) => path.relative(cwd, p))
    .sort();
}

export function parseCoverageTotals(output: string): ParsedCoverageTotals | null {
  const match = output.match(/all files\s*\|\s*([\d.]+)\s*\|\s*([\d.]+)\s*\|\s*([\d.]+)/);
  if (!match || !match[1] || !match[2] || !match[3]) return null;

  return {
    linesPct: Number.parseFloat(match[1]),
    branchesPct: Number.parseFloat(match[2]),
    funcsPct: Number.parseFloat(match[3]),
  };
}

function defaultCoverageRunner(
  nodeArgs: readonly string[],
  cwd: string,
): { status: number | null; stdout: string; stderr: string } {
  const proc = spawnSync(process.execPath, [...nodeArgs], { cwd, encoding: 'utf8' });

  return {
    status: proc.status,
    stdout: proc.stdout ?? '',
    stderr: proc.stderr ?? '',
  };
}

/** Runs Node native test coverage and enforces RFC-001 §10.4 safety floors. */
export function runCoverageGate(options: CoverageGateOptions): CoverageGateReport {
  const minLines = options.minLines ?? DEFAULT_COVERAGE_THRESHOLDS.minLines;
  const minBranches = options.minBranches ?? DEFAULT_COVERAGE_THRESHOLDS.minBranches;
  const minFuncs = options.minFuncs ?? DEFAULT_COVERAGE_THRESHOLDS.minFuncs;
  const thresholds = { lines: minLines, branches: minBranches, functions: minFuncs };

  const expandedTests = options.testFiles.flatMap((t) => expandSimpleGlob(t, options.cwd));
  if (expandedTests.length === 0) {
    return {
      ok: false,
      testFiles: 0,
      totals: null,
      thresholds,
      failures: ['zero test files matched'],
    };
  }

  const includes = options.includes ?? [];
  const excludes = options.excludes ?? ['**/__tests__/**'];
  const nodeArgs = [
    '--test',
    '--test-concurrency=1',
    '--experimental-test-coverage',
    ...includes.map((inc) => `--test-coverage-include=${inc}`),
    ...excludes.map((exc) => `--test-coverage-exclude=${exc}`),
    ...expandedTests,
  ];

  const runner = options.runner ?? defaultCoverageRunner;
  const proc = runner(nodeArgs, options.cwd);
  const combined = `${proc.stdout}\n${proc.stderr}`;
  const totals = parseCoverageTotals(combined);

  if (proc.status !== 0 || !totals) {
    const diagLines = combined
      .split('\n')
      .map((line) => line.trim())
      .filter((line) => /^(not ok\b|✖|AssertionError|Error:|err:|message:)/i.test(line))
      .slice(0, 8);
    return {
      ok: false,
      testFiles: expandedTests.length,
      totals,
      thresholds,
      failures: [`test exit=${proc.status ?? 1}, parsedTotals=${Boolean(totals)}`, ...diagLines],
    };
  }

  const failures: string[] = [];
  if (totals.linesPct < minLines) failures.push(`lines ${totals.linesPct}% < ${minLines}%`);
  if (totals.branchesPct < minBranches) {
    failures.push(`branches ${totals.branchesPct}% < ${minBranches}%`);
  }
  if (totals.funcsPct < minFuncs) failures.push(`functions ${totals.funcsPct}% < ${minFuncs}%`);

  return {
    ok: failures.length === 0,
    testFiles: expandedTests.length,
    totals,
    thresholds,
    failures,
  };
}
