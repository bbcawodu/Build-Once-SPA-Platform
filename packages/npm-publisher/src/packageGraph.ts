import fs from 'node:fs/promises';
import path from 'node:path';
import type { DiscoveredPackage, PackageManifestLike } from './types.ts';

async function readManifestIfPresent(dir: string): Promise<PackageManifestLike | null> {
  const manifestPath = path.join(dir, 'package.json');
  try {
    const raw = await fs.readFile(manifestPath, 'utf8');
    return JSON.parse(raw) as PackageManifestLike;
  } catch {
    return null;
  }
}

/**
 * Discovers publishable (non-private) packages either from a single package
 * directory or from every immediate child directory of `packagesDir`.
 */
export async function discoverPublishablePackages(
  rootOrPackagesDir: string,
): Promise<DiscoveredPackage[]> {
  const resolved = path.resolve(rootOrPackagesDir);
  const candidates: Array<{ dir: string; manifest: PackageManifestLike }> = [];

  const rootManifest = await readManifestIfPresent(resolved);
  if (rootManifest && !rootManifest.private && rootManifest.name) {
    candidates.push({ dir: resolved, manifest: rootManifest });
  } else {
    const entries = await fs.readdir(resolved, { withFileTypes: true });
    for (const entry of entries) {
      if (!entry.isDirectory()) continue;
      const childDir = path.join(resolved, entry.name);
      const childManifest = await readManifestIfPresent(childDir);
      if (childManifest && !childManifest.private && childManifest.name) {
        candidates.push({ dir: childDir, manifest: childManifest });
      }
    }
  }

  const knownNames = new Set(candidates.map((c) => String(c.manifest.name)));
  return candidates
    .map(({ dir, manifest }) => {
      const name = String(manifest.name);
      const version = String(manifest.version || '0.0.0');
      const allDeps = {
        ...(manifest.dependencies || {}),
        ...(manifest.peerDependencies || {}),
      };
      const internalDependencies = Object.keys(allDeps)
        .filter((dep) => dep !== name && knownNames.has(dep))
        .sort();
      return Object.freeze({
        name,
        version,
        dir,
        manifestPath: path.join(dir, 'package.json'),
        manifest,
        internalDependencies,
      });
    })
    .sort((a, b) => a.name.localeCompare(b.name));
}

/**
 * Topologically sorts packages so internal dependencies always publish
 * before their dependents; throws a clear error on dependency cycles.
 */
export function topologicalSortPackages(
  packages: ReadonlyArray<DiscoveredPackage>,
): DiscoveredPackage[] {
  const byName = new Map(packages.map((p) => [p.name, p]));
  const inDegree = new Map<string, number>();
  const dependents = new Map<string, string[]>();

  for (const pkg of packages) {
    inDegree.set(pkg.name, 0);
    dependents.set(pkg.name, []);
  }
  for (const pkg of packages) {
    for (const dep of pkg.internalDependencies) {
      if (!byName.has(dep)) continue;
      inDegree.set(pkg.name, (inDegree.get(pkg.name) ?? 0) + 1);
      dependents.get(dep)?.push(pkg.name);
    }
  }

  const queue = packages
    .filter((p) => (inDegree.get(p.name) ?? 0) === 0)
    .map((p) => p.name)
    .sort();
  const sorted: DiscoveredPackage[] = [];

  while (queue.length > 0) {
    const current = queue.shift();
    if (!current) continue;
    const pkg = byName.get(current);
    if (pkg) sorted.push(pkg);

    for (const next of (dependents.get(current) ?? []).sort()) {
      const nextDeg = (inDegree.get(next) ?? 1) - 1;
      inDegree.set(next, nextDeg);
      if (nextDeg === 0) {
        queue.push(next);
        queue.sort();
      }
    }
  }

  if (sorted.length !== packages.length) {
    const remaining = packages
      .map((p) => p.name)
      .filter((name) => !sorted.some((s) => s.name === name));
    throw new Error(`Circular dependency detected among packages: ${remaining.join(', ')}`);
  }

  return sorted;
}

export async function validatePackageForPublish(
  pkg: DiscoveredPackage,
): Promise<string[]> {
  const errors: string[] = [];
  if (!pkg.name) errors.push('Missing package "name".');
  if (!/^\d+\.\d+\.\d+(-[0-9A-Za-z.-]+)?$/.test(pkg.version)) {
    errors.push(`Invalid semver version "${pkg.version}".`);
  }
  if (!pkg.manifest.license) errors.push('Missing "license" field.');
  if (!pkg.manifest.main && !pkg.manifest.exports) {
    errors.push('Package must declare "main" or "exports".');
  }
  if (pkg.manifest.main) {
    const entryPath = path.resolve(pkg.dir, pkg.manifest.main);
    try {
      await fs.access(entryPath);
    } catch {
      errors.push(`Declared main entry does not exist: ${pkg.manifest.main}`);
    }
  }
  if (pkg.manifest.types) {
    const typesPath = path.resolve(pkg.dir, pkg.manifest.types);
    try {
      await fs.access(typesPath);
    } catch {
      errors.push(`Declared types entry does not exist: ${pkg.manifest.types}`);
    }
  }
  return errors;
}
