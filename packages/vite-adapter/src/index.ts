import {
  DEFAULT_MOUNT_PATTERNS,
  PACKAGED_APP_PROTOCOLS,
  getSafeRuntimeGlobal,
  isPackagedAppRuntime,
  normalizeBasePath,
  resolveBasePath,
  resolveStaticAssetUrl,
} from '@build-once-spa/runtime-base-path';
import type {
  BasePathPattern,
  GlobalRuntimeLike,
  ResolveBasePathOptions,
} from '@build-once-spa/runtime-base-path';

export interface ViteRenderBuiltUrlContext {
  hostId: string;
  hostType: 'js' | 'css' | 'html';
  type: 'public' | 'asset';
  ssr: boolean;
}

export type ViteRenderBuiltUrlResult =
  | string
  | { relative?: boolean; runtime?: string }
  | undefined;

export interface ViteHtmlTagDescriptor {
  tag: string;
  attrs?: Record<string, string | boolean | undefined>;
  children?: string;
  injectTo?: 'head' | 'body' | 'head-prepend' | 'body-prepend';
}

export interface VitePluginLike {
  name: string;
  enforce?: 'pre' | 'post';
  config: () => {
    base: string;
    experimental: {
      renderBuiltUrl: (
        filename: string,
        context: ViteRenderBuiltUrlContext,
      ) => ViteRenderBuiltUrlResult;
    };
  };
  transformIndexHtml: (html: string) => {
    html: string;
    tags: ViteHtmlTagDescriptor[];
  };
}

export interface BuildOnceVitePluginOptions {
  /**
   * Mount prefix patterns matched at runtime against `window.location.pathname`.
   * Defaults to `DEFAULT_MOUNT_PATTERNS` (`/previews/<id>`, `/releases/<id>`).
   */
  mountPatterns?: readonly BasePathPattern[];
  /** Fallback base path when no pattern matches. Defaults to `'/'`. */
  defaultBasePath?: string;
  /** `<meta name="...">` override tag name. Defaults to `'app-base-path'`. */
  metaTagName?: string;
  /** Global function name used by `experimental.renderBuiltUrl`. Defaults to `'__BUILD_ONCE_RESOLVE_ASSET__'`. */
  resolverGlobalName?: string;
  /**
   * When true (default), injects a synchronous `<base href="<resolvedBasePath>/">` tag
   * for hosted HTTP/HTTPS mounts so relative `./assets/...` script/style tags in `index.html`
   * resolve against the active subpath even on hard-refreshed nested deep links.
   */
  injectBaseTag?: boolean;
  /** Protocols treated as packaged Smart TV / mobile containers (default: `file:`, `app:`, `widget:`, `capacitor:`). */
  packagedProtocols?: readonly string[];
}

export interface InstallViteAssetResolverOptions extends ResolveBasePathOptions {
  /** Global function name assigned on the runtime global. Defaults to `'__BUILD_ONCE_RESOLVE_ASSET__'`. */
  resolverGlobalName?: string;
}

const DEFAULT_RESOLVER_GLOBAL = '__BUILD_ONCE_RESOLVE_ASSET__';

function assertSafeIdentifier(name: string): string {
  if (!/^[A-Za-z_$][A-Za-z0-9_$]*$/.test(name)) {
    throw new Error(
      `Invalid resolverGlobalName "${name}": must be a valid JavaScript identifier.`,
    );
  }
  return name;
}

function serializeMountPatterns(patterns: readonly BasePathPattern[]): string {
  const entries = patterns.map((pattern) => {
    if (typeof pattern === 'string') {
      const normalized = normalizeBasePath(pattern);
      return JSON.stringify({ kind: 'prefix', value: normalized });
    }
    return JSON.stringify({
      kind: 'regex',
      source: pattern.source,
      flags: pattern.flags.replace(/g/g, ''),
    });
  });
  return `[${entries.join(',')}]`;
}

/**
 * Creates a Vite `experimental.renderBuiltUrl` handler that pairs build-once
 * static assets with runtime base-path resolution:
 * - JS chunk & asset imports evaluate the runtime resolver dynamically (`{ runtime }`)
 * - CSS `url(...)` assets resolve relative to the stylesheet (`{ relative: true }`)
 * - HTML `<script>`/`<link>` tags use relative URLs paired with the head-prepended `<base>` tag
 */
export function createRenderBuiltUrl(
  options: BuildOnceVitePluginOptions = {},
): (
  filename: string,
  context: ViteRenderBuiltUrlContext,
) => ViteRenderBuiltUrlResult {
  const resolverName = assertSafeIdentifier(
    options.resolverGlobalName ?? DEFAULT_RESOLVER_GLOBAL,
  );

  return (filename: string, context: ViteRenderBuiltUrlContext) => {
    if (context.ssr) {
      return { relative: true };
    }
    if (context.hostType === 'css' || context.hostType === 'html') {
      return { relative: true };
    }
    return {
      runtime: `(typeof window!=="undefined"&&typeof window.${resolverName}==="function"?window.${resolverName}(${JSON.stringify(filename)}):${JSON.stringify(`./${filename.replace(/^\/+/, '')}`)})`,
    };
  };
}

/**
 * Generates a compact, ES5/ES2017-compatible synchronous inline `<head>` script
 * that resolves the active mount prefix before Vite's `<script type="module">` tags
 * execute, registers `window.__BUILD_ONCE_RESOLVE_ASSET__`, and (for hosted HTTP/HTTPS)
 * ensures `<base href="<resolvedBasePath>/">` is present for nested deep-link refreshes.
 */
export function createViteRuntimeBootstrapScript(
  options: BuildOnceVitePluginOptions = {},
): string {
  const resolverName = assertSafeIdentifier(
    options.resolverGlobalName ?? DEFAULT_RESOLVER_GLOBAL,
  );
  const mountPatternsJson = serializeMountPatterns(
    options.mountPatterns ?? DEFAULT_MOUNT_PATTERNS,
  );
  const defaultBasePath = normalizeBasePath(options.defaultBasePath ?? '/');
  const metaTagName = options.metaTagName ?? 'app-base-path';
  const injectBaseTag = options.injectBaseTag !== false;
  const packagedProtocols = options.packagedProtocols ?? PACKAGED_APP_PROTOCOLS;

  return `(function(){
  var g = typeof window !== 'undefined' ? window : (typeof self !== 'undefined' ? self : {});
  var loc = g.location || {};
  var doc = g.document;
  var packaged = ${JSON.stringify(packagedProtocols)};
  var proto = typeof loc.protocol === 'string' ? loc.protocol.toLowerCase() : '';
  var isPackaged = packaged.indexOf(proto) !== -1;

  function norm(raw) {
    if (!raw || typeof raw !== 'string') return '/';
    var t = raw.trim();
    if (!t || t === '/' || t.indexOf('//') === 0 || /^[a-zA-Z][a-zA-Z\\d+.-]*:/.test(t)) return '/';
    var q = t.search(/[?#]/);
    if (q !== -1) t = t.slice(0, q);
    if (t.charAt(0) !== '/') t = '/' + t;
    var parts = t.split('/');
    var out = [];
    for (var i = 0; i < parts.length; i++) {
      var seg = parts[i];
      if (!seg || seg === '.') continue;
      if (seg === '..') { out.pop(); continue; }
      out.push(seg);
    }
    return out.length ? '/' + out.join('/') : '/';
  }

  function cleanFile(f) {
    var s = String(f || '').trim();
    if (/^(?:[a-zA-Z][a-zA-Z\\d+.-]*:|\\/\\/|data:|blob:|mailto:|tel:)/.test(s)) return null;
    return s.replace(/^\\.\\//, '').replace(/^\\/+/, '');
  }

  var base = ${JSON.stringify(defaultBasePath)};
  if (isPackaged) {
    base = '/';
  } else if (typeof g.__BUILD_ONCE_BASE_PATH__ === 'string' && g.__BUILD_ONCE_BASE_PATH__.trim()) {
    base = norm(g.__BUILD_ONCE_BASE_PATH__);
  } else {
    var metaVal = '';
    if (doc && typeof doc.querySelector === 'function') {
      var meta = doc.querySelector('meta[name="' + ${JSON.stringify(metaTagName)} + '"]');
      if (meta && typeof meta.getAttribute === 'function') {
        metaVal = meta.getAttribute('content') || '';
      }
    }
    if (metaVal && metaVal.trim()) {
      base = norm(metaVal);
    } else {
      var pathname = typeof loc.pathname === 'string' ? loc.pathname : '/';
      var pats = ${mountPatternsJson};
      for (var i = 0; i < pats.length; i++) {
        var p = pats[i];
        if (p.kind === 'prefix') {
          if (p.value === '/' || pathname === p.value || pathname.indexOf(p.value + '/') === 0) {
            base = p.value;
            break;
          }
        } else {
          var m = pathname.match(new RegExp(p.source, p.flags));
          if (m && m[0]) {
            base = norm(m[0]);
            break;
          }
        }
      }
    }
  }

  g.__BUILD_ONCE_BASE_PATH__ = base;
  var prefix = isPackaged ? './' : (base === '/' ? '/' : base + '/');
  g[${JSON.stringify(resolverName)}] = function(file) {
    var cleaned = cleanFile(file);
    if (cleaned === null) return String(file || '');
    return prefix + cleaned;
  };

  if (${JSON.stringify(injectBaseTag)} && !isPackaged && doc && doc.head && typeof doc.createElement === 'function') {
    var existing = typeof doc.querySelector === 'function' ? doc.querySelector('base') : null;
    if (existing && typeof existing.setAttribute === 'function') {
      existing.setAttribute('href', prefix);
    } else if (typeof doc.head.insertBefore === 'function') {
      var el = doc.createElement('base');
      if (typeof el.setAttribute === 'function') el.setAttribute('href', prefix);
      doc.head.insertBefore(el, doc.head.firstChild || null);
    }
  }
})();`;
}

/**
 * Drop-in Vite plugin enabling build-once runtime base-path resolution for
 * React and Vue SPAs deployed to S3/CloudFront subpaths or packaged Smart TV apps.
 */
export function buildOnceSpaVitePlugin(
  options: BuildOnceVitePluginOptions = {},
): VitePluginLike {
  const renderBuiltUrl = createRenderBuiltUrl(options);
  const bootstrapScript = createViteRuntimeBootstrapScript(options);

  return {
    name: 'build-once-spa-runtime-base-path',
    enforce: 'pre',
    config() {
      return {
        base: './',
        experimental: {
          renderBuiltUrl,
        },
      };
    },
    transformIndexHtml(html: string) {
      return {
        html,
        tags: [
          {
            tag: 'script',
            children: bootstrapScript,
            injectTo: 'head-prepend',
          },
        ],
      };
    },
  };
}

/**
 * Programmatic runtime helper that installs the Vite asset resolver on the
 * current runtime global (useful in unit tests, custom entrypoints, or SSR hydration).
 */
export function installViteAssetResolver(
  options: InstallViteAssetResolverOptions = {},
): (filename: string) => string {
  const resolverName = assertSafeIdentifier(
    options.resolverGlobalName ?? DEFAULT_RESOLVER_GLOBAL,
  );
  const runtimeGlobal = (options.runtimeGlobal ??
    getSafeRuntimeGlobal()) as GlobalRuntimeLike & Record<string, unknown>;
  const basePath = resolveBasePath(options);
  const packaged = isPackagedAppRuntime({ runtimeGlobal });

  const resolver = (filename: string): string =>
    resolveStaticAssetUrl(filename, {
      ...options,
      runtimeGlobal,
      override: packaged ? undefined : basePath,
    });

  runtimeGlobal.__BUILD_ONCE_BASE_PATH__ = basePath;
  runtimeGlobal[resolverName] = resolver;
  return resolver;
}
