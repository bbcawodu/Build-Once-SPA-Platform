import { validateVersionManifest } from '../manifest.ts';
import type { VersionManifest } from '../manifest.ts';
import type { VerificationCheckResult } from '../verifyDeployment.ts';

export async function checkPreviewTokenBootstrap({
  origin,
  normalizedPath,
  targetUrl,
  isSubpathMount,
  previewToken,
  requestHeaders,
}: {
  origin: string;
  normalizedPath: string;
  targetUrl: string;
  isSubpathMount: boolean;
  previewToken: string;
  requestHeaders: Record<string, string>;
}): Promise<VerificationCheckResult> {
  const bareUrl = isSubpathMount
    ? `${origin}${normalizedPath.slice(0, -1)}`
    : targetUrl;
  const bootstrapUrl = `${bareUrl}?preview_token=${encodeURIComponent(previewToken)}`;
  const res = await fetch(bootstrapUrl, { redirect: 'manual' });
  const setCookie = res.headers.get('set-cookie') ?? '';
  const location = res.headers.get('location') ?? '';
  const cookiePair = setCookie.split(';', 1)[0] ?? '';

  const ok =
    res.status === 302 &&
    location === normalizedPath &&
    cookiePair.includes('=') &&
    !location.includes(previewToken);

  if (cookiePair) {
    requestHeaders.cookie = cookiePair;
  }

  return {
    name: 'preview-token-bootstrap',
    ok,
    detail: ok
      ? `302 -> ${location} with session cookie set and token stripped`
      : `Expected 302 -> ${normalizedPath} with cookie, got ${res.status} -> ${location}`,
  };
}

export async function checkBareSubpathRedirect({
  origin,
  normalizedPath,
  requestHeaders,
}: {
  origin: string;
  normalizedPath: string;
  requestHeaders: Record<string, string>;
}): Promise<VerificationCheckResult> {
  const bareUrl = `${origin}${normalizedPath.slice(0, -1)}`;
  const res = await fetch(bareUrl, {
    redirect: 'manual',
    headers: requestHeaders,
  });

  const location = res.headers.get('location') ?? '';
  const ok = res.status === 302 && location === normalizedPath;

  return {
    name: 'bare-subpath-redirect',
    ok,
    detail: ok
      ? `302 -> ${location}`
      : `Expected 302 -> ${normalizedPath}, got ${res.status} -> ${location}`,
  };
}

export async function checkVersionManifest({
  targetUrl,
  expectedSha,
  requestHeaders,
}: {
  targetUrl: string;
  expectedSha?: string;
  requestHeaders: Record<string, string>;
}): Promise<{ check: VerificationCheckResult; manifest?: VersionManifest }> {
  const manifestUrl = `${targetUrl}version.json`;
  const manifestRes = await fetch(manifestUrl, { headers: requestHeaders });
  if (manifestRes.status !== 200) {
    return {
      check: {
        name: 'version-manifest',
        ok: false,
        detail: `Expected 200 from ${manifestUrl}, got ${manifestRes.status}`,
      },
    };
  }

  try {
    const json = (await manifestRes.json()) as unknown;
    const manifest = validateVersionManifest(json);
    const shaMatches = expectedSha
      ? manifest.commitSha
          .toLowerCase()
          .startsWith(expectedSha.trim().toLowerCase())
      : true;

    return {
      manifest,
      check: {
        name: 'version-manifest',
        ok: shaMatches,
        detail: shaMatches
          ? `Valid manifest (${manifest.releaseId} @ ${manifest.commitSha.slice(0, 8)})`
          : `SHA mismatch: expected prefix "${expectedSha}", got "${manifest.commitSha}"`,
      },
    };
  } catch (err) {
    return {
      check: {
        name: 'version-manifest',
        ok: false,
        detail: err instanceof Error ? err.message : String(err),
      },
    };
  }
}

export async function checkDeepLinkHtmlRewrite({
  deepUrl,
  requestHeaders,
}: {
  deepUrl: string;
  requestHeaders: Record<string, string>;
}): Promise<VerificationCheckResult> {
  const deepRes = await fetch(deepUrl, { headers: requestHeaders });
  const contentType = deepRes.headers.get('content-type') ?? '';
  const cacheControl = deepRes.headers.get('cache-control') ?? '';
  const deepOk =
    deepRes.status === 200 &&
    contentType.toLowerCase().includes('text/html') &&
    cacheControl.includes('max-age=');

  return {
    name: 'deep-link-html-rewrite',
    ok: deepOk,
    detail: deepOk
      ? `200 text/html with Cache-Control: ${cacheControl}`
      : `Expected 200 text/html with max-age, got ${deepRes.status} (${contentType}, ${cacheControl})`,
  };
}
