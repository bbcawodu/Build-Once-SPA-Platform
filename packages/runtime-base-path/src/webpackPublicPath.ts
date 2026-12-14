import { resolveBasePath, toPublicPath } from './resolveBasePath.ts';
import type { GlobalRuntimeLike, WebpackPublicPathOptions } from './types.ts';

declare let __webpack_public_path__: string;

/**
 * Dynamically configures Webpack's runtime `__webpack_public_path__` before any
 * async chunks or dynamic `import()` modules execute.
 *
 * IMPORTANT: Call this as the very first statement in your Webpack entry file
 * (`src/index.ts`), then dynamically `import('./bootstrap')` so all application
 * code and lazy chunks inherit the resolved public path.
 */
export function setWebpackPublicPath(
  options: WebpackPublicPathOptions = {},
): string {
  const basePath =
    options.basePath !== undefined
      ? options.basePath
      : resolveBasePath(options);

  const publicPath = toPublicPath(basePath);
  const runtimeGlobal: GlobalRuntimeLike =
    options.runtimeGlobal ?? (globalThis as unknown as GlobalRuntimeLike);

  // Assign on the target runtime global for explicit observability and testing
  runtimeGlobal.__webpack_public_path__ = publicPath;

  // When executing inside a real Webpack bundle (no custom runtimeGlobal mock),
  // assign the Webpack magic free variable so __webpack_require__.p is updated.
  if (!options.runtimeGlobal) {
    try {
      __webpack_public_path__ = publicPath;
    } catch {
      // Outside a Webpack bundle (e.g. Node unit tests or Vite), the free
      // variable is undeclared and safely ignored.
    }
  }

  return publicPath;
}
