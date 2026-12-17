<div align="center">

# `@build-once-spa/react`

**React 18+ Context provider, `useRuntimeBasePath()` hook, `<StaticImg>` asset component, and React Router `basename` helper backed by `@build-once-spa/runtime-base-path`.**

[![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg)](../../LICENSE)
[![Peer: React >= 18](https://img.shields.io/badge/React-%3E%3D18.0.0-61DAFB.svg?logo=react&logoColor=black)](https://react.dev/)
[![TypeScript Strict](https://img.shields.io/badge/TypeScript-Strict-3178C6.svg?logo=typescript&logoColor=white)](https://www.typescriptlang.org/)

**Jump to:** [**Quickstart →**](#quickstart) · [**Props & Context Data Contract →**](#configuration--data-contract) · [**API & Fallback Behavior →**](#api-reference--failure-modes) · [**Walkthrough (`DEMO.md`) →**](./DEMO.md) · [**Runnable Starter ↗**](../../examples/react-webpack)

</div>

> [!IMPORTANT]
> For Webpack builds, call `setWebpackPublicPath()` from [`@build-once-spa/runtime-base-path`](../runtime-base-path/README.md) synchronously before dynamically importing `./bootstrap`. For Vite builds, add [`@build-once-spa/vite`](../vite-adapter/README.md) in `vite.config.ts`.

---

## Problem Solved

1. **Broken React Router Deep Links on Subpath Previews:** Hardcoding `<BrowserRouter basename="/">` causes every link and hard refresh under `/previews/pr-142/` or `/releases/v2.4.0/` to lose the mount prefix and hit the wrong route.
2. **Broken `public/` Assets Inside JSX:** Writing `<img src="/images/logo.svg" />` bypasses Webpack/Vite chunk loaders and `404`s whenever the app is mounted under a subpath or packaged inside a `file://` Smart TV container.
3. **Duplicated Base-Path Plumbing Across Components:** Re-running `resolveBasePath()` in leaf components creates inconsistent asset and OAuth redirect URLs and makes unit testing harder.

---

## Quickstart

```bash
npm install @build-once-spa/react @build-once-spa/runtime-base-path
```

```tsx
// src/bootstrap.tsx
import React from 'react';
import { createRoot } from 'react-dom/client';
import { BrowserRouter, Route, Routes } from 'react-router-dom';
import {
  RuntimeBasePathProvider,
  StaticImg,
  getReactRouterBasename,
  useRuntimeBasePath,
} from '@build-once-spa/react';

function Header() {
  const { basePath, isPackagedApp, assetUrl, redirectUrl } = useRuntimeBasePath();

  return (
    <header>
      <StaticImg src="/images/logo.svg" alt="Portal Logo" width={120} />
      <a href={assetUrl('/docs/release-notes.pdf')}>Release Notes</a>
      <button type="button" onClick={() => window.location.assign(redirectUrl('/login'))}>
        Sign In ({basePath} · packaged={String(isPackagedApp)})
      </button>
    </header>
  );
}

createRoot(document.getElementById('root')!).render(
  <RuntimeBasePathProvider>
    <BrowserRouter basename={getReactRouterBasename()}>
      <Routes>
        <Route path="/*" element={<Header />} />
      </Routes>
    </BrowserRouter>
  </RuntimeBasePathProvider>,
);
```

---

## Configuration & Data Contract

All types are exported directly from `@build-once-spa/react` (`src/RuntimeBasePathProvider.tsx`, `src/StaticAsset.tsx`). Base-path resolution follows the exact 6-layer precedence chain documented in [`@build-once-spa/runtime-base-path`](../runtime-base-path/README.md#resolution-precedence).

### `RuntimeBasePathProviderProps`

| Prop | Type | Required | Default | Description |
| :--- | :--- | :--- | :--- | :--- |
| `options` | `ResolveBasePathOptions \| undefined` | No | `undefined` (uses runtime defaults: `DEFAULT_MOUNT_PATTERNS`, `metaTagName: 'app-base-path'`, `defaultBasePath: '/'`) | Forwarded to `getRuntimeBasePathSnapshot(options)`, `resolveStaticAssetUrl`, and `resolveAppRedirectUrl`. Memoized on `[options]` reference identity—define outside render or memoize to avoid recomputing context. |
| `children` | `React.ReactNode` | Yes | — | Descendant React tree receiving `RuntimeBasePathContextValue`. |

### `RuntimeBasePathContextValue` (Returned by `useRuntimeBasePath()`)

Extends `RuntimeBasePathSnapshot` from `@build-once-spa/runtime-base-path`:

| Field | Type | Default (Without Provider) | Description |
| :--- | :--- | :--- | :--- |
| `basePath` | `string` | Startup `getRuntimeBasePathSnapshot().basePath` | Normalized mount prefix (`'/'` or `'/previews/pr-142'`). |
| `publicPath` | `string` | Startup snapshot `publicPath` | Trailing-slash public path (`'/'`, `'/previews/pr-142/'`, or `'./'` on packaged TV apps). |
| `routerBasename` | `string` | Startup snapshot `routerBasename` | Router basename (`''` for root or packaged apps, `'/previews/pr-142'` for HTTP subpath mounts). |
| `isPackagedApp` | `boolean` | Startup snapshot `isPackagedApp` | `true` when running on `file:`, `app:`, `widget:`, `capacitor:`, or `chrome-extension:`. |
| `assetUrl` | `(assetPath: string) => string` | Resolves against startup `basePath` | Prefixes local `public/` asset paths idempotently; leaves external URLs (`https://`, `data:`, `//`) untouched. |
| `redirectUrl` | `(routePath: string, origin?: string) => string` | Resolves against startup `basePath` | Anchors full-page redirect routes to `basePath` (or `#/<route>` on packaged TV apps unless `origin` is supplied). |

### `StaticImgProps`

| Prop | Type | Default | Description |
| :--- | :--- | :--- | :--- |
| `src` | `string \| Blob \| undefined` *(standard `React.ImgHTMLAttributes<HTMLImageElement>['src']`)* | `undefined` | When `typeof src === 'string'`, passed through `useRuntimeBasePath().assetUrl(src)`. Non-string values (e.g. `undefined`) pass through unchanged. |
| `...rest` | `React.ImgHTMLAttributes<HTMLImageElement>` | — | All remaining native `<img>` attributes (`alt`, `width`, `height`, `loading`, `decoding`, `className`, etc.) are forwarded directly to `<img>`. |

---

## API Reference & Failure Modes

| Export | Signature | Behavior & Failure / Edge-Case Notes |
| :--- | :--- | :--- |
| `RuntimeBasePathProvider` | `(props: RuntimeBasePathProviderProps) => ReactElement` | Memoizes snapshot + URL helpers; does not mutate `window` globals. |
| `useRuntimeBasePath` | `() => RuntimeBasePathContextValue` | Never throws if called outside `<RuntimeBasePathProvider>`—falls back cleanly to a module-level `getRuntimeBasePathSnapshot()` default context. |
| `getReactRouterBasename` | `(options?: ResolveBasePathOptions) => string` | Returns `toRouterBasename(resolveBasePath(options))` (`''` on root, `'/previews/pr-142'` on subpath). Pass the same `options` as `<RuntimeBasePathProvider>` if using custom `mountPatterns`. |
| `StaticImg` | `(props: StaticImgProps) => ReactElement` | Pure `<img>` wrapper with zero runtime dependencies beyond React (`>= 18.0.0`). |

### Peer Dependencies

| Package | Version Range |
| :--- | :--- |
| `react` | `>= 18.0.0` |
| `@build-once-spa/runtime-base-path` | Runtime dependency (`^0.1.0`) |

---

## Where to Go Next

- [Package Walkthrough (`DEMO.md`) →](./DEMO.md)
- [Runnable React + Webpack 5 Starter →](../../examples/react-webpack)
- [`@build-once-spa/runtime-base-path`](../runtime-base-path/README.md) — Core `ResolveBasePathOptions` contract
- [← Platform Monorepo Hub](../../README.md)
