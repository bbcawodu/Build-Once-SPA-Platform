export interface PreviewAccessControlConfig {
  /**
   * Shared secret token(s) accepted via header, cookie, or one-time query param
   * (`?preview_token=...`, which sets an HttpOnly cookie and strips the token via 302).
   */
  readonly allowedTokens?: readonly string[];
  /** Optional list of exact viewer IP addresses (e.g. QA lab / corporate VPN egress IPs). */
  readonly allowedIps?: readonly string[];
  /** Header name checked for preview tokens. Defaults to `'x-preview-token'`. */
  readonly headerName?: string;
  /** Cookie name checked/set for preview sessions. Defaults to `'spa_preview_token'`. */
  readonly cookieName?: string;
  /** Query parameter name that bootstraps a preview session cookie. Defaults to `'preview_token'`. */
  readonly queryParamName?: string;
}

export interface CanaryRoutingConfig {
  /**
   * S3 release prefix to serve for canary traffic (e.g. `'/releases/v2.5.0-rc1'`).
   * Must match a published immutable release path in the bucket.
   */
  readonly canaryReleasePath: string;
  /** Percentage of root traffic (`0` to `100`) deterministically routed to canary. */
  readonly rolloutPercentage: number;
  /** Sticky channel cookie name (`canary` | `stable`). Defaults to `'spa_release_channel'`. */
  readonly cookieName?: string;
  /** QA override query parameter (`?release=canary|stable`). Defaults to `'release'`. */
  readonly queryParamName?: string;
}

export interface ViewerRequestFunctionOptions {
  /** Top-level subpath roots using `<root>/<id>/` isolation. Defaults to `['previews', 'releases']`. */
  readonly subpathRoots?: readonly string[];
  /** Subpath root protected by `previewAccessControl`. Defaults to `'previews'`. */
  readonly previewPrefix?: string;
  /** Optional access gating applied strictly to `/<previewPrefix>/*` requests. */
  readonly previewAccessControl?: PreviewAccessControlConfig;
  /** Optional progressive canary routing applied strictly to root `/` traffic. */
  readonly canary?: CanaryRoutingConfig;
}

function sanitizeSegment(raw: string, fallback: string): string {
  const cleaned = raw.trim().replace(/^\/+|\/+$/g, '');
  return /^[a-zA-Z0-9_-]+$/.test(cleaned) ? cleaned : fallback;
}

function normalizeReleasePath(raw: string): string {
  const cleaned = raw.trim().replace(/^\/+|\/+$/g, '');
  return cleaned ? `/${cleaned}` : '';
}

/**
 * Generates CloudFront Functions (JS 2.0) viewer-request source code supporting:
 * 1. Subpath-aware SPA deep-link routing (`/` and `/previews/<id>/`, `/releases/<tag>/`)
 * 2. Trailing-slash 302 normalization on bare subpath mounts (`/previews/pr-142` -> `/previews/pr-142/`)
 * 3. Optional internal-only preview gating via IP allowlist, header, cookie, or TV-friendly
 *    query-token bootstrap (`?preview_token=<token>` -> HttpOnly cookie + 302)
 * 4. Optional deterministic percentage canary routing (`0..100%`) with cookie & query overrides
 */
export function createViewerRequestFunctionCode(
  input: readonly string[] | ViewerRequestFunctionOptions = [
    'previews',
    'releases',
  ],
): string {
  const options: ViewerRequestFunctionOptions = Array.isArray(input)
    ? { subpathRoots: input }
    : (input as ViewerRequestFunctionOptions);

  const rawRoots = options.subpathRoots ?? ['previews', 'releases'];
  const sanitizedRoots = rawRoots
    .map((root) => root.trim().replace(/^\/+|\/+$/g, ''))
    .filter((root) => /^[a-zA-Z0-9_-]+$/.test(root));
  const roots = sanitizedRoots.length > 0 ? sanitizedRoots : ['previews', 'releases'];

  const previewPrefix = sanitizeSegment(
    options.previewPrefix ?? 'previews',
    'previews',
  );

  const access = options.previewAccessControl;
  const accessConfig = access
    ? {
        enabled: true,
        previewPrefix,
        allowedTokens: Array.from(access.allowedTokens ?? []).filter(Boolean),
        allowedIps: Array.from(access.allowedIps ?? []).filter(Boolean),
        headerName: (access.headerName ?? 'x-preview-token').toLowerCase(),
        cookieName: access.cookieName ?? 'spa_preview_token',
        queryParamName: access.queryParamName ?? 'preview_token',
      }
    : { enabled: false };

  const canary = options.canary;
  const clampedRollout = canary
    ? Math.max(0, Math.min(100, Math.round(canary.rolloutPercentage)))
    : 0;
  const normalizedCanaryPath = canary
    ? normalizeReleasePath(canary.canaryReleasePath)
    : '';
  const canaryConfig =
    canary && normalizedCanaryPath
      ? {
          enabled: true,
          releasePath: normalizedCanaryPath,
          rolloutPercentage: clampedRollout,
          cookieName: canary.cookieName ?? 'spa_release_channel',
          queryParamName: canary.queryParamName ?? 'release',
        }
      : { enabled: false };

  return `
const SUBPATH_ROOTS = ${JSON.stringify(roots)};
const PREVIEW_ACCESS = ${JSON.stringify(accessConfig)};
const CANARY_CONFIG = ${JSON.stringify(canaryConfig)};

function hasFileExtension(path) {
  const lastSlash = path.lastIndexOf('/');
  const lastSegment = lastSlash >= 0 ? path.slice(lastSlash + 1) : path;
  return lastSegment.length > 0 && lastSegment.includes('.');
}

function buildQueryString(querystring, omitKey) {
  if (!querystring) return '';
  const pairs = [];
  for (const key in querystring) {
    if (omitKey && key === omitKey) continue;
    const entry = querystring[key];
    if (!entry) continue;
    if (entry.multiValue && entry.multiValue.length > 0) {
      for (let i = 0; i < entry.multiValue.length; i++) {
        const val = entry.multiValue[i].value;
        pairs.push(val ? key + '=' + val : key);
      }
    } else if (entry.value !== undefined) {
      pairs.push(entry.value ? key + '=' + entry.value : key);
    }
  }
  return pairs.length > 0 ? '?' + pairs.join('&') : '';
}

function getQueryValue(querystring, key) {
  if (!querystring || !querystring[key]) return '';
  return querystring[key].value || '';
}

function getHeaderValue(headers, key) {
  if (!headers || !headers[key]) return '';
  return headers[key].value || '';
}

function getCookieValue(cookies, key) {
  if (!cookies || !cookies[key]) return '';
  return cookies[key].value || '';
}

function fnv1aBucket(seed) {
  let hash = 2166136261;
  for (let i = 0; i < seed.length; i++) {
    hash ^= seed.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  return (hash >>> 0) % 100;
}

function checkPreviewAccess(event, request, uri) {
  if (!PREVIEW_ACCESS.enabled) return null;

  const viewerIp = event.viewer && event.viewer.ip ? event.viewer.ip : '';
  if (
    PREVIEW_ACCESS.allowedIps.length > 0 &&
    PREVIEW_ACCESS.allowedIps.indexOf(viewerIp) !== -1
  ) {
    return null;
  }

  const headerToken = getHeaderValue(request.headers, PREVIEW_ACCESS.headerName);
  if (
    headerToken &&
    PREVIEW_ACCESS.allowedTokens.indexOf(headerToken) !== -1
  ) {
    return null;
  }

  const cookieToken = getCookieValue(request.cookies, PREVIEW_ACCESS.cookieName);
  if (
    cookieToken &&
    PREVIEW_ACCESS.allowedTokens.indexOf(cookieToken) !== -1
  ) {
    return null;
  }

  const queryToken = getQueryValue(
    request.querystring,
    PREVIEW_ACCESS.queryParamName
  );
  if (
    queryToken &&
    PREVIEW_ACCESS.allowedTokens.indexOf(queryToken) !== -1
  ) {
    const cleanQs = buildQueryString(
      request.querystring,
      PREVIEW_ACCESS.queryParamName
    );
    const segments = uri.split('/').filter(Boolean);
    const redirectUri =
      segments.length === 2 ? '/' + segments[0] + '/' + segments[1] + '/' : uri;
    const cookies = {};
    cookies[PREVIEW_ACCESS.cookieName] = {
      value: queryToken,
      attributes: 'HttpOnly; Secure; SameSite=Lax; Path=/' + PREVIEW_ACCESS.previewPrefix + '; Max-Age=43200'
    };
    return {
      statusCode: 302,
      statusDescription: 'Found',
      headers: {
        location: { value: redirectUri + cleanQs },
        'cache-control': { value: 'no-store' }
      },
      cookies: cookies
    };
  }

  return {
    statusCode: 403,
    statusDescription: 'Forbidden',
    headers: {
      'content-type': { value: 'text/plain; charset=utf-8' },
      'cache-control': { value: 'no-store' }
    },
    body: 'Preview access requires an authorized token or allowlisted IP.'
  };
}

function shouldRouteToCanary(event, request) {
  if (!CANARY_CONFIG.enabled) return false;

  const queryOverride = getQueryValue(
    request.querystring,
    CANARY_CONFIG.queryParamName
  ).toLowerCase();
  if (queryOverride === 'canary') return true;
  if (queryOverride === 'stable') return false;

  const cookieChannel = getCookieValue(
    request.cookies,
    CANARY_CONFIG.cookieName
  ).toLowerCase();
  if (cookieChannel === 'canary') return true;
  if (cookieChannel === 'stable') return false;

  if (CANARY_CONFIG.rolloutPercentage <= 0) return false;
  if (CANARY_CONFIG.rolloutPercentage >= 100) return true;

  const seed =
    (event.viewer && event.viewer.ip) ||
    getHeaderValue(request.headers, 'user-agent') ||
    'default';
  return fnv1aBucket(seed) < CANARY_CONFIG.rolloutPercentage;
}

function handler(event) {
  const request = event.request;
  const uri = request.uri || '/';
  const segments = uri.split('/').filter(Boolean);

  if (segments.length >= 2 && SUBPATH_ROOTS.indexOf(segments[0]) !== -1) {
    if (segments[0] === PREVIEW_ACCESS.previewPrefix) {
      const accessResult = checkPreviewAccess(event, request, uri);
      if (accessResult) {
        return accessResult;
      }
    }

    const mountPrefix = '/' + segments[0] + '/' + segments[1];

    // Redirect exact mount without trailing slash so relative ./assets/ resolve cleanly
    if (uri === mountPrefix) {
      const qs = buildQueryString(request.querystring);
      return {
        statusCode: 302,
        statusDescription: 'Found',
        headers: {
          location: { value: mountPrefix + '/' + qs },
          'cache-control': { value: 'max-age=60' }
        }
      };
    }

    if (uri === mountPrefix + '/') {
      request.uri = mountPrefix + '/index.html';
      return request;
    }

    if (!hasFileExtension(uri)) {
      request.uri = mountPrefix + '/index.html';
    }

    return request;
  }

  if (shouldRouteToCanary(event, request)) {
    if (uri === '/' || !hasFileExtension(uri)) {
      request.uri = CANARY_CONFIG.releasePath + '/index.html';
    } else {
      request.uri = CANARY_CONFIG.releasePath + (uri.startsWith('/') ? uri : '/' + uri);
    }
    return request;
  }

  if (uri === '/' || !hasFileExtension(uri)) {
    request.uri = '/index.html';
  }

  return request;
}
`.trim();
}
