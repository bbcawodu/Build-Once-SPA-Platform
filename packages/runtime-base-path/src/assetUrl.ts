import { normalizeBasePath, resolveBasePath } from './resolveBasePath.ts';
import type { AppRedirectOptions, StaticAssetOptions } from './types.ts';

const EXTERNAL_URL_PATTERN = /^(?:[a-zA-Z][a-zA-Z0-9+.-]*:|\/\/)/;

/**
 * Returns true if the URL is scheme-qualified (`https://`, `data:`, `blob:`, etc.)
 * or protocol-relative (`//cdn.example.com/...`) and therefore must not be prefixed.
 */
export function isExternalUrl(url: string): boolean {
  return EXTERNAL_URL_PATTERN.test(url.trim());
}

function splitPathSuffix(raw: string): { pathPart: string; suffix: string } {
  const match = /^([^?#]*)([?#].*)?$/.exec(raw);
  return {
    pathPart: match?.[1] ?? '',
    suffix: match?.[2] ?? '',
  };
}

/**
 * Resolves an unbundled static asset path (files in `public/`, favicons, runtime
 * scripts, manifests) against the active runtime base path.
 *
 * - Leaves external URLs (`https://`, `data:`, `//cdn...`) untouched.
 * - Idempotent: will not double-prefix a path that already starts with `basePath`.
 * - Preserves query strings and fragments (`?v=1`, `#icon`).
 */
export function resolveStaticAssetUrl(
  assetPath: string,
  options: StaticAssetOptions = {},
): string {
  const trimmed = assetPath.trim();
  if (!trimmed) {
    return options.basePath !== undefined
      ? normalizeBasePath(options.basePath)
      : resolveBasePath(options);
  }

  if (isExternalUrl(trimmed)) {
    return trimmed;
  }

  const basePath =
    options.basePath !== undefined
      ? normalizeBasePath(options.basePath)
      : resolveBasePath(options);

  const { pathPart, suffix } = splitPathSuffix(trimmed);
  const normalizedAsset = normalizeBasePath(pathPart);

  if (basePath === '/') {
    return `${normalizedAsset}${suffix}`;
  }

  if (
    normalizedAsset === basePath ||
    normalizedAsset.startsWith(`${basePath}/`)
  ) {
    return `${normalizedAsset}${suffix}`;
  }

  if (normalizedAsset === '/') {
    return `${basePath}${suffix}`;
  }

  return `${basePath}${normalizedAsset}${suffix}`;
}

/**
 * Builds a safe application redirect URL (for full-page navigations such as
 * `/login` or `/session-expired`) anchored to the active runtime base path.
 *
 * Optionally prepends `options.origin` (or `runtimeGlobal.location.origin` if
 * `origin` is explicitly provided) to generate an absolute URL.
 */
export function resolveAppRedirectUrl(
  routePath: string,
  options: AppRedirectOptions = {},
): string {
  const trimmed = routePath.trim();
  if (isExternalUrl(trimmed)) {
    return trimmed;
  }

  const resolvedPath = resolveStaticAssetUrl(trimmed || '/', options);

  if (options.origin) {
    const cleanOrigin = options.origin.trim().replace(/\/+$/, '');
    return `${cleanOrigin}${resolvedPath}`;
  }

  return resolvedPath;
}
