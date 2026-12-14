import { spawn } from 'node:child_process';
import fs from 'node:fs';
import fsp from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';

import type { BrowserSmokeObservation, ResolvedBrowserSmokeInput } from './types.ts';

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
  if (envPath && fs.existsSync(envPath)) return envPath;
  return SYSTEM_CHROME_CANDIDATES.find((candidate) => fs.existsSync(candidate));
}

function waitForDevToolsEndpoint(
  proc: ReturnType<typeof spawn>,
  timeoutMs: number,
): Promise<string> {
  return new Promise((resolve, reject) => {
    let stderrBuf = '';
    const timer = setTimeout(
      () => reject(new Error(`Timed out starting headless Chrome (${timeoutMs}ms)`)),
      timeoutMs,
    );
    proc.stderr?.on('data', (chunk: Buffer) => {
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
}

function connectWebSocket(wsUrl: string, timeoutMs: number): Promise<WebSocket> {
  return new Promise((resolve, reject) => {
    const ws = new WebSocket(wsUrl);
    const timer = setTimeout(() => reject(new Error('CDP WebSocket connect timeout')), timeoutMs);
    ws.addEventListener('open', () => {
      clearTimeout(timer);
      resolve(ws);
    });
    ws.addEventListener('error', (ev) => {
      clearTimeout(timer);
      reject(new Error(`CDP WebSocket error: ${String(ev)}`));
    });
  });
}

function extractConsoleErrorText(params: Record<string, unknown>): string {
  const args = Array.isArray(params.args) ? params.args : [];
  const text = args
    .map((a) => {
      const obj = a as { value?: unknown; description?: string };
      return obj.value !== undefined ? String(obj.value) : (obj.description ?? '');
    })
    .filter(Boolean)
    .join(' ');
  return text || 'console.error';
}

export async function runWithSystemChromeCdp(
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
    const devToolsBase = await waitForDevToolsEndpoint(proc, input.timeoutMs);
    const targetsRes = await fetch(`${devToolsBase}/json/list`);
    const targets = (await targetsRes.json()) as Array<{
      type?: string;
      webSocketDebuggerUrl?: string;
    }>;
    const pageTarget = targets.find((t) => t.type === 'page' && t.webSocketDebuggerUrl);
    if (!pageTarget?.webSocketDebuggerUrl) {
      throw new Error('Headless Chrome did not expose a debuggable page target.');
    }

    const ws = await connectWebSocket(pageTarget.webSocketDebuggerUrl, input.timeoutMs);
    const pending = new Map<
      number,
      { resolve: (val: Record<string, unknown>) => void; reject: (err: Error) => void }
    >();
    const consoleErrors: string[] = [];
    const pageErrors: string[] = [];
    const failedResponses: Array<{ url: string; status: number }> = [];
    let nextId = 1;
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
        if (!waiter) return;
        pending.delete(msg.id);
        if (msg.error) waiter.reject(new Error(msg.error.message ?? 'CDP command failed'));
        else waiter.resolve(msg.result ?? {});
        return;
      }

      if (msg.method === 'Page.loadEventFired') {
        loadResolve?.();
      } else if (msg.method === 'Runtime.consoleAPICalled' && msg.params?.type === 'error') {
        consoleErrors.push(extractConsoleErrorText(msg.params));
      } else if (msg.method === 'Runtime.exceptionThrown') {
        const details = (msg.params?.exceptionDetails ?? {}) as {
          text?: string;
          exception?: { description?: string };
        };
        pageErrors.push(details.exception?.description ?? details.text ?? 'Uncaught exception');
      } else if (msg.method === 'Network.responseReceived') {
        const response = (msg.params?.response ?? {}) as { url?: string; status?: number };
        if ((response.status ?? 0) >= 400) {
          failedResponses.push({ url: response.url ?? '', status: response.status ?? 0 });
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
        {}) as { finalUrl?: string; title?: string; bodyText?: string; selectorFound?: boolean };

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
