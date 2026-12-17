import assert from 'node:assert/strict';
import { execFile } from 'node:child_process';
import fs from 'node:fs';
import fsp from 'node:fs/promises';
import http from 'node:http';
import path from 'node:path';
import { describe, it } from 'node:test';
import { fileURLToPath } from 'node:url';
import { promisify } from 'node:util';

const execFileAsync = promisify(execFile);
const __dirname = path.dirname(fileURLToPath(import.meta.url));
const REPO_ROOT = path.resolve(__dirname, '../..');
const CLINICAL_DIST = path.join(REPO_ROOT, 'examples/clinical-portal/dist');
const DEFENSE_DIST = path.join(REPO_ROOT, 'examples/mission-console/dist');

const MIME_TYPES: Record<string, string> = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
};

function findChromeBinary(): string | null {
  const candidates = [
    process.env['CHROME_BIN'],
    '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
    '/usr/bin/google-chrome',
    '/usr/bin/chromium',
    '/usr/bin/chromium-browser',
  ].filter((p): p is string => Boolean(p));

  return candidates.find((p) => fs.existsSync(p)) ?? null;
}

function injectMetaBasePath(html: string, basePath: string): string {
  return html.replace('<head>', `<head>\n    <meta name="app-base-path" content="${basePath}" />`);
}

async function startSubpathServer() {
  const unexpected404s: string[] = [];

  const server = http.createServer(async (req, res) => {
    const pathname = (req.url || '/').split('?')[0] ?? '/';
    const isDefense = pathname.startsWith('/Build-Once-SPA-Platform/defense');
    const mountPrefix = isDefense ? '/Build-Once-SPA-Platform/defense' : '/Build-Once-SPA-Platform';
    const distRoot = isDefense ? DEFENSE_DIST : CLINICAL_DIST;

    if (!pathname.startsWith(mountPrefix)) {
      res.writeHead(404);
      res.end('Not Found');
      return;
    }

    const rel = pathname.slice(mountPrefix.length).replace(/^\/+/, '');
    const candidate = path.join(distRoot, rel || 'index.html');
    const isAssetReq = rel.startsWith('assets/') || rel.endsWith('.json') || rel.endsWith('.js');

    try {
      const stat = await fsp.stat(candidate);
      if (stat.isFile()) {
        const ext = path.extname(candidate);
        let body = await fsp.readFile(candidate);
        if (ext === '.html') body = Buffer.from(injectMetaBasePath(body.toString('utf8'), mountPrefix), 'utf8');
        res.writeHead(200, { 'Content-Type': MIME_TYPES[ext] || 'application/octet-stream' });
        res.end(body);
        return;
      }
    } catch {
      if (isAssetReq) {
        unexpected404s.push(pathname);
        res.writeHead(404);
        res.end(`Missing asset: ${pathname}`);
        return;
      }
    }

    const indexHtml = injectMetaBasePath(await fsp.readFile(path.join(distRoot, 'index.html'), 'utf8'), mountPrefix);
    res.writeHead(200, { 'Content-Type': MIME_TYPES['.html'] });
    res.end(indexHtml);
  });

  await new Promise<void>((resolve) => {
    server.listen(0, '127.0.0.1', resolve);
  });
  const address = server.address();
  assert.ok(address && typeof address !== 'string');
  const { port } = address;
  return { server, baseUrl: `http://127.0.0.1:${port}`, unexpected404s };
}

describe('Live Headless Browser Subpath Routing & Hydration E2E (RFC-001 SHOULD Gate)', () => {
  it('should boot Clinical Portal and Defense Console behind subpath mounts, update real URL paths, verify live SHA-256, and survive deep-subpath reload with 0 asset 404s', async (t) => {
    const chrome = findChromeBinary();
    if (!chrome) {
      t.diagnostic('Headless Chrome unavailable on runner; skipping live browser DOM check.');
      return;
    }

    const { server, baseUrl, unexpected404s } = await startSubpathServer();
    try {
      const runChrome = async (urlPath: string): Promise<string> => {
        const { stdout } = await execFileAsync(
          chrome,
          ['--headless=new', '--disable-gpu', '--no-sandbox', '--disable-dev-shm-usage', '--virtual-time-budget=3500', '--dump-dom', `${baseUrl}${urlPath}`],
          { encoding: 'utf8', timeout: 20_000, maxBuffer: 4 * 1024 * 1024 },
        );
        return stdout;
      };

      const clinicalRootDom = await runChrome('/Build-Once-SPA-Platform/');
      assert.equal(clinicalRootDom.includes('Loading Regulated Build-Once Portal'), false, 'Clinical portal must not hang on boot placeholder');
      assert.ok(clinicalRootDom.includes('30-Second Guided Proof'), 'RFC-001 §10.6 Level 1: Cold-start 30-second walk-in strip must render');
      assert.ok(clinicalRootDom.includes('Sky-High Control-Plane Inventory'), 'RFC-001 §10.6 Level 1: Sky-High overview baseline must render populated');
      assert.ok(clinicalRootDom.includes('CASE-1042') && clinicalRootDom.includes('ATO-9001'), 'RFC-001 §10.6 Level 1: Populated non-empty initial records required');
      assert.ok(clinicalRootDom.includes('aria-selected="true" class="active"'), 'RFC-001 §10.6 Level 1: Active tab affordance must be highlighted');
      assert.ok(clinicalRootDom.includes('diff-fail') && clinicalRootDom.includes('diff-pass'), 'RFC-001 §10.6 Level 1: Before-vs-After contrast must render');
      assert.ok(clinicalRootDom.includes('/Build-Once-SPA-Platform/hospital-north/cases'), 'Clinical portal must push real subpath URL');
      assert.ok(/SHA-256:\s*[a-f0-9]{16}/.test(clinicalRootDom), 'Clinical portal must compute live browser Web Crypto SHA-256');
      assert.ok(clinicalRootDom.includes('404 Not Found'), 'Clinical portal live probe must prove unprefixed /assets/ fails with 404');

      const clinicalDeepDom = await runChrome('/Build-Once-SPA-Platform/clinic-west/cases');
      assert.ok(clinicalDeepDom.includes('Westside Outpatient Clinic'), 'Deep subpath reload must hydrate matching Westside tenant');

      const defenseRootDom = await runChrome('/Build-Once-SPA-Platform/defense/');
      assert.equal(defenseRootDom.includes('Booting Air-Gapped Mission'), false, 'Defense console must not hang on boot placeholder');
      assert.ok(defenseRootDom.includes('30-Second Guided Proof'), 'RFC-001 §10.6 Level 1: Defense console cold-start strip must render');
      assert.ok(defenseRootDom.includes('Sky-High All-Enclave Matrix'), 'RFC-001 §10.6 Level 1: Sky-High 4-enclave matrix must render');
      assert.ok(defenseRootDom.includes('/Build-Once-SPA-Platform/defense/#/enclave/nipr-dev'), 'Defense console must push real enclave URL');
      assert.ok(defenseRootDom.includes('class="active" data-fmv-source="eo-daylight"'), 'Active FMV tab must highlight');
      assert.ok(/SHA-256:\s*[a-f0-9]{16}/.test(defenseRootDom), 'Defense console must compute live browser Web Crypto SHA-256');

      const defenseDeepDom = await runChrome('/Build-Once-SPA-Platform/defense/#/enclave/govcloud-stg');
      assert.ok(defenseDeepDom.includes('HTTP 403 GovCloud Preview Gate'), 'Deep enclave reload must hydrate GovCloud PR preview gate');

      assert.deepEqual(unexpected404s, [], `Expected 0 unexpected asset 404s, got: ${unexpected404s.join(', ')}`);
    } finally {
      await new Promise<void>((resolve) => {
        server.close(() => resolve());
      });
    }
  });
});
