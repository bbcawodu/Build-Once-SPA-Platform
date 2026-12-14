#!/usr/bin/env node
import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const REPO_ROOT = path.resolve(__dirname, '..');

async function main() {
  const errors = [];

  // 1. Validate .changeset/config.json
  const changesetConfigPath = path.join(REPO_ROOT, '.changeset', 'config.json');
  const changesetConfig = JSON.parse(await fs.readFile(changesetConfigPath, 'utf8'));
  if (changesetConfig.access !== 'public') {
    errors.push('.changeset/config.json: "access" must be "public"');
  }
  if (changesetConfig.baseBranch !== 'main') {
    errors.push('.changeset/config.json: "baseBranch" must be "main"');
  }

  // 2. Validate every publishable package under packages/*
  const packagesDir = path.join(REPO_ROOT, 'packages');
  const dirs = (await fs.readdir(packagesDir, { withFileTypes: true }))
    .filter((d) => d.isDirectory())
    .map((d) => d.name)
    .sort();

  const checked = [];
  for (const dir of dirs) {
    const pkgPath = path.join(packagesDir, dir, 'package.json');
    const pkg = JSON.parse(await fs.readFile(pkgPath, 'utf8'));

    if (!pkg.name?.startsWith('@build-once-spa/')) {
      errors.push(`${dir}: package name must be scoped under @build-once-spa/`);
    }
    if (pkg.license !== 'MIT') {
      errors.push(`${dir}: license must be MIT`);
    }
    if (pkg.publishConfig?.access !== 'public') {
      errors.push(`${dir}: publishConfig.access must be "public"`);
    }
    if (pkg.repository?.directory !== `packages/${dir}`) {
      errors.push(`${dir}: repository.directory must be "packages/${dir}"`);
    }
    if (!Array.isArray(pkg.files) || !pkg.files.includes('dist')) {
      errors.push(`${dir}: files whitelist must include "dist"`);
    }
    if (!pkg.exports?.['.']?.import || !pkg.exports?.['.']?.types) {
      errors.push(`${dir}: exports["."] must declare both "import" and "types"`);
    }

    checked.push(`${pkg.name}@${pkg.version}`);
  }

  if (errors.length > 0) {
    console.error('Publish readiness check failed:\n' + errors.map((e) => `  - ${e}`).join('\n'));
    process.exit(1);
  }

  console.log(
    JSON.stringify(
      {
        ok: true,
        changesetConfig: '.changeset/config.json',
        publishablePackages: checked,
      },
      null,
      2,
    ),
  );
}

main().catch((err) => {
  console.error(err instanceof Error ? err.message : String(err));
  process.exit(1);
});
