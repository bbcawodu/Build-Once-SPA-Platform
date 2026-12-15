import { verifyBrowserSmoke } from './browserSmoke.ts';
import type { BrowserSmokeOptions } from './browserSmoke.ts';
import type { VersionManifest } from './manifest.ts';
import {
  checkBareSubpathRedirect,
  checkDeepLinkHtmlRewrite,
  checkPreviewTokenBootstrap,
  checkVersionManifest,
} from './verify/index.ts';

/** Target URL and assertion toggles for post-deploy HTTP and optional browser smoke verification. */
export interface VerifyDeploymentOptions {
  url: string;
  expectedSha?: string;
  deepLinkPath?: string;
  previewToken?: string;
  checkBareRedirect?: boolean;
  browserSmoke?: boolean | Omit<BrowserSmokeOptions, 'url'>;
}

/** Individual named pass/fail probe outcome included in deployment and browser smoke reports. */
export interface VerificationCheckResult {
  name: string;
  ok: boolean;
  detail: string;
}

/** Aggregated live-deployment verification report including the fetched `version.json` manifest. */
export interface VerificationReport {
  ok: boolean;
  targetUrl: string;
  manifest?: VersionManifest;
  checks: VerificationCheckResult[];
}

export async function verifyLiveDeployment(
  options: VerifyDeploymentOptions,
): Promise<VerificationReport> {
  const parsed = new URL(options.url);
  const normalizedPath = parsed.pathname.endsWith('/')
    ? parsed.pathname
    : `${parsed.pathname}/`;
  const targetUrl = `${parsed.origin}${normalizedPath}`;

  const isSubpathMount = normalizedPath !== '/';
  const shouldCheckBareRedirect = options.checkBareRedirect ?? isSubpathMount;
  const deepLinkSegment = (options.deepLinkPath ?? 'items/99').replace(/^\/+/, '');
  const deepUrl = `${targetUrl}${deepLinkSegment}`;

  const checks: VerificationCheckResult[] = [];
  const requestHeaders: Record<string, string> = {};

  if (options.previewToken) {
    checks.push(
      await checkPreviewTokenBootstrap({
        origin: parsed.origin,
        normalizedPath,
        targetUrl,
        isSubpathMount,
        previewToken: options.previewToken,
        requestHeaders,
      }),
    );
  }

  if (shouldCheckBareRedirect && isSubpathMount) {
    checks.push(
      await checkBareSubpathRedirect({
        origin: parsed.origin,
        normalizedPath,
        requestHeaders,
      }),
    );
  }

  const manifestOutcome = await checkVersionManifest({
    targetUrl,
    expectedSha: options.expectedSha,
    requestHeaders,
  });
  checks.push(manifestOutcome.check);

  checks.push(await checkDeepLinkHtmlRewrite({ deepUrl, requestHeaders }));

  if (options.browserSmoke) {
    const smokeOpts =
      typeof options.browserSmoke === 'object' ? options.browserSmoke : {};
    const browserReport = await verifyBrowserSmoke({
      ...smokeOpts,
      url: deepUrl,
      previewToken: smokeOpts.previewToken ?? options.previewToken,
    });
    checks.push(...browserReport.checks);
  }

  return {
    ok: checks.every((c) => c.ok),
    targetUrl,
    manifest: manifestOutcome.manifest,
    checks,
  };
}
