#!/usr/bin/env node
/**
 * Zero-dependency coverage safety-floor gate for Node native `--experimental-test-coverage`.
 * Rejects PRs and merges when first-party line, branch, or function coverage falls below
 * configured RFC-001 §10.4 thresholds or when any test fails.
 */
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';

/**
 * Thresholds and file globs enforced by the automated coverage safety-floor gate.
 */
export interface CoverageGateOptions {
  minLines: number;
  minBranches: number;
  minFuncs: number;
  includes: string[];
  excludes: string[];
  testFiles: string[];
}

/**
 * Parsed coverage totals extracted from Node's native test runner coverage table.
 */
export interface ParsedCoverageTotals {
  linesPct: number;
  branchesPct: number;
  funcsPct: number;
}

function expandSimpleGlob(pattern: string, cwd: string): string[] {
  if (!pattern.includes('*')) return fs.existsSync(path.resolve(cwd, pattern)) ? [pattern] : [];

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

  return matches.filter((p) => fs.statSync(p).isFile()).map((p) => path.relative(cwd, p)).sort();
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

function parseCliArgs(argv: string[]): CoverageGateOptions {
  const opts: CoverageGateOptions = {
    minLines: 80,
    minBranches: 75,
    minFuncs: 80,
    includes: [],
    excludes: ['**/__tests__/**'],
    testFiles: [],
  };

  for (let i = 0; i < argv.length; i += 1) {
    const arg = argv[i];
    if (!arg) continue;

    if (arg === '--min-lines' && argv[i + 1]) { opts.minLines = Number(argv[++i]); continue; }
    if (arg === '--min-branches' && argv[i + 1]) { opts.minBranches = Number(argv[++i]); continue; }
    if (arg === '--min-funcs' && argv[i + 1]) { opts.minFuncs = Number(argv[++i]); continue; }

    if (arg === '--include' && argv[i + 1]) { opts.includes.push(argv[++i]!); continue; }
    if (arg === '--exclude' && argv[i + 1]) { opts.excludes.push(argv[++i]!); continue; }
    if (arg === '--') { opts.testFiles.push(...argv.slice(i + 1)); break; }
    opts.testFiles.push(arg);
  }

  return opts;
}

function main(): void {
  const opts = parseCliArgs(process.argv.slice(2));
  const cwd = process.cwd();
  const expandedTests = opts.testFiles.flatMap((t) => expandSimpleGlob(t, cwd));

  if (expandedTests.length === 0) {
    console.error('Coverage gate failed: zero test files matched.');
    process.exit(1);
  }

  const nodeArgs = [
    '--test',
    '--experimental-test-coverage',
    ...opts.includes.map((inc) => `--test-coverage-include=${inc}`),
    ...opts.excludes.map((exc) => `--test-coverage-exclude=${exc}`),
    ...expandedTests,
  ];

  const proc = spawnSync(process.execPath, nodeArgs, { cwd, encoding: 'utf8' });
  const combined = `${proc.stdout ?? ''}\n${proc.stderr ?? ''}`;
  const totals = parseCoverageTotals(combined);

  if (proc.status !== 0 || !totals) {
    console.error(combined.slice(-4000));
    console.error(`Coverage gate FAILED: test exit=${proc.status ?? 1}, parsedTotals=${Boolean(totals)}`);
    process.exit(1);
  }

  const failures: string[] = [];
  if (totals.linesPct < opts.minLines) failures.push(`lines ${totals.linesPct}% < ${opts.minLines}%`);
  if (totals.branchesPct < opts.minBranches) failures.push(`branches ${totals.branchesPct}% < ${opts.minBranches}%`);
  if (totals.funcsPct < opts.minFuncs) failures.push(`functions ${totals.funcsPct}% < ${opts.minFuncs}%`);

  const summary = {
    ok: failures.length === 0,
    testFiles: expandedTests.length,
    totals,
    thresholds: { lines: opts.minLines, branches: opts.minBranches, functions: opts.minFuncs },
    failures,
  };

  if (failures.length > 0) {
    console.error(`Coverage gate FAILED: ${JSON.stringify(summary)}`);
    process.exit(1);
  }

  console.log(JSON.stringify(summary));
}

main();
