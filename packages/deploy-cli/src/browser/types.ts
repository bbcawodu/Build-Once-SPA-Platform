import type { VerificationCheckResult } from '../verifyDeployment.ts';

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

export interface ResolvedBrowserSmokeInput {
  targetUrl: string;
  expectSelector?: string;
  timeoutMs: number;
  settleMs: number;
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

export interface BrowserSmokeReport {
  ok: boolean;
  engine: string;
  finalUrl?: string;
  checks: VerificationCheckResult[];
}
