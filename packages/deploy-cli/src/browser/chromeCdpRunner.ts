import { spawn } from 'node:child_process';
import fs from 'node:fs';
import fsp from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';

import { createCdpSession } from './cdpSession.ts';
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
  chromeBin: string,
  timeoutMs: number,
): Promise<string> {
  return new Promise((resolve, reject) => {
    let stderrBuf = '';
    const formatStderrTail = (): string => {
      const trimmed = stderrBuf.trim().slice(-400);
      return trimmed ? ` | stderr: ${trimmed}` : ' | stderr: (empty)';
    };

    const timer = setTimeout(
      () => reject(new Error(`Timed out starting headless Chrome (${timeoutMs}ms, bin=${chromeBin})${formatStderrTail()}`)),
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
      reject(new Error(`Headless Chrome exited prematurely (code=${code ?? 'null'}, bin=${chromeBin})${formatStderrTail()}`));
    });
  });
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
      '--disable-dev-shm-usage',
      '--no-first-run',
      '--disable-background-networking',
      '--remote-debugging-port=0',
      `--user-data-dir=${userDataDir}`,
      'about:blank',
    ],
    { stdio: ['ignore', 'ignore', 'pipe'] },
  );

  try {
    const devToolsBase = await waitForDevToolsEndpoint(proc, chromeBin, input.timeoutMs);
    const targetsRes = await fetch(`${devToolsBase}/json/list`);
    const targets = (await targetsRes.json()) as Array<{
      type?: string;
      webSocketDebuggerUrl?: string;
    }>;
    const pageTarget = targets.find((t) => t.type === 'page' && t.webSocketDebuggerUrl);
    if (!pageTarget?.webSocketDebuggerUrl) {
      throw new Error('Headless Chrome did not expose a debuggable page target.');
    }

    const session = await createCdpSession(pageTarget.webSocketDebuggerUrl, input.timeoutMs);
    try {
      await session.send('Page.enable');
      await session.send('Runtime.enable');
      await session.send('Network.enable');
      await session.send('Page.navigate', { url: input.targetUrl });
      await session.waitForLoad(input.timeoutMs);

      if (input.settleMs > 0) {
        await new Promise((resolve) => setTimeout(resolve, input.settleMs));
      }

      const selectorExpr = JSON.stringify(input.expectSelector ?? '');
      const evalRes = await session.send('Runtime.evaluate', {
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
        consoleErrors: session.consoleErrors,
        pageErrors: session.pageErrors,
        failedResponses: session.failedResponses,
      };
    } finally {
      session.close();
    }
  } finally {
    proc.kill('SIGKILL');
    await fsp.rm(userDataDir, { recursive: true, force: true }).catch(() => undefined);
  }
}
