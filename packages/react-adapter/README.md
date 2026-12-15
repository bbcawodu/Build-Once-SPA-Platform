<div align="center">

# `@build-once-spa/react`

**Part of the [Build-Once SPA Platform](../../README.md) — React 18+ Context, `useRuntimeBasePath()`, `<StaticImg>` & React Router `basename` helpers**

[![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg)](../../LICENSE)
[![Peer: React >= 18](https://img.shields.io/badge/React-%3E%3D18.0.0-61DAFB.svg?logo=react&logoColor=black)](https://react.dev/)
[![TypeScript Strict](https://img.shields.io/badge/TypeScript-Strict-3178C6.svg?logo=typescript&logoColor=white)](https://www.typescriptlang.org/)

[<kbd>&nbsp;Package Walkthrough (`DEMO.md`)&nbsp;</kbd>](./DEMO.md) [<kbd>&nbsp;Usage Guide&nbsp;</kbd>](#standalone-usage-guide) [<kbd>&nbsp;API Reference&nbsp;</kbd>](#api-reference) [<kbd>&nbsp;Runnable Starter&nbsp;</kbd>](../../examples/react-webpack) [<kbd>&nbsp;Platform Root&nbsp;</kbd>](../../README.md)

</div>

> [!IMPORTANT]
> For Webpack builds, always call `setWebpackPublicPath()` from [`@build-once-spa/runtime-base-path`](../runtime-base-path/README.md) synchronously before dynamically importing `./bootstrap`. For Vite builds, add [`@build-once-spa/vite`](../vite-adapter/README.md) in `vite.config.ts`.

<details>
<summary><b>Table of Contents</b></summary>

- [Real-World Problems This Package Solves](#real-world-problems-this-package-solves)
- [Installation](#installation)
- [Standalone Usage Guide](#standalone-usage-guide)
- [API Reference](#api-reference)

</details>

---

## Real-World Problems This Package Solves

1. **Broken React Router Deep Links on PR Previews:** Hardcoding `<BrowserRouter basename="/">` causes every link and hard refresh under `/previews/pr-142/` or `/releases/v2.4.0/` to lose the mount prefix and hit the wrong route.
2. **Broken `public/` Assets Inside JSX:** Writing `<img src="/images/logo.svg" />` bypasses Webpack/Vite chunk loaders and `404`s whenever the app is mounted under a subpath or packaged inside a `file://` Smart TV container.
3. **Duplicated Base-Path Plumbing Across Components:** Passing `basePath` or re-running `resolveBasePath()` in every component creates fragile prop drilling and inconsistent auth/OAuth redirect URLs.

---

## Installation

```bash
npm install @build-once-spa/react @build-once-spa/runtime-base-path
```

---

## Standalone Usage Guide

### Step 1 — Bootstrap Webpack (or Vite) First

- **Webpack 5:** Call `setWebpackPublicPath()` in `src/index.ts` before `import('./bootstrap')`:

```ts
// src/index.ts
import { setWebpackPublicPath } from '@build-once-spa/runtime-base-path';

setWebpackPublicPath();
void import('./bootstrap');
```

- **Vite:** Add `buildOnceSpaVitePlugin()` from [`@build-once-spa/vite`](../vite-adapter/README.md) in `vite.config.ts` (no async bootstrap split required).

### Step 2 — Wrap Your App in `RuntimeBasePathProvider` & Wire React Router

```tsx
// src/bootstrap.tsx
import React from 'react';
import { createRoot } from 'react-dom/client';
import { BrowserRouter, Route, Routes } from 'react-router-dom';
import {
  RuntimeBasePathProvider,
  getReactRouterBasename,
} from '@build-once-spa/react';
import { App } from './App';

const basename = getReactRouterBasename();

createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <RuntimeBasePathProvider>
      <BrowserRouter basename={basename}>
        <Routes>
          <Route path="/*" element={<App />} />
        </Routes>
      </BrowserRouter>
    </RuntimeBasePathProvider>
  </React.StrictMode>,
);
```

Using React Router Data API (`createBrowserRouter`):

```tsx
import { createBrowserRouter } from 'react-router-dom';
import { getReactRouterBasename } from '@build-once-spa/react';

export const router = createBrowserRouter(routes, {
  basename: getReactRouterBasename(),
});
```

### Step 3 — Resolve Static Assets & Redirects Inside Components

```tsx
import React from 'react';
import { StaticImg, useRuntimeBasePath } from '@build-once-spa/react';

export function Header() {
  const { basePath, isPackagedApp, assetUrl, redirectUrl } = useRuntimeBasePath();

  const handleSessionExpired = () => {
    // Anchors to '/previews/pr-142/login' on previews, '/login' on root, or '#/login' on file:// TV apps
    window.location.assign(redirectUrl('/login'));
  };

  return (
    <header>
      {/* Automatically rewrites '/images/logo.svg' -> '<basePath>/images/logo.svg' */}
      <StaticImg src="/images/logo.svg" alt="Portal Logo" width={120} />

      {/* External URLs pass through untouched */}
      <StaticImg src="https://cdn.example.com/avatar.png" alt="Avatar" />

      <a href={assetUrl('/docs/release-notes.pdf')}>Release Notes</a>
      <button type="button" onClick={handleSessionExpired}>
        Sign In ({basePath} · packaged={String(isPackagedApp)})
      </button>
    </header>
  );
}
```

### Step 4 — Custom Mount Patterns or Unit Testing Overrides

Pass `options` to `RuntimeBasePathProvider` and `getReactRouterBasename` for custom partner/tenant prefixes or deterministic tests:

```tsx
const customOptions = {
  mountPatterns: [/^\/previews\/[^/]+/, /^\/partners\/[^/]+/],
};

<RuntimeBasePathProvider options={{ override: '/previews/pr-142' }}>
  <Header />
</RuntimeBasePathProvider>
```

---

## API Reference

| Export | Signature | Description |
| :--- | :--- | :--- |
| `RuntimeBasePathProvider` | `({ options?, children }) => ReactElement` | Memoizes `getRuntimeBasePathSnapshot(options)` and supplies context to all descendants. |
| `useRuntimeBasePath()` | `() => RuntimeBasePathContextValue` | Returns `{ basePath, publicPath, routerBasename, isPackagedApp, assetUrl, redirectUrl }`. |
| `getReactRouterBasename` | `(options?) => string` | Returns `''` on root mount or `'/previews/pr-142'` on subpath mounts for React Router's `basename`. |
| `StaticImg` | `(props: React.ImgHTMLAttributes<HTMLImageElement>) => ReactElement` | Drop-in `<img>` wrapper passing `src` through `assetUrl()`. |

See the complete runnable starter in [`../../examples/react-webpack`](../../examples/react-webpack).

---

## License

MIT — see [../../LICENSE](../../LICENSE).
