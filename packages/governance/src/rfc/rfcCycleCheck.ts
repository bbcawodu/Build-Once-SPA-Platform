import fs from 'node:fs';
import path from 'node:path';
import { DEFAULT_LINT_CONFIG } from '../config/defaults.ts';

/** Circular dependency cycle detected across workspace packages or relative TS modules. */
export interface DependencyCycleFinding {
  readonly scope: 'workspace-package' | 'module-import';
  readonly file: string;
  readonly cycle: readonly string[];
}

function findCyclesInGraph(adjacency: ReadonlyMap<string, readonly string[]>): string[][] {
  const state = new Map<string, 0 | 1 | 2>();
  const stack: string[] = [];
  const cycles: string[][] = [];
  const seenKeys = new Set<string>();

  function dfs(node: string): void {
    state.set(node, 1);
    stack.push(node);

    for (const next of adjacency.get(node) ?? []) {
      const nextState = state.get(next) ?? 0;
      if (nextState === 1) {
        const startIdx = stack.indexOf(next);
        const rawCycle = [...stack.slice(startIdx), next];
        const key = rawCycle.slice(0, -1).slice().sort().join('|');
        if (!seenKeys.has(key)) {
          seenKeys.add(key);
          cycles.push(rawCycle);
        }
      } else if (nextState === 0 && adjacency.has(next)) {
        dfs(next);
      }
    }

    stack.pop();
    state.set(node, 2);
  }

  for (const node of [...adjacency.keys()].sort()) {
    if ((state.get(node) ?? 0) === 0) dfs(node);
  }

  return cycles;
}

function detectWorkspacePackageCycles(rootDir: string): DependencyCycleFinding[] {
  const packagesDir = path.join(rootDir, 'packages');
  if (!fs.existsSync(packagesDir)) return [];

  const manifests = new Map<string, { relFile: string; deps: string[] }>();
  for (const entry of fs.readdirSync(packagesDir, { withFileTypes: true })) {
    if (!entry.isDirectory()) continue;

    const pkgFile = path.join(packagesDir, entry.name, 'package.json');
    if (!fs.existsSync(pkgFile)) continue;

    try {
      const parsed = JSON.parse(fs.readFileSync(pkgFile, 'utf8')) as {
        name?: string;
        dependencies?: Record<string, string>;
        peerDependencies?: Record<string, string>;
      };
      if (!parsed.name) continue;

      const deps = [
        ...Object.keys(parsed.dependencies ?? {}),
        ...Object.keys(parsed.peerDependencies ?? {}),
      ];
      manifests.set(parsed.name, {
        relFile: path.relative(rootDir, pkgFile).replace(/\\/g, '/'),
        deps,
      });
    } catch {
      // Ignore malformed non-workspace package.json during cycle check.
    }
  }

  const adj = new Map<string, string[]>();
  for (const [name, info] of manifests) {
    adj.set(name, info.deps.filter((d) => manifests.has(d)));
  }

  return findCyclesInGraph(adj).map((cycle) => ({
    scope: 'workspace-package',
    file: manifests.get(cycle[0] ?? '')?.relFile ?? 'packages',
    cycle,
  }));
}

function collectTsModules(
  rootDir: string,
  skipDirs: ReadonlySet<string>,
  dir = rootDir,
  out: string[] = [],
): string[] {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    if (skipDirs.has(entry.name)) continue;

    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) collectTsModules(rootDir, skipDirs, full, out);
    else if (entry.name.endsWith('.ts') && !entry.name.endsWith('.d.ts')) {
      const rel = path.relative(rootDir, full).replace(/\\/g, '/');
      if (!rel.includes('__tests__') && !rel.startsWith('tests/')) out.push(rel);
    }
  }

  return out;
}

function resolveRelativeTarget(fromRel: string, spec: string, knownSet: ReadonlySet<string>): string | null {
  const baseDir = path.posix.dirname(fromRel);
  const raw = path.posix.normalize(path.posix.join(baseDir, spec));
  const stripped = raw.replace(/\.(?:[cm]?js|ts)$/, '');
  const candidates = [raw, `${stripped}.ts`, `${stripped}/index.ts`];

  return candidates.find((c) => knownSet.has(c)) ?? null;
}

function detectModuleImportCycles(rootDir: string, skipDirs: ReadonlySet<string>): DependencyCycleFinding[] {
  const files = collectTsModules(rootDir, skipDirs);
  const knownSet = new Set(files);
  const adj = new Map<string, string[]>();
  const importRe = /(?:import|export)\s+(?!type\b)[\s\S]*?\bfrom\s+['"](\.[^'"]+)['"]/g;

  for (const rel of files) {
    const content = fs.readFileSync(path.join(rootDir, rel), 'utf8');
    const deps: string[] = [];
    importRe.lastIndex = 0;

    let match: RegExpExecArray | null = importRe.exec(content);
    while (match) {
      const target = match[1] ? resolveRelativeTarget(rel, match[1], knownSet) : null;
      if (target && target !== rel) deps.push(target);
      match = importRe.exec(content);
    }

    adj.set(rel, [...new Set(deps)]);
  }

  return findCyclesInGraph(adj).map((cycle) => ({
    scope: 'module-import',
    file: cycle[0] ?? '',
    cycle,
  }));
}

/** Detects circular dependencies across both `packages/*` manifests and runtime TypeScript module imports. */
export function detectDependencyCycles(
  rootDir: string,
  skipDirs: readonly string[] = DEFAULT_LINT_CONFIG.skipDirs,
): DependencyCycleFinding[] {
  const skipSet = new Set(skipDirs);

  return [
    ...detectWorkspacePackageCycles(rootDir),
    ...detectModuleImportCycles(rootDir, skipSet),
  ];
}
