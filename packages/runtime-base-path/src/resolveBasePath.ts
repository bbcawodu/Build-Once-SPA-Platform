import type {
  BasePathPattern,
  GlobalRuntimeLike,
  ResolveBasePathOptions,
  RuntimeBasePathSnapshot,
} from './types.ts';

/**
 * Default mount patterns for immutable S3/CloudFront deployments:
 * - `/previews/<preview-id>` (ephemeral PR previews, e.g. `/previews/pr-142`)
 * - `/releases/<release-tag>` (pinned release snapshots, e.g. `/releases/v2.4.0-a1b2c3d`)
 */
export const DEFAULT_MOUNT_PATTERNS: readonly BasePathPattern[] = Object.freeze([
  /^\/previews\/[^/]+/,
  /^\/releases\/[^/]+/,
]);

/**
 * Protocols used by packaged Smart TV / hybrid web containers (Samsung Tizen `.wgt`,
 * LG WebOS `.ipk`, Capacitor, Electron, browser extensions) where root-relative `/`
 * paths resolve against the device filesystem instead of the app bundle directory.
 */
export const PACKAGED_APP_PROTOCOLS: readonly string[] = Object.freeze([
  'file:',
  'app:',
  'widget:',
  'capacitor:',
  'chrome-extension:',
]);

const DEFAULT_META_TAG_NAME = 'app-base-path';

/**
 * Safe global lookup compatible with legacy Smart TV engines (e.g. Chromium 53-70
 * on Tizen 4/5 and WebOS 4/5) that predate `globalThis`.
 */
export function getSafeRuntimeGlobal(
  explicitGlobal?: GlobalRuntimeLike,
): GlobalRuntimeLike {
  if (explicitGlobal) {
    return explicitGlobal;
  }
  if (typeof globalThis !== 'undefined') {
    return globalThis as unknown as GlobalRuntimeLike;
  }
  if (typeof window !== 'undefined') {
    return window as unknown as GlobalRuntimeLike;
  }
  if (typeof self !== 'undefined') {
    return self as unknown as GlobalRuntimeLike;
  }
  return {};
}

/**
 * Returns true if the given URL protocol belongs to a packaged local app container
 * (such as `file:` on Tizen `.wgt` / WebOS `.ipk` or `app:`).
 */
export function isPackagedAppProtocol(
  protocol: string | null | undefined,
): boolean {
  if (!protocol) {
    return false;
  }
  const normalized = protocol.trim().toLowerCase();
  return PACKAGED_APP_PROTOCOLS.indexOf(normalized) !== -1;
}

/**
 * Detects whether the current runtime is executing from a packaged local bundle
 * (`file:`, `app:`, `widget:`, etc.) rather than an HTTP/HTTPS origin.
 */
export function isPackagedAppRuntime(
  options: ResolveBasePathOptions = {},
): boolean {
  const runtimeGlobal = getSafeRuntimeGlobal(options.runtimeGlobal);
  const protocol =
    options.protocol ??
    (runtimeGlobal.location ? runtimeGlobal.location.protocol : undefined);
  return isPackagedAppProtocol(protocol);
}

/**
 * Normalizes a base path into a safe, canonical POSIX path:
 * - Always starts with `/`
 * - Collapses repeated slashes (`/foo//bar/` -> `/foo/bar`)
 * - Strips query strings and hashes
 * - Removes trailing slash except for root `'/'`
 * - Rejects full URLs and protocol-relative prefixes (`//...`) by falling back to `'/'`
 */
export function normalizeBasePath(rawPath: string | null | undefined): string {
  if (!rawPath) {
    return '/';
  }

  const trimmed = rawPath.trim();
  if (!trimmed || trimmed === '/') {
    return '/';
  }

  // Reject scheme-qualified URLs (e.g. https://evil.example/foo or javascript:...)
  if (/^[a-zA-Z][a-zA-Z0-9+.-]*:/.test(trimmed)) {
    return '/';
  }

  // Strip query string and fragment if accidentally passed
  const withoutQueryOrHash = trimmed.split(/[?#]/, 1)[0] ?? '';
  if (!withoutQueryOrHash) {
    return '/';
  }

  // Reject protocol-relative inputs like //evil.example/path
  if (withoutQueryOrHash.startsWith('//')) {
    return '/';
  }

  const rawSegments = withoutQueryOrHash.split('/');
  const safeSegments: string[] = [];

  for (let i = 0; i < rawSegments.length; i += 1) {
    const segment = rawSegments[i];
    if (!segment || segment === '.') {
      continue;
    }
    if (segment === '..') {
      safeSegments.pop();
      continue;
    }
    safeSegments.push(segment);
  }

  if (safeSegments.length === 0) {
    return '/';
  }

  return `/${safeSegments.join('/')}`;
}

function matchPattern(pathname: string, pattern: BasePathPattern): string | null {
  if (typeof pattern === 'string') {
    const normalizedPrefix = normalizeBasePath(pattern);
    if (normalizedPrefix === '/') {
      return '/';
    }

    if (
      pathname === normalizedPrefix ||
      pathname.startsWith(`${normalizedPrefix}/`)
    ) {
      return normalizedPrefix;
    }

    return null;
  }

  const flags = pattern.flags.replace(/[gy]/g, '');
  const anchoredSource = pattern.source.startsWith('^')
    ? pattern.source
    : `^${pattern.source}`;
  const regex = new RegExp(anchoredSource, flags);
  const match = regex.exec(pathname);

  if (!match || !match[0]) {
    return null;
  }

  const matched = normalizeBasePath(match[0]);
  if (
    matched !== '/' &&
    pathname !== matched &&
    !pathname.startsWith(`${matched}/`)
  ) {
    return null;
  }

  return matched;
}

function readMetaBasePath(
  runtimeGlobal: GlobalRuntimeLike,
  metaTagName: string,
): string | null {
  const doc = runtimeGlobal.document;
  if (!doc || typeof doc.querySelector !== 'function') {
    return null;
  }

  const meta = doc.querySelector(`meta[name="${metaTagName}"]`);
  const content = meta ? meta.getAttribute('content') : null;
  const trimmed = content ? content.trim() : '';
  return trimmed ? trimmed : null;
}

/**
 * Resolves the active SPA mount base path at runtime so a single immutable build
 * can serve cleanly from `/`, any subpath (`/previews/pr-142`, `/partner-a/app`),
 * or a packaged Smart TV bundle (`file://`, `app://`).
 *
 * Resolution precedence:
 * 1. `options.override`
 * 2. `runtimeGlobal.__BUILD_ONCE_BASE_PATH__`
 * 3. `<meta name="app-base-path" content="...">`
 * 4. Packaged app check (`file:`, `app:`, `widget:`, etc. -> returns `'/'`; use `toPublicPath` / `resolveStaticAssetUrl` for `'./'` relative asset loading)
 * 5. First matching entry in `options.mountPatterns` against `pathname`
 * 6. `options.defaultBasePath` (defaults to `'/'`)
 */
export function resolveBasePath(options: ResolveBasePathOptions = {}): string {
  const runtimeGlobal = getSafeRuntimeGlobal(options.runtimeGlobal);

  if (options.override !== undefined) {
    return normalizeBasePath(options.override);
  }

  const globalOverride = runtimeGlobal.__BUILD_ONCE_BASE_PATH__;
  if (typeof globalOverride === 'string' && globalOverride.trim().length > 0) {
    return normalizeBasePath(globalOverride);
  }

  const metaTagName = options.metaTagName ?? DEFAULT_META_TAG_NAME;
  const metaBasePath = readMetaBasePath(runtimeGlobal, metaTagName);
  if (metaBasePath !== null) {
    return normalizeBasePath(metaBasePath);
  }

  if (isPackagedAppRuntime(options)) {
    return '/';
  }

  const rawPathname =
    options.pathname ??
    (runtimeGlobal.location ? runtimeGlobal.location.pathname : undefined) ??
    '/';
  const pathname = normalizeBasePath(rawPathname);
  const patterns = options.mountPatterns ?? DEFAULT_MOUNT_PATTERNS;

  for (let i = 0; i < patterns.length; i += 1) {
    const pattern = patterns[i];
    if (pattern === undefined) {
      continue;
    }
    const matched = matchPattern(pathname, pattern);
    if (matched !== null) {
      return matched;
    }
  }

  return normalizeBasePath(options.defaultBasePath ?? '/');
}

/**
 * Converts a normalized base path into the trailing-slash string required by
 * Webpack's `__webpack_public_path__` (`'/'`, `'/previews/pr-142/'`, or `'./'`
 * when running inside a packaged Smart TV app container).
 */
export function toPublicPath(
  basePath: string,
  options: { packagedApp?: boolean } = {},
): string {
  if (options.packagedApp) {
    return './';
  }
  const normalized = normalizeBasePath(basePath);
  return normalized === '/' ? '/' : `${normalized}/`;
}

/**
 * Converts a normalized base path into a router basename (`''` for root mount
 * or packaged app, `'/previews/pr-142'` for HTTP subpath mounts).
 */
export function toRouterBasename(basePath: string): string {
  const normalized = normalizeBasePath(basePath);
  return normalized === '/' ? '' : normalized;
}

/**
 * Strips the active base path prefix from a browser pathname to yield an
 * application-internal route path (always starting with `'/'`).
 */
export function stripBasePath(pathname: string, basePath: string): string {
  const normalizedPath = normalizeBasePath(pathname);
  const normalizedBase = normalizeBasePath(basePath);

  if (normalizedBase === '/') {
    return normalizedPath;
  }

  if (normalizedPath === normalizedBase) {
    return '/';
  }

  if (normalizedPath.startsWith(`${normalizedBase}/`)) {
    return normalizedPath.slice(normalizedBase.length);
  }

  return normalizedPath;
}

/**
 * Convenience helper returning basePath, Webpack publicPath, router basename,
 * and packaged-app detection together.
 */
export function getRuntimeBasePathSnapshot(
  options: ResolveBasePathOptions = {},
): RuntimeBasePathSnapshot {
  const isPackagedApp = isPackagedAppRuntime(options);
  const basePath = resolveBasePath(options);
  return {
    basePath,
    publicPath: toPublicPath(basePath, { packagedApp: isPackagedApp }),
    routerBasename: isPackagedApp ? '' : toRouterBasename(basePath),
    isPackagedApp,
  };
}
