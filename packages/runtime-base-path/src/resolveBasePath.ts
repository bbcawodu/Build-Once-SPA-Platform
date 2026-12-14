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

const DEFAULT_META_TAG_NAME = 'app-base-path';

/**
 * Normalizes a base path into a safe, canonical POSIX path:
 * - Always starts with `/`
 * - Collapses repeated slashes (`//foo///bar/` -> `/foo/bar`)
 * - Strips query strings and hashes
 * - Removes trailing slash except for root `'/'`
 * - Rejects full URLs / protocol-relative prefixes by falling back to `'/'`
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

  // Normalize slashes and filter dot segments
  const rawSegments = withoutQueryOrHash.split('/');
  const safeSegments: string[] = [];

  for (const segment of rawSegments) {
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

  // Clone regex without global/sticky state mutations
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
  const content = meta?.getAttribute('content')?.trim();
  return content ? content : null;
}

/**
 * Resolves the active SPA mount base path at runtime so a single immutable build
 * can serve cleanly from `/` or any subpath (e.g. `/previews/pr-142`, `/partner-a/app`).
 *
 * Resolution precedence:
 * 1. `options.override`
 * 2. `globalThis.__BUILD_ONCE_BASE_PATH__`
 * 3. `<meta name="app-base-path" content="...">`
 * 4. First matching entry in `options.mountPatterns` against `pathname`
 * 5. `options.defaultBasePath` (defaults to `'/'`)
 */
export function resolveBasePath(options: ResolveBasePathOptions = {}): string {
  const runtimeGlobal: GlobalRuntimeLike =
    options.runtimeGlobal ?? (globalThis as unknown as GlobalRuntimeLike);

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

  const rawPathname =
    options.pathname ?? runtimeGlobal.location?.pathname ?? '/';
  const pathname = normalizeBasePath(rawPathname);
  const patterns = options.mountPatterns ?? DEFAULT_MOUNT_PATTERNS;

  for (const pattern of patterns) {
    const matched = matchPattern(pathname, pattern);
    if (matched !== null) {
      return matched;
    }
  }

  return normalizeBasePath(options.defaultBasePath ?? '/');
}

/**
 * Converts a normalized base path into the trailing-slash string required by
 * Webpack's `__webpack_public_path__` (`'/'` or `'/previews/pr-142/'`).
 */
export function toPublicPath(basePath: string): string {
  const normalized = normalizeBasePath(basePath);
  return normalized === '/' ? '/' : `${normalized}/`;
}

/**
 * Converts a normalized base path into a router basename (`''` for root mount,
 * or `'/previews/pr-142'` for subpath mounts).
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
 * Convenience helper returning basePath, Webpack publicPath, and router basename together.
 */
export function getRuntimeBasePathSnapshot(
  options: ResolveBasePathOptions = {},
): RuntimeBasePathSnapshot {
  const basePath = resolveBasePath(options);
  return {
    basePath,
    publicPath: toPublicPath(basePath),
    routerBasename: toRouterBasename(basePath),
  };
}
