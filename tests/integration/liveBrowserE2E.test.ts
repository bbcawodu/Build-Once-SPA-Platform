import assert from 'node:assert/strict';
import { execFile, spawn } from 'node:child_process';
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
  return { server, baseUrl: `http://127.0.0.1:${address.port}`, unexpected404s };
}

interface CraftProbeResult {
  readonly scrollWidth: number;
  readonly innerWidth: number;
  readonly hasSkipLink: boolean;
  readonly emojiButtons: readonly string[];
  readonly rovingNextActive: boolean;
  readonly rovingFocusRetained: boolean;
  readonly drawerOpened: boolean;
  readonly drawerClosedOnEscape: boolean;
  readonly drawerFocusRestored: boolean;
}

async function runCdpCraftProbe(chrome: string, url: string, width: number, height: number): Promise<CraftProbeResult> {
  const proc = spawn(
    chrome,
    ['--headless=new', '--disable-gpu', '--no-sandbox', '--disable-dev-shm-usage', '--remote-debugging-port=0', `--window-size=${width},${height}`, 'about:blank'],
    { stdio: ['ignore', 'ignore', 'pipe'] },
  );

  try {
    const wsUrl = await new Promise<string>((resolve, reject) => {
      let stderrBuf = '';
      const timer = setTimeout(() => reject(new Error(`Chrome CDP startup timed out: ${stderrBuf}`)), 15_000);
      proc.stderr.on('data', (chunk: Buffer) => {
        stderrBuf += chunk.toString('utf8');
        const match = /DevTools listening on (ws:\/\/[^\s]+)/.exec(stderrBuf);
        if (match?.[1]) {
          clearTimeout(timer);
          resolve(match[1]);
        }
      });
      proc.once('exit', (code) => {
        clearTimeout(timer);
        reject(new Error(`Chrome exited early (${code}): ${stderrBuf}`));
      });
    });

    const parsed = new URL(wsUrl);
    const listRes = await fetch(`http://127.0.0.1:${parsed.port}/json/list`);
    const targets = (await listRes.json()) as Array<{ type: string; webSocketDebuggerUrl?: string }>;
    const pageWsUrl = targets.find((t) => t.type === 'page' && t.webSocketDebuggerUrl)?.webSocketDebuggerUrl;
    assert.ok(pageWsUrl, 'Expected DevTools page target WebSocket URL');

    const ws = new WebSocket(pageWsUrl);
    await new Promise<void>((resolve, reject) => {
      ws.addEventListener('open', () => resolve(), { once: true });
      ws.addEventListener('error', (e) => reject(e), { once: true });
    });

    let seq = 0;
    const pending = new Map<number, { resolve: (v: Record<string, unknown>) => void; reject: (e: Error) => void }>();
    ws.addEventListener('message', (ev) => {
      const msg = JSON.parse(String(ev.data)) as { id?: number; result?: Record<string, unknown>; error?: { message: string } };
      if (typeof msg.id === 'number' && pending.has(msg.id)) {
        const p = pending.get(msg.id)!;
        pending.delete(msg.id);
        if (msg.error) p.reject(new Error(msg.error.message));
        else p.resolve(msg.result ?? {});
      }
    });

    const send = (method: string, params: Record<string, unknown> = {}): Promise<Record<string, unknown>> =>
      new Promise((resolve, reject) => {
        const id = ++seq;
        pending.set(id, { resolve, reject });
        ws.send(JSON.stringify({ id, method, params }));
      });

    await send('Page.enable');
    await send('Emulation.setDeviceMetricsOverride', { width, height, deviceScaleFactor: 1, mobile: width <= 500 });
    await send('Page.navigate', { url });

    for (let attempt = 0; attempt < 40; attempt += 1) {
      const readyRes = await send('Runtime.evaluate', {
        expression: `Boolean(document.querySelector('[role="tablist"]') && document.querySelector('a.skip-link'))`,
        returnByValue: true,
      });
      if ((readyRes['result'] as { value?: boolean } | undefined)?.value === true) break;
      await new Promise((r) => setTimeout(r, 150));
    }

    const evalExpr = `(async () => {
      const scrollWidth = document.documentElement.scrollWidth;
      const innerWidth = window.innerWidth;
      const hasSkipLink = Boolean(document.querySelector('a.skip-link[href="#top"]'));
      const emojiRe = /[\\u23F8\\u23EE\\u23ED\\u2B07\\u{1F300}-\\u{1FAFF}]/u;
      const emojiButtons = Array.from(document.querySelectorAll('button')).map((b) => b.textContent || '').filter((t) => emojiRe.test(t));

      const tablist = document.querySelector('[role="tablist"]');
      const tabs = tablist ? Array.from(tablist.querySelectorAll('[role="tab"]')) : [];
      let rovingNextActive = false;
      let rovingFocusRetained = false;
      if (tabs.length >= 2) {
        tabs[0].focus();
        tabs[0].dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowRight', bubbles: true, cancelable: true }));
        const updatedTabs = Array.from(document.querySelector('[role="tablist"]').querySelectorAll('[role="tab"]'));
        rovingNextActive = updatedTabs[1]?.getAttribute('aria-selected') === 'true';
        rovingFocusRetained = document.activeElement === updatedTabs[1];
      }

      const openBtn = document.querySelector('#btn-mobile-nav');
      const drawer = document.querySelector('#mobile-nav-drawer');
      let drawerOpened = false;
      let drawerClosedOnEscape = false;
      let drawerFocusRestored = false;
      if (openBtn && drawer) {
        openBtn.click();
        drawerOpened = !drawer.hidden && openBtn.getAttribute('aria-expanded') === 'true';
        window.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true, cancelable: true }));
        drawerClosedOnEscape = drawer.hidden && openBtn.getAttribute('aria-expanded') === 'false';
        drawerFocusRestored = document.activeElement === openBtn;
      }

      return { scrollWidth, innerWidth, hasSkipLink, emojiButtons, rovingNextActive, rovingFocusRetained, drawerOpened, drawerClosedOnEscape, drawerFocusRestored };
    })()`;

    const evalRes = await send('Runtime.evaluate', { expression: evalExpr, awaitPromise: true, returnByValue: true });
    ws.close();

    const value = (evalRes['result'] as { value?: CraftProbeResult } | undefined)?.value;
    assert.ok(value, 'Expected CraftProbeResult from headless Chrome');
    return value;
  } finally {
    proc.kill('SIGKILL');
  }
}

describe('Live Headless Browser Subpath Routing & Hydration E2E (RFC-001 SHOULD Gate)', () => {
  it('should boot Clinical Portal and Defense Console behind subpath mounts, update real URL paths, verify live SHA-256, and survive deep-subpath reload with 0 asset 404s [SPEC-PERF-001]', async (t) => {
    const chrome = findChromeBinary();
    if (!chrome) {
      t.diagnostic('Headless Chrome unavailable on runner; skipping live browser DOM check.');
      return;
    }

    const { server, baseUrl, unexpected404s } = await startSubpathServer();
    try {
      const runChrome = async (urlPath: string, expectedText: string): Promise<string> => {
        let lastDom = '';
        for (let attempt = 0; attempt < 3; attempt += 1) {
          const { stdout } = await execFileAsync(
            chrome,
            ['--headless=new', '--disable-gpu', '--no-sandbox', '--disable-dev-shm-usage', '--virtual-time-budget=10000', '--dump-dom', `${baseUrl}${urlPath}`],
            { encoding: 'utf8', timeout: 25_000, maxBuffer: 4 * 1024 * 1024 },
          );
          lastDom = stdout;
          if (stdout.includes(expectedText)) return stdout;
        }
        return lastDom;
      };

      const clinicalRootDom = await runChrome('/Build-Once-SPA-Platform/', '30-Second Guided Proof');
      assert.equal(clinicalRootDom.includes('Loading Regulated Build-Once Portal'), false, 'Clinical portal must not hang on boot placeholder');
      assert.ok(clinicalRootDom.includes('30-Second Guided Proof'), 'RFC-001 §10.6 Level 1: Cold-start 30-second walk-in strip must render');
      assert.ok(clinicalRootDom.includes('Sky-High Control-Plane Inventory'), 'RFC-001 §10.6 Level 1: Sky-High overview baseline must render populated');
      assert.ok(clinicalRootDom.includes('CASE-1042') && clinicalRootDom.includes('ATO-9001'), 'RFC-001 §10.6 Level 1: Populated non-empty initial records required');
      assert.ok(clinicalRootDom.includes('aria-selected="true" class="active"'), 'RFC-001 §10.6 Level 1: Active tab affordance must be highlighted');
      assert.ok(clinicalRootDom.includes('diff-fail') && clinicalRootDom.includes('diff-pass'), 'RFC-001 §10.6 Level 1: Before-vs-After contrast must render');
      assert.ok(clinicalRootDom.includes('/Build-Once-SPA-Platform/hospital-north/cases'), 'Clinical portal must push real subpath URL');
      assert.ok(/SHA-256:\s*[a-f0-9]{16}/.test(clinicalRootDom), 'Clinical portal must compute live browser Web Crypto SHA-256');
      assert.ok(clinicalRootDom.includes('404 Not Found'), 'Clinical portal live probe must prove unprefixed /assets/ fails with 404');

      const clinicalDeepDom = await runChrome('/Build-Once-SPA-Platform/clinic-west/cases', 'Westside Outpatient Clinic');
      assert.ok(clinicalDeepDom.includes('Westside Outpatient Clinic'), 'Deep subpath reload must hydrate matching Westside tenant');

      const defenseRootDom = await runChrome('/Build-Once-SPA-Platform/defense/', '30-Second Guided Proof');
      assert.equal(defenseRootDom.includes('Booting Air-Gapped Mission'), false, 'Defense console must not hang on boot placeholder');
      assert.ok(defenseRootDom.includes('30-Second Guided Proof'), 'RFC-001 §10.6 Level 1: Defense console cold-start strip must render');
      assert.ok(defenseRootDom.includes('Sky-High All-Enclave Matrix'), 'RFC-001 §10.6 Level 1: Sky-High 4-enclave matrix must render');
      assert.ok(defenseRootDom.includes('/Build-Once-SPA-Platform/defense/#/enclave/nipr-dev'), 'Defense console must push real enclave URL');
      assert.ok(defenseRootDom.includes('class="active" data-fmv-source="eo-daylight"'), 'Active FMV tab must highlight');
      assert.ok(/SHA-256:\s*[a-f0-9]{16}/.test(defenseRootDom), 'Defense console must compute live browser Web Crypto SHA-256');

      const defenseDeepDom = await runChrome('/Build-Once-SPA-Platform/defense/#/enclave/govcloud-stg', 'HTTP 403 GovCloud Preview Gate');
      assert.ok(defenseDeepDom.includes('HTTP 403 GovCloud Preview Gate'), 'Deep enclave reload must hydrate GovCloud PR preview gate');

      assert.deepEqual(unexpected404s, [], `Expected 0 unexpected asset 404s, got: ${unexpected404s.join(', ')}`);
    } finally {
      await new Promise<void>((resolve) => {
        server.close(() => resolve());
      });
    }
  });

  it('should enforce 0px horizontal overflow at 390px/1280px, skip-to-content, zero emoji chrome, roving keyboard tablists, and Escape drawer focus restore [SPEC-VIS-001] [SPEC-INT-001]', async (t) => {
    const chrome = findChromeBinary();
    if (!chrome) {
      t.diagnostic('Headless Chrome unavailable on runner; skipping live CDP interaction check.');
      return;
    }

    const { server, baseUrl } = await startSubpathServer();
    try {
      const targets: Array<{ name: string; path: string; width: number; height: number }> = [
        { name: 'Clinical Portal (390px mobile)', path: '/Build-Once-SPA-Platform/', width: 390, height: 844 },
        { name: 'Clinical Portal (1280px desktop)', path: '/Build-Once-SPA-Platform/', width: 1280, height: 800 },
        { name: 'Defense Console (390px mobile)', path: '/Build-Once-SPA-Platform/defense/', width: 390, height: 844 },
        { name: 'Defense Console (1280px desktop)', path: '/Build-Once-SPA-Platform/defense/', width: 1280, height: 800 },
      ];

      for (const target of targets) {
        const res = await runCdpCraftProbe(chrome, `${baseUrl}${target.path}`, target.width, target.height);
        assert.ok(
          res.scrollWidth <= res.innerWidth,
          `${target.name}: expected zero horizontal overflow (scrollWidth=${res.scrollWidth} <= innerWidth=${res.innerWidth})`,
        );
        assert.equal(res.hasSkipLink, true, `${target.name}: skip-to-content link must render`);
        assert.deepEqual(res.emojiButtons, [], `${target.name}: product chrome buttons must contain zero emojis`);
        assert.equal(res.rovingNextActive, true, `${target.name}: ArrowRight must activate next tab with aria-selected=true`);
        assert.equal(res.rovingFocusRetained, true, `${target.name}: focus must stay on newly active tab after ArrowRight`);
        if (target.width <= 860) {
          assert.equal(res.drawerOpened, true, `${target.name}: mobile drawer must open cleanly`);
          assert.equal(res.drawerClosedOnEscape, true, `${target.name}: Escape must close mobile drawer`);
          assert.equal(res.drawerFocusRestored, true, `${target.name}: Escape must restore focus to mobile menu trigger`);
        }
      }
    } finally {
      await new Promise<void>((resolve) => {
        server.close(() => resolve());
      });
    }
  });
});
