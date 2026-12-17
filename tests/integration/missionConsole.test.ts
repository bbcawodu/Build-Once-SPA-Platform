import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import path from 'node:path';
import { describe, it } from 'node:test';
import { fileURLToPath } from 'node:url';

import {
  DEFENSE_COST_ROWS,
  ENCLAVE_PROFILES,
  computeTelemetryAtTime,
  evaluateEnclaveBoundaryProbe,
  renderMissionConsoleHtml,
  runAllEnclaveBoundaryAudit,
} from '../../examples/mission-console/dist-lib/index.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const MISSION_DIST = path.resolve(__dirname, '../../examples/mission-console/dist');

describe('Air-Gapped GovCloud Build-Once & Flight-Test FMV Console POC', () => {
  it('should compute deterministic frame telemetry, enforce enclave boundary probes, and render Sky-High + Single views', () => {
    const t0 = computeTelemetryAtTime(0);
    const t10 = computeTelemetryAtTime(10);
    assert.equal(t0.frameNum, 0);
    assert.equal(t10.frameNum, 240);
    assert.ok(t10.altitudeFt > 27000 && t10.airspeedKts > 350);

    const gov = ENCLAVE_PROFILES.find((e) => e.id === 'govcloud-stg');
    const scif = ENCLAVE_PROFILES.find((e) => e.id === 'airgap-scif');
    assert.ok(gov && scif);

    const govBlock = evaluateEnclaveBoundaryProbe(gov, 'unauthenticated-access', false);
    assert.equal(govBlock.allowed, false);
    assert.equal(govBlock.httpStatus, '403 Forbidden');

    const scifBlock = evaluateEnclaveBoundaryProbe(scif, 'external-cdn-egress', false);
    assert.equal(scifBlock.allowed, false);
    assert.equal(scifBlock.httpStatus, 'BLOCKED (0 Egress)');

    const audit = runAllEnclaveBoundaryAudit(false);
    assert.equal(audit.totalChecks, 4);
    assert.equal(audit.enforcedChecks, 4);

    const html = renderMissionConsoleHtml({
      enclave: gov,
      enclaveViewMode: 'sky-high-matrix',
      boundaryVerdicts: audit.verdicts,
      resolvedBasePath: '/govcloud/previews/pr-208',
      browserPathname: '/Build-Once-SPA-Platform/defense/#/enclave/govcloud-stg',
      assetUrl: '/govcloud/previews/pr-208/assets/mission-console.js',
      versionSha: 'abc12345',
      networkProof: {
        brokenUrl: '/assets/mission-console.js',
        brokenHttpStatus: '404 Not Found',
        liveHttpStatus: '200 OK',
        liveBytes: 18500,
        liveSha256: 'cafebabe12345678',
      },
      previewUnlocked: false,
      activeSourceId: 'flir-thermal',
      activeClipLabel: 'FLIR Thermal IR (Offline 24fps)',
      isPlaying: true,
      markers: [],
      calcEnclaves: 4,
      calcReleasesPerMonth: 8,
    });

    assert.ok(html.includes('Sky-High All-Enclave Matrix'));
    assert.ok(html.includes('Terminology &amp; Plain-English Reference'), 'Defense console must include formal + plain-English glossary');
    assert.ok(html.includes('Non-classified Internet Protocol Router Network'), 'Glossary must formally expand NIPR');
    assert.ok(html.includes('<abbr title='), 'Acronyms must include hover definitions');
    assert.ok(html.includes('id="cold-start-audit-banner"'), 'Cold-start strip must display immediate inline enclave audit status');
    assert.ok(html.includes('id="enclave-audit-results"'), 'Audit verdicts container must expose scroll anchor');
    assert.ok(html.includes('HTTP 403 GovCloud Preview Gate'));
    assert.ok(html.includes('LIVE SYNCHRONIZED TELEMETRY'));
    assert.ok(html.includes('class="active" data-fmv-source="flir-thermal"'));
    assert.ok(html.includes('cafebabe12345678'));
    assert.equal(html.includes('<iframe'), false);
    assert.equal(DEFENSE_COST_ROWS.length, 4);
  });

  it('should emit content-hashed mission-console.<hash>.js, runtime bootstrap, and version.json', async () => {
    const html = await fs.readFile(path.join(MISSION_DIST, 'index.html'), 'utf8');
    const hashed = /assets\/mission-console\.([A-Za-z0-9_-]{8})\.js/.exec(html);
    assert.ok(hashed?.[0], 'Expected content-hashed assets/mission-console.<hash>.js');
    assert.ok(html.includes('__BUILD_ONCE_RESOLVE_ASSET__'));
    await fs.access(path.join(MISSION_DIST, hashed[0]));

    const manifest = JSON.parse(await fs.readFile(path.join(MISSION_DIST, 'version.json'), 'utf8'));
    assert.equal(manifest.appName, 'build-once-spa-mission-console');

    const seen = new Set<string>();
    const crawl = async (absPath: string): Promise<void> => {
      if (seen.has(absPath)) return;
      seen.add(absPath);
      const src = await fs.readFile(absPath, 'utf8');
      for (const m of src.matchAll(/(?:from|import)\s+['"]([^'"]+)['"]/g)) {
        const specifier = m[1];
        assert.ok(specifier && specifier.startsWith('.'), `Unexpected bare specifier "${specifier}" in ${absPath}`);
        await crawl(path.resolve(path.dirname(absPath), specifier));
      }
    };
    await crawl(path.join(MISSION_DIST, hashed[0]));
    assert.ok(seen.size >= 1, 'Expected verified self-contained ESM bundle');
  });
});
