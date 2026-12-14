import { spawn } from 'node:child_process';
import fs from 'node:fs';
import fsp from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';

import type { VerificationCheckResult } from './verifyDeployment.ts';

export type BrowserSmokeEngine = 'auto' | 'playwright' | 'chrome';

export interface BrowserSmokeObservation {
  engine: 'playwright' | 'chrome' | 'custom';
  finalUrl: string;
  title: string;
  bodyText: string;
  selectorFound: boolean;
  consoleErrors: string[];
  pageErrors: string[];
  failedResponses: Array<{ url: string; status: number }>;
}

export type BrowserSmokeRunner = (
  options: ResolvedBrowserSmokeInput,
) => Promise<BrowserSmokeObservation>;

export interface BrowserSmokeOptions {
  /** Target URL to load in headless Chromium (e.g. a hard-refreshed PR preview deep link). */
  url: string;
  /** Optional preview token to append for one-time `?preview_token` cookie bootstrap. */
  previewToken?: string;
  /** Optional CSS selector asserted to exist after render. */
  expectSelector?: string;
  /** Optional substring asserted to appear in rendered `document.body.innerText`. */
  expectText?: string;
  /** Engine selection: `'auto'` tries Playwright first, then system Chrome/Chromium via CDP. */
  engine?: BrowserSmokeEngine;
  /** Maximum navigation + settle wait in ms. Defaults to `15000`. */
  timeoutMs?: number;
  /** Post-load settle window in ms for async SPA chunks to finish mounting. Defaults to `500`. */
  settleMs?: number;
  /** Ignore automatic browser `/favicon.ico` 404 requests. Defaults to `true`. */
  ignoreFavicon404?: boolean;
  /** Optional custom runner (useful for deterministic unit tests). */
  runner?: BrowserSmokeRunner;
}

export interface ResolvedBrowserSmokeInput {
  targetUrl: string;
  expectSelector?: string;
  timeoutMs: number;
  settleMs: number;
}

export interface BrowserSmokeReport {
  ok: boolean;
  engine: string;
  finalUrl?: string;
  checks: VerificationCheckResult[];
}

const SYSTEM_CHROME_CANDIDATES = [
  '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
  '/Applications/Chromium.app/Contents/MacOS/Chromium',
  '/usr/bin/google-chrome',
  '/usr/bin/google-chrome-stable',
  '/usr/bin/chromium',
  '/usr/bin/chromium-browser',
];

export function findSystemChromeExecutable(): string | undefined {
  const envPath = process.env.CHROME_PATH?.trim();
  if (envPath && fs.existsSync(envPath)) {
    return envPath;
  }
  for (const candidate of SYSTEM_CHROME_CANDIDATES) {
    if (fs.existsSync(candidate)) {
      return candidate;
    }
  }
  return undefined;
}

async function tryLoadPlaywright(): Promise<
  | {
      chromium: {
        launch: (opts: { headless: boolean }) => Promise<{
          newPage: () => Promise<{
            on: (event: string, listener: (...args: unknown[]) => void) => void;
            goto: (url: string, opts: { waitUntil: string; timeout: number }) => Promise<unknown>;
            waitForTimeout: (ms: number) => Promise<void>;
            evaluate: <T>(fn: (...args: unknown[]) => T, arg?: unknown) => Promise<T>;
            url: () => string;
          }>;
          close: () => Promise<void>;
        }>;
      };
    }
  | undefined
> {
  for (const pkg of ['playwright', 'playwright-core']) {
    try {
      const mod = (await import(pkg)) as Record<string, unknown>;
      if (mod && typeof mod.chromium === 'object' && mod.chromium !== null) {
        return mod as {
          chromium: {
            launch: (opts: { headless: boolean }) => Promise<{
              newPage: () => Promise<{
                on: (event: string, listener: (...args: unknown[]) => void) => void;
                goto: (url: string, opts: { waitUntil: string; timeout: number }) => Promise<unknown>;
                waitForTimeout: (ms: number) => Promise<void>;
                evaluate: <T>(fn: (...args: unknown[]) => T, arg?: unknown) => Promise<T>;
                url: () => string;
              }>;
              close: () => Promise<void>;
            }>;
          };
        };
      }
    } catch {
      // Optional dependency not installed; fall through cleanly.
    }
  }
  return undefined;
}

async function runWithPlaywright(
  input: ResolvedBrowserSmokeInput,
): Promise<BrowserSmokeObservation | undefined> {
  const pw = await tryLoadPlaywright();
  if (!pw) return undefined;

  const browser = await pw.chromium.launch({ headless: true });
  try {
    const page = await browser.newPage();
    const consoleErrors: string[] = [];
    const pageErrors: string[] = [];
    const failedResponses: Array<{ url: string; status: number }> = [];

    page.on('console', (msg: unknown) => {
      const m = msg as { type?: () => string; text?: () => string };
      if (m.type?.() === 'error') {
        consoleErrors.push(m.text?.() ?? 'console.error');
      }
    });
    page.on('pageerror', (err: unknown) => {
      pageErrors.push(err instanceof Error ? err.message : String(err));
    });
    page.on('response', (res: unknown) => {
      const r = res as { status?: () => number; url?: () => string };
      const status = r.status?.() ?? 0;
      if (status >= 400) {
        failedResponses.push({ url: r.url?.() ?? '', status });
      }
    });

    await page.goto(input.targetUrl, {
      waitUntil: 'networkidle',
      timeout: input.timeoutMs,
    });
    if (input.settleMs > 0) {
      await page.waitForTimeout(input.settleMs);
    }

    const dom = await page.evaluate(
      (selector: unknown) => {
        const doc = (globalThis as { document?: { title?: string; body?: { innerText?: string }; querySelector?: (s: string) => unknown } }).document;
        return {
          title: doc?.title ?? '',
          bodyText: doc?.body?.innerText ?? '',
          selectorFound:
            typeof selector === 'string' && selector.length > 0
              ? Boolean(doc?.querySelector?.(selector))
              : true,
        };
      },
      input.expectSelector ?? '',
    );

    return {
      engine: 'playwright',
      finalUrl: page.url(),
      title: dom.title,
      bodyText: dom.bodyText,
      selectorFound: dom.selectorFound,
      consoleErrors,
      pageErrors,
      failedResponses,
    };
  } finally {
    await browser.close();
  }
}

async function runWithSystemChromeCdp(
  input: ResolvedBrowserSmokeInput,
): Promise<BrowserSmokeObservation | undefined> {
  const chromeBin = findSystemChromeExecutable();
  if (!chromeBin) return undefined;

  const userDataDir = await fsp.mkdtemp(path.join(os.tmpdir(), 'build-once-cdp-'));
  const proc = spawn(
    chromeBin,
    [
      '--headless=new',
      '--disable-gpu',
      '--no-sandbox',
      '--disable-background-networking',
      '--remote-debugging-port=0',
      `--user-data-dir=${userDataDir}`,
      'about:blank',
    ],
    { stdio: ['ignore', 'ignore', 'pipe'] },
  );

  try {
    const devToolsBase = await new Promise<string>((resolve, reject) => {
      let stderrBuf = '';
      const timer = setTimeout(
        () => reject(new Error(`Timed out starting headless Chrome (${input.timeoutMs}ms)`)),
        input.timeoutMs,
      );
      proc.stderr.on('data', (chunk: Buffer) => {
        stderrBuf += chunk.toString('utf8');
        const match = stderrBuf.match(/DevTools listening on (ws:\/\/127\.0\.0\.1:(\d+)\/[^\s]+)/);
        if (match) {
          clearTimeout(timer);
          resolve(`http://127.0.0.1:${match[2]}`);
        }
      });
      proc.once('exit', (code) => {
        clearTimeout(timer);
        reject(new Error(`Headless Chrome exited prematurely with code ${code ?? 'null'}`));
      });
    });

    const targetsRes = await fetch(`${devToolsBase}/json/list`);
    const targets = (await targetsRes.json()) as Array<{
      type?: string;
      webSocketDebuggerUrl?: string;
    }>;
    const pageTarget = targets.find((t) => t.type === 'page' && t.webSocketDebuggerUrl);
    if (!pageTarget?.webSocketDebuggerUrl) {
      throw new Error('Headless Chrome did not expose a debuggable page target.');
    }

    const ws = new WebSocket(pageTarget.webSocketDebuggerUrl);
    await new Promise<void>((resolve, reject) => {
      const timer = setTimeout(() => reject(new Error('CDP WebSocket connect timeout')), input.timeoutMs);
      ws.addEventListener('open', () => {
        clearTimeout(timer);
        resolve();
      });
      ws.addEventListener('error', (ev) => {
        clearTimeout(timer);
        reject(new Error(`CDP WebSocket error: ${String(ev)}`));
      });
    });

    let nextId = 1;
    const pending = new Map<
      number,
      { resolve: (val: Record<string, unknown>) => void; reject: (err: Error) => void }
    >();
    const consoleErrors: string[] = [];
    const pageErrors: string[] = [];
    const failedResponses: Array<{ url: string; status: number }> = [];
    let loadResolve: (() => void) | undefined;
    const loadPromise = new Promise<void>((resolve) => {
      loadResolve = resolve;
    });

    ws.addEventListener('message', (event) => {
      const msg = JSON.parse(String(event.data)) as {
        id?: number;
        method?: string;
        params?: Record<string, unknown>;
        result?: Record<string, unknown>;
        error?: { message?: string };
      };

      if (typeof msg.id === 'number') {
        const waiter = pending.get(msg.id);
        if (waiter) {
          pending.delete(msg.id);
          if (msg.error) {
            waiter.reject(new Error(msg.error.message ?? 'CDP command failed'));
          } else {
            waiter.resolve(msg.result ?? {});
          }
        }
        return;
      }

      if (msg.method === 'Page.loadEventFired') {
        loadResolve?.();
      } else if (msg.method === 'Runtime.consoleAPICalled') {
        const params = msg.params ?? {};
        if (params.type === 'error') {
          const args = Array.isArray(params.args) ? params.args : [];
          const text = args
            .map((a) => {
              const obj = a as { value?: unknown; description?: string };
              return obj.value !== undefined ? String(obj.value) : (obj.description ?? '');
            })
            .filter(Boolean)
            .join(' ');
          consoleErrors.push(text || 'console.error');
        }
      } else if (msg.method === 'Runtime.exceptionThrown') {
        const details = (msg.params?.exceptionDetails ?? {}) as {
          text?: string;
          exception?: { description?: string };
        };
        pageErrors.push(details.exception?.description ?? details.text ?? 'Uncaught exception');
      } else if (msg.method === 'Network.responseReceived') {
        const response = (msg.params?.response ?? {}) as { url?: string; status?: number };
        const status = response.status ?? 0;
        if (status >= 400) {
          failedResponses.push({ url: response.url ?? '', status });
        }
      }
    });

    const send = (method: string, params: Record<string, unknown> = {}) =>
      new Promise<Record<string, unknown>>((resolve, reject) => {
        const id = nextId++;
        const timer = setTimeout(() => {
          pending.delete(id);
          reject(new Error(`CDP timeout waiting for ${method}`));
        }, input.timeoutMs);
        pending.set(id, {
          resolve: (val) => {
            clearTimeout(timer);
            resolve(val);
          },
          reject: (err) => {
            clearTimeout(timer);
            reject(err);
          },
        });
        ws.send(JSON.stringify({ id, method, params }));
      });

    try {
      await send('Page.enable');
      await send('Runtime.enable');
      await send('Network.enable');
      await send('Page.navigate', { url: input.targetUrl });

      let loadTimer: ReturnType<typeof setTimeout> | undefined;
      try {
        await Promise.race([
          loadPromise,
          new Promise<void>((_, reject) => {
            loadTimer = setTimeout(
              () => reject(new Error(`Navigation timeout after ${input.timeoutMs}ms`)),
              input.timeoutMs,
            );
          }),
        ]);
      } finally {
        if (loadTimer) clearTimeout(loadTimer);
      }

      if (input.settleMs > 0) {
        await new Promise((resolve) => setTimeout(resolve, input.settleMs));
      }

      const selectorExpr = JSON.stringify(input.expectSelector ?? '');
      const evalRes = await send('Runtime.evaluate', {
        expression: `(() => {
          const sel = ${selectorExpr};
          return {
            finalUrl: window.location.href,
            title: document.title || '',
            bodyText: document.body ? (document.body.innerText || '') : '',
            selectorFound: sel ? Boolean(document.querySelector(sel)) : true
          };
        })()`,
        returnByValue: true,
      });

      const val = ((evalRes.result as { value?: Record<string, unknown> } | undefined)?.value ??
        {}) as {
        finalUrl?: string;
        title?: string;
        bodyText?: string;
        selectorFound?: boolean;
      };

      return {
        engine: 'chrome',
        finalUrl: val.finalUrl ?? input.targetUrl,
        title: val.title ?? '',
        bodyText: val.bodyText ?? '',
        selectorFound: val.selectorFound !== false,
        consoleErrors,
        pageErrors,
        failedResponses,
      };
    } finally {
      ws.close();
    }
  } finally {
    proc.kill('SIGKILL');
    await fsp.rm(userDataDir, { recursive: true, force: true }).catch(() => undefined);
  }
}

/**
 * Executes a headless Chromium smoke check against a deployed SPA view (or local edge
 * simulator) asserting zero browser console errors, zero uncaught exceptions, zero HTTP
 * >=400 asset failures, and expected rendered DOM output.
 *
 * Uses Playwright when installed (`playwright` / `playwright-core`) and automatically
 * falls back to system Chrome/Chromium over Chrome DevTools Protocol (zero npm deps).
 */
export async function verifyBrowserSmoke(
  options: BrowserSmokeOptions,
): Promise<BrowserSmokeReport> {
  const parsed = new URL(options.url);
  if (options.previewToken && !parsed.searchParams.has('preview_token')) {
    parsed.searchParams.set('preview_token', options.previewToken);
  }

  const input: ResolvedBrowserSmokeInput = {
    targetUrl: parsed.toString(),
    expectSelector: options.expectSelector,
    timeoutMs: options.timeoutMs ?? 15000,
    settleMs: options.settleMs ?? 500,
  };

  let observation: BrowserSmokeObservation | undefined;
  const engineChoice = options.engine ?? 'auto';

  if (options.runner) {
    observation = await options.runner(input);
  } else if (engineChoice === 'playwright') {
    observation = await runWithPlaywright(input);
  } else if (engineChoice === 'chrome') {
    observation = await runWithSystemChromeCdp(input);
  } else {
    observation = (await runWithPlaywright(input)) ?? (await runWithSystemChromeCdp(input));
  }

  if (!observation) {
    return {
      ok: false,
      engine: 'unavailable',
      checks: [
        {
          name: 'browser-engine',
          ok: false,
          detail:
            'No headless browser engine found. Install "playwright" / "playwright-core" or set CHROME_PATH to a Chrome/Chromium binary.',
        },
      ],
    };
  }

  const ignoreFavicon404 = options.ignoreFavicon404 !== false;
  const failedResponses = ignoreFavicon404
    ? observation.failedResponses.filter(
        (r) => !(r.status === 404 && /\/favicon\.ico(?:$|\?)/i.test(r.url)),
      )
    : observation.failedResponses;

  const checks: VerificationCheckResult[] = [
    {
      name: 'browser-console-errors',
      ok: observation.consoleErrors.length === 0,
      detail:
        observation.consoleErrors.length === 0
          ? `0 console errors (${observation.engine})`
          : `${observation.consoleErrors.length} console error(s): ${observation.consoleErrors.join(' | ')}`,
    },
    {
      name: 'browser-page-errors',
      ok: observation.pageErrors.length === 0,
      detail:
        observation.pageErrors.length === 0
          ? '0 uncaught page exceptions'
          : `${observation.pageErrors.length} uncaught exception(s): ${observation.pageErrors.join(' | ')}`,
    },
    {
      name: 'browser-network-errors',
      ok: failedResponses.length === 0,
      detail:
        failedResponses.length === 0
          ? '0 HTTP >=400 asset/document responses'
          : `${failedResponses.length} failed response(s): ${failedResponses.map((r) => `${r.status} ${r.url}`).join(', ')}`,
    },
  ];

  const hasText = observation.bodyText.trim().length > 0;
  const matchesExpectedText = options.expectText
    ? observation.bodyText.includes(options.expectText)
    : true;
  const domOk = hasText && observation.selectorFound && matchesExpectedText;

  let domDetail = `Rendered "${observation.title || 'SPA'}" at ${observation.finalUrl}`;
  if (!hasText) {
    domDetail = 'Rendered document body is empty (possible blank-screen boot failure)';
  } else if (!observation.selectorFound) {
    domDetail = `Expected selector "${options.expectSelector}" not found in rendered DOM`;
  } else if (!matchesExpectedText) {
    domDetail = `Expected text "${options.expectText}" not found in rendered DOM`;
  }

  checks.push({
    name: 'browser-dom-render',
    ok: domOk,
    detail: domDetail,
  });

  return {
    ok: checks.every((c) => c.ok),
    engine: observation.engine,
    finalUrl: observation.finalUrl,
    checks,
  };
}
