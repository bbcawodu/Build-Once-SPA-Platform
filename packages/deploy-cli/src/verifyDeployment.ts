import { verifyBrowserSmoke } from './browserSmoke.ts';
import type { BrowserSmokeOptions } from './browserSmoke.ts';
import { validateVersionManifest } from './manifest.ts';
import type { VersionManifest } from './manifest.ts';

export interface VerifyDeploymentOptions {
  /** Base URL of the deployed mount (e.g. `https://app.example.com/previews/pr-142/`). */
  url: string;
  /** Optional commit SHA prefix expected in `version.json`. */
  expectedSha?: string;
  /** Deep-link route checked for SPA HTML rewrite. Defaults to `'items/99'`. */
  deepLinkPath?: string;
  /** Optional preview token used to bootstrap a gated preview session cookie. */
  previewToken?: string;
  /** Whether to verify bare subpath redirect (`302 -> /`). Auto-enabled for subpath URLs. */
  checkBareRedirect?: boolean;
  /**
   * Optional headless browser smoke verification layered on top of HTTP probes
   * to assert zero browser console errors, zero uncaught exceptions, zero >=400 assets,
   * and expected rendered DOM output on the deep-linked view.
   */
  browserSmoke?: boolean | Omit<BrowserSmokeOptions, 'url'>;
}

export interface VerificationCheckResult {
  name: string;
  ok: boolean;
  detail: string;
}

export interface VerificationReport {
  ok: boolean;
  targetUrl: string;
  manifest?: VersionManifest;
  checks: VerificationCheckResult[];
}

/**
 * Live post-deploy quality gate that verifies any deployed CloudFront mount
 * (or the local edge simulator) over real HTTP:
 * 1. Optional preview token bootstrap (`?preview_token=...` -> `302` + `HttpOnly` cookie)
 * 2. Bare subpath trailing-slash redirect (`302`)
 * 3. `version.json` availability, schema validity, and optional SHA parity
 * 4. Deep-link hard refresh returning `200 text/html` with Cache-Control header
 */
export async function verifyLiveDeployment(
  options: VerifyDeploymentOptions,
): Promise<VerificationReport> {
  const parsed = new URL(options.url);
  const normalizedPath = parsed.pathname.endsWith('/')
    ? parsed.pathname
    : `${parsed.pathname}/`;
  const targetUrl = `${parsed.origin}${normalizedPath}`;
  const isSubpathMount = normalizedPath !== '/';
  const checkBareRedirect = options.checkBareRedirect ?? isSubpathMount;
  const deepLinkSegment = (options.deepLinkPath ?? 'items/99').replace(/^\/+/, '');

  const checks: VerificationCheckResult[] = [];
  const requestHeaders: Record<string, string> = {};

  // 1. Optional preview token cookie bootstrap
  if (options.previewToken) {
    const bareUrl = isSubpathMount
      ? `${parsed.origin}${normalizedPath.slice(0, -1)}`
      : targetUrl;
    const bootstrapUrl = `${bareUrl}?preview_token=${encodeURIComponent(options.previewToken)}`;
    const res = await fetch(bootstrapUrl, { redirect: 'manual' });
    const setCookie = res.headers.get('set-cookie') ?? '';
    const location = res.headers.get('location') ?? '';
    const cookiePair = setCookie.split(';', 1)[0] ?? '';

    const ok =
      res.status === 302 &&
      location === normalizedPath &&
      cookiePair.includes('=') &&
      !location.includes(options.previewToken);

    if (cookiePair) {
      requestHeaders.cookie = cookiePair;
    }

    checks.push({
      name: 'preview-token-bootstrap',
      ok,
      detail: ok
        ? `302 -> ${location} with session cookie set and token stripped`
        : `Expected 302 -> ${normalizedPath} with cookie, got ${res.status} -> ${location}`,
    });
  }

  // 2. Bare subpath trailing-slash redirect
  if (checkBareRedirect && isSubpathMount) {
    const bareUrl = `${parsed.origin}${normalizedPath.slice(0, -1)}`;
    const res = await fetch(bareUrl, {
      redirect: 'manual',
      headers: requestHeaders,
    });
    const location = res.headers.get('location') ?? '';
    const ok = res.status === 302 && location === normalizedPath;
    checks.push({
      name: 'bare-subpath-redirect',
      ok,
      detail: ok
        ? `302 -> ${location}`
        : `Expected 302 -> ${normalizedPath}, got ${res.status} -> ${location}`,
    });
  }

  // 3. version.json provenance manifest check
  let manifest: VersionManifest | undefined;
  const manifestUrl = `${targetUrl}version.json`;
  const manifestRes = await fetch(manifestUrl, { headers: requestHeaders });
  if (manifestRes.status !== 200) {
    checks.push({
      name: 'version-manifest',
      ok: false,
      detail: `Expected 200 from ${manifestUrl}, got ${manifestRes.status}`,
    });
  } else {
    try {
      const json = (await manifestRes.json()) as unknown;
      manifest = validateVersionManifest(json);
      const shaMatches = options.expectedSha
        ? manifest.commitSha
            .toLowerCase()
            .startsWith(options.expectedSha.trim().toLowerCase())
        : true;
      checks.push({
        name: 'version-manifest',
        ok: shaMatches,
        detail: shaMatches
          ? `Valid manifest (${manifest.releaseId} @ ${manifest.commitSha.slice(0, 8)})`
          : `SHA mismatch: expected prefix "${options.expectedSha}", got "${manifest.commitSha}"`,
      });
    } catch (err) {
      checks.push({
        name: 'version-manifest',
        ok: false,
        detail: err instanceof Error ? err.message : String(err),
      });
    }
  }

  // 4. Deep-link hard refresh HTML rewrite check
  const deepUrl = `${targetUrl}${deepLinkSegment}`;
  const deepRes = await fetch(deepUrl, { headers: requestHeaders });
  const contentType = deepRes.headers.get('content-type') ?? '';
  const cacheControl = deepRes.headers.get('cache-control') ?? '';
  const deepOk =
    deepRes.status === 200 &&
    contentType.toLowerCase().includes('text/html') &&
    cacheControl.includes('max-age=');

  checks.push({
    name: 'deep-link-html-rewrite',
    ok: deepOk,
    detail: deepOk
      ? `200 text/html with Cache-Control: ${cacheControl}`
      : `Expected 200 text/html with max-age, got ${deepRes.status} (${contentType}, ${cacheControl})`,
  });

  // 5. Optional headless browser smoke verification (Playwright or system Chrome CDP)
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
    manifest,
    checks,
  };
}
