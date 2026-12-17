import { createHash } from 'node:crypto';
import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import { stampVersionManifest } from '@build-once-spa/deploy-cli';
import { createViteRuntimeBootstrapScript } from '@build-once-spa/vite';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const EXAMPLE_ROOT = path.resolve(__dirname, '..');
const DIST_DIR = path.join(EXAMPLE_ROOT, 'dist');
const ASSETS_DIR = path.join(DIST_DIR, 'assets');
const RUNTIME_DIST = path.resolve(EXAMPLE_ROOT, '../../packages/runtime-base-path/dist');

async function copyRuntimeEsm(srcDir, targetDir) {
  await fs.mkdir(targetDir, { recursive: true });
  for (const entry of await fs.readdir(srcDir, { withFileTypes: true })) {
    const srcPath = path.join(srcDir, entry.name);
    const dstPath = path.join(targetDir, entry.name);
    if (entry.isDirectory()) {
      await copyRuntimeEsm(srcPath, dstPath);
    } else if (entry.name.endsWith('.js')) {
      await fs.copyFile(srcPath, dstPath);
    }
  }
}

async function buildClinicalPortal() {
  await fs.rm(DIST_DIR, { recursive: true, force: true });
  await fs.mkdir(ASSETS_DIR, { recursive: true });
  await copyRuntimeEsm(RUNTIME_DIST, path.join(ASSETS_DIR, 'runtime-base-path'));

  const libDir = path.join(EXAMPLE_ROOT, 'dist-lib');
  const libFiles = (await fs.readdir(libDir)).filter((f) => f.endsWith('.js'));

  for (const file of libFiles) {
    let code = await fs.readFile(path.join(libDir, file), 'utf8');
    code = code.replace(
      /from ['"]@build-once-spa\/runtime-base-path['"]/g,
      "from './runtime-base-path/index.js'",
    );
    await fs.writeFile(path.join(ASSETS_DIR, file), code, 'utf8');
  }

  const entryBytes = await fs.readFile(path.join(ASSETS_DIR, 'portalApp.js'));
  const hash = createHash('sha256').update(entryBytes).digest('hex').slice(0, 8);
  const hashedRel = `assets/clinical-portal.${hash}.js`;

  await fs.writeFile(
    path.join(DIST_DIR, hashedRel),
    "export * from './portalApp.js';\n",
    'utf8',
  );

  const rawHtml = await fs.readFile(path.join(EXAMPLE_ROOT, 'public', 'index.html'), 'utf8');
  const bootstrapTag = `<script>${createViteRuntimeBootstrapScript()}</script>`;
  const html = rawHtml
    .replace('<!-- __BUILD_ONCE_BOOTSTRAP__ -->', bootstrapTag)
    .replace("'assets/clinical-portal.js'", `'${hashedRel}'`);

  await fs.writeFile(path.join(DIST_DIR, 'index.html'), html, 'utf8');
  await fs.writeFile(path.join(DIST_DIR, '.nojekyll'), '', 'utf8');

  await stampVersionManifest(DIST_DIR, {
    commitSha: process.env['GITHUB_SHA'] || 'local-portal-sha',
    ref: process.env['GITHUB_REF_NAME'] || 'main',
    appName: 'build-once-spa-clinical-portal',
  });

  console.log(`Built regulated clinical portal (${hashedRel}) into ${DIST_DIR}`);
}

await buildClinicalPortal();
