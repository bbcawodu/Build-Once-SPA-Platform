import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import path from 'node:path';
import { describe, it } from 'node:test';
import { fileURLToPath } from 'node:url';

import {
  INSTITUTION_MOUNTS,
  SYNTHETIC_INTAKE_CASES,
  renderClinicalPortalHtml,
} from '../../examples/clinical-portal/dist-lib/index.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const PORTAL_DIST = path.resolve(__dirname, '../../examples/clinical-portal/dist');

describe('Regulated Clinical & GovCloud Enclave Build-Once Portal', () => {
  it('should render multi-institution clinical & GovCloud mounts and gate PR previews until unlocked', () => {
    const north = INSTITUTION_MOUNTS[0];
    const proof = {
      status: 'verified',
      brokenUrl: '/assets/clinical-portal.js',
      brokenHttpStatus: '404 Not Found',
      liveUrl: '/hospital-north/assets/clinical-portal.js',
      liveHttpStatus: '200 OK',
      liveBytes: 14200,
      liveSha256: 'deadbeef12345678',
    };
    const openHtml = renderClinicalPortalHtml({
      activeMount: north,
      resolvedBasePath: '/hospital-north',
      browserPathname: '/Build-Once-SPA-Platform/hospital-north/cases',
      assetUrl: '/hospital-north/assets/clinical-portal.js',
      previewUnlocked: false,
      statusFilter: 'all',
      versionSha: 'abc12345',
      cases: SYNTHETIC_INTAKE_CASES,
      abacAuditMessage: '',
      networkProof: proof,
      calcTenants: 4,
      calcSeats: 10,
    });
    assert.ok(openHtml.includes('Northshore Clinical Center'));
    assert.ok(openHtml.includes('CASE-1042'));
    assert.ok(openHtml.includes('404 Not Found'));
    assert.ok(openHtml.includes('deadbeef12345678'));

    const prMount = INSTITUTION_MOUNTS.find((m) => m.previewTokenRequired);
    assert.ok(prMount);
    const gatedHtml = renderClinicalPortalHtml({
      activeMount: prMount,
      resolvedBasePath: '/previews/pr-142',
      browserPathname: '/Build-Once-SPA-Platform/previews/pr-142/cases',
      assetUrl: '/previews/pr-142/assets/clinical-portal.js',
      previewUnlocked: false,
      statusFilter: 'all',
      versionSha: 'abc12345',
      cases: SYNTHETIC_INTAKE_CASES,
      abacAuditMessage: '',
      networkProof: proof,
      calcTenants: 4,
      calcSeats: 10,
    });
    assert.ok(gatedHtml.includes('HTTP 403 Preview Gate Active'));
  });

  it('should emit content-hashed clinical-portal.<hash>.js, runtime bootstrap, and version.json', async () => {
    const html = await fs.readFile(path.join(PORTAL_DIST, 'index.html'), 'utf8');
    const hashed = /assets\/clinical-portal\.([A-Za-z0-9_-]{8})\.js/.exec(html);
    assert.ok(hashed?.[0], 'Expected content-hashed assets/clinical-portal.<hash>.js');
    assert.ok(html.includes('__BUILD_ONCE_RESOLVE_ASSET__'));
    await fs.access(path.join(PORTAL_DIST, hashed[0]));

    const manifest = JSON.parse(await fs.readFile(path.join(PORTAL_DIST, 'version.json'), 'utf8'));
    assert.equal(manifest.appName, 'build-once-spa-clinical-portal');

    const seen = new Set();
    const crawl = async (absPath) => {
      if (seen.has(absPath)) return;
      seen.add(absPath);
      const src = await fs.readFile(absPath, 'utf8');
      for (const m of src.matchAll(/(?:from|import)\s+['"]([^'"]+)['"]/g)) {
        assert.ok(m[1].startsWith('.'), `Unexpected bare specifier "${m[1]}" in ${absPath}`);
        await crawl(path.resolve(path.dirname(absPath), m[1]));
      }
    };
    await crawl(path.join(PORTAL_DIST, hashed[0]));
    assert.ok(seen.size >= 1, 'Expected verified self-contained ESM bundle');
  });
});
