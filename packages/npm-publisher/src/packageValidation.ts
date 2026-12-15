import fs from 'node:fs/promises';
import path from 'node:path';
import type { DiscoveredPackage } from './types.ts';

async function checkEntryExists(
  dir: string,
  relPath: string,
  fieldLabel: 'main' | 'types',
): Promise<string | null> {
  const fullPath = path.resolve(dir, relPath);
  try {
    await fs.access(fullPath);
    return null;
  } catch {
    return `Declared ${fieldLabel} entry does not exist: ${relPath}`;
  }
}

/**
 * Validates required manifest metadata (name, semver, license, entrypoints)
 * and verifies that declared `main` and `types` build outputs exist on disk.
 */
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
    const err = await checkEntryExists(pkg.dir, pkg.manifest.main, 'main');
    if (err) errors.push(err);
  }
  if (pkg.manifest.types) {
    const err = await checkEntryExists(pkg.dir, pkg.manifest.types, 'types');
    if (err) errors.push(err);
  }

  return errors;
}
