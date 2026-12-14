export type BasePathPattern = string | RegExp;

export interface MetaElementLike {
  getAttribute(name: string): string | null;
}

export interface DocumentLike {
  querySelector(selector: string): MetaElementLike | null;
}

export interface GlobalRuntimeLike {
  __BUILD_ONCE_BASE_PATH__?: string;
  __webpack_public_path__?: string;
  location?: {
    pathname?: string;
    origin?: string;
  };
  document?: DocumentLike;
}

export interface ResolveBasePathOptions {
  /** Explicit override; highest precedence (useful for SSR or tests). */
  override?: string;
  /** Pathname to inspect; defaults to `globalThis.location.pathname`. */
  pathname?: string;
  /**
   * Ordered list of mount prefixes or regex patterns that define valid subpath mounts.
   * Defaults to `DEFAULT_MOUNT_PATTERNS` (`/previews/<id>` and `/releases/<tag>`).
   */
  mountPatterns?: readonly BasePathPattern[];
  /** Fallback base path when no override or mount pattern matches. Defaults to `'/'`. */
  defaultBasePath?: string;
  /** HTML `<meta name="...">` tag name checked for runtime base-path injection. */
  metaTagName?: string;
  /** Optional global object override (defaults to `globalThis`). */
  runtimeGlobal?: GlobalRuntimeLike;
}

export interface WebpackPublicPathOptions extends ResolveBasePathOptions {
  /** Optional explicit base path (skips `resolveBasePath` when provided). */
  basePath?: string;
}

export interface StaticAssetOptions extends ResolveBasePathOptions {
  /** Optional pre-resolved base path to avoid re-resolving on each call. */
  basePath?: string;
}

export interface AppRedirectOptions extends StaticAssetOptions {
  /** Optional origin (e.g. `https://app.example.com`) to produce an absolute URL. */
  origin?: string;
}

export interface RuntimeBasePathSnapshot {
  /** Normalized base path without trailing slash (or `'/'` for root mount). */
  basePath: string;
  /** Trailing-slash public path required by Webpack (`'/'` or `'/previews/pr-142/'`). */
  publicPath: string;
  /** Router basename string (`''` for root mount or `'/previews/pr-142'` for subpath mount). */
  routerBasename: string;
}
