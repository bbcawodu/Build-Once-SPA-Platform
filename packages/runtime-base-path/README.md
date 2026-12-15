<div align="center">

# `@build-once-spa/runtime-base-path`

**Part of the [Build-Once SPA Platform](../../README.md) — Zero-dependency runtime base-path resolver, Webpack publicPath initializer & Smart TV `file://` fallback**

[![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg)](../../LICENSE)
[![Zero Dependencies](https://img.shields.io/badge/Dependencies-0-22c55e.svg)](#installation)
[![Targets: ES2022 + ES2017 Legacy](https://img.shields.io/badge/Targets-ES2022%20%2B%20ES2017%20Legacy-0ea5e9.svg)](#installation)
[![TypeScript Strict](https://img.shields.io/badge/TypeScript-Strict-3178C6.svg?logo=typescript&logoColor=white)](https://www.typescriptlang.org/)

[<kbd>&nbsp;Package Walkthrough (`DEMO.md`)&nbsp;</kbd>](./DEMO.md) [<kbd>&nbsp;Resolution Precedence&nbsp;</kbd>](#resolution-precedence) [<kbd>&nbsp;Usage Guide&nbsp;</kbd>](#standalone-usage-guide) [<kbd>&nbsp;API Reference&nbsp;</kbd>](#api-reference) [<kbd>&nbsp;Platform Root&nbsp;</kbd>](../../README.md)

</div>

> [!IMPORTANT]
> Framework-agnostic (works with plain JS/TS, Web Components, React, Vue, Svelte, or Lit). Ships both a modern **ES2022** entry (`.`) and a legacy **ES2017** entry (`./legacy`) for older Smart TV WebViews (Chromium 53–70).

<details>
<summary><b>Table of Contents</b></summary>

- [Real-World Problems This Package Solves](#real-world-problems-this-package-solves)
- [Resolution Precedence](#resolution-precedence)
- [Installation](#installation)
- [Standalone Usage Guide](#standalone-usage-guide)
- [API Reference](#api-reference)

</details>

---

## Real-World Problems This Package Solves

1. **Compile-Time `PUBLIC_URL` Lock-In:** Standard Webpack apps freeze `output.publicPath` at build time, forcing teams to recompile separately for `dev`, `stg`, `prd`, `/previews/pr-142/`, and `/releases/v2.4.0/`.
2. **Broken Lazy Chunks & Static Assets on Subpath Deep Links:** Hard-refreshing `/previews/pr-142/items/99` causes relative `./chunk.js` and root-relative `/images/logo.svg` URLs to `404`.
3. **Open-Redirect Vulnerabilities:** Unsanitized base-path overrides like `//evil.example` or `javascript:...` can hijack full-page redirects if accepted verbatim.
4. **Packaged Smart TV Container Crashes (`file://` / `app://`):** In Tizen `.wgt` and LG WebOS `.ipk` bundles, root-relative `/assets/...` resolves to the TV filesystem root instead of the app package, and Chromium 53–70 TVs lack `globalThis`.

---

## Resolution Precedence

```mermaid
flowchart LR
    A["1. options.override"] --> B["2. window.__BUILD_ONCE_BASE_PATH__"]
    B --> C["3. meta name='app-base-path'"]
    C --> D["4. mountPatterns match on location.pathname (/previews/*, /releases/*)"]
    D --> E["5. options.defaultBasePath ('/')"]
```

When running on a packaged protocol (`file:`, `app:`, `widget:`, `capacitor:`), `isPackagedAppRuntime()` automatically switches `toPublicPath()` and `resolveStaticAssetUrl()` to relative `./` paths and `resolveAppRedirectUrl()` to hash routes (`#/route`).

---

## Installation

```bash
npm install @build-once-spa/runtime-base-path
```

For legacy Smart TV WebViews (Tizen 4/5, WebOS 4/5, Chromium 53–70), import from the ES2017 subpath:

```ts
import { resolveBasePath, setWebpackPublicPath } from '@build-once-spa/runtime-base-path/legacy';
```

---

## Standalone Usage Guide

### 1. Webpack 5 Async Entry Bootstrap (Required Pattern)

ES static imports are hoisted before top-level code executes. Always set `__webpack_public_path__` in `src/index.ts` **before** dynamically importing `src/bootstrap.ts`:

```ts
// src/index.ts — entry point in webpack.config.js
import { setWebpackPublicPath } from '@build-once-spa/runtime-base-path';

// Resolves '/', '/previews/pr-142/', '/releases/v2.4.0/', or './' on file:// TV apps
setWebpackPublicPath();

// Static app imports live inside bootstrap.ts so every chunk inherits the runtime publicPath
void import('./bootstrap');
```

Pair with `output: { publicPath: 'auto' }` (or leave `publicPath` unset) in `webpack.config.js`.

### 2. Framework-Agnostic Router, Assets & Redirects

```ts
import {
  getRuntimeBasePathSnapshot,
  resolveAppRedirectUrl,
  resolveStaticAssetUrl,
  stripBasePath,
} from '@build-once-spa/runtime-base-path';

const snap = getRuntimeBasePathSnapshot();
// On https://app.example.com/previews/pr-142/items/99:
// snap = {
//   basePath: '/previews/pr-142',
//   publicPath: '/previews/pr-142/',
//   routerBasename: '/previews/pr-142',
//   isPackagedApp: false,
// }

// Strip active mount prefix to match canonical app routes
const appRoute = stripBasePath('/previews/pr-142/items/99', snap.basePath);
// -> '/items/99'

// Resolve unbundled public/ assets (leaves https://, data:, // untouched)
const logoSrc = resolveStaticAssetUrl('/images/logo.svg', { basePath: snap.basePath });
// -> '/previews/pr-142/images/logo.svg' (or './images/logo.svg' on file:// TV apps)

// Build safe full-page redirects (e.g. OAuth callback or session-expired redirect)
const loginUrl = resolveAppRedirectUrl('/login', {
  basePath: snap.basePath,
  origin: 'https://app.example.com',
});
// -> 'https://app.example.com/previews/pr-142/login' (or '#/login' on file:// TV apps)
```

### 3. Custom Subpath Mount Patterns (Multi-Tenant / Partner Portals)

By default, `DEFAULT_MOUNT_PATTERNS` matches `/previews/<id>` and `/releases/<tag>`. Pass `mountPatterns` to support institutional or partner prefixes:

```ts
import { resolveBasePath } from '@build-once-spa/runtime-base-path';

const basePath = resolveBasePath({
  mountPatterns: [
    /^\/previews\/[^/]+/,
    /^\/releases\/[^/]+/,
    /^\/partners\/[^/]+/,
    '/clinical-portal',
  ],
});
```

### 4. Server/Edge HTML Injection via `<meta>` Tag

If your edge proxy injects the mount prefix into HTML, add a meta tag (no code changes needed):

```html
<meta name="app-base-path" content="/partners/acme" />
```

### 5. Deterministic Testing in Node.js (Zero Browser DOM Required)

Every function accepts `runtimeGlobal`, `pathname`, `protocol`, or `override` for pure unit tests:

```ts
import assert from 'node:assert/strict';
import { getRuntimeBasePathSnapshot } from '@build-once-spa/runtime-base-path';

const tvSnap = getRuntimeBasePathSnapshot({
  protocol: 'file:',
  pathname: '/opt/usr/apps/my-tv-app/index.html',
});
assert.equal(tvSnap.isPackagedApp, true);
assert.equal(tvSnap.publicPath, './');
```

---

## API Reference

| Export | Description |
| :--- | :--- |
| `resolveBasePath(options?)` | Resolves and normalizes the active mount prefix using the 5-level precedence chain. |
| `getRuntimeBasePathSnapshot(options?)` | Returns `{ basePath, publicPath, routerBasename, isPackagedApp }`. |
| `setWebpackPublicPath(options?)` | Assigns `__webpack_public_path__` and `runtimeGlobal.__BUILD_ONCE_BASE_PATH__`; returns the assigned `publicPath`. |
| `resolveStaticAssetUrl(assetPath, options?)` | Prefixes local static assets idempotently; preserves external/data/protocol-relative URLs; falls back to `./` on packaged TV apps. |
| `resolveAppRedirectUrl(routePath, options?)` | Anchors internal redirect paths to the active base path (or `#/<route>` on packaged TV apps). |
| `stripBasePath(pathname, basePath)` | Strips a resolved mount prefix from `location.pathname` to obtain an app-internal route. |
| `normalizeBasePath(value)` | Sanitizes base paths; rejects scheme-qualified (`https://`, `javascript:`) and protocol-relative (`//evil`) values. |
| `toPublicPath(basePath, isPackaged?)` | Converts a normalized base path to a trailing-slash Webpack `publicPath` (or `./`). |
| `toRouterBasename(basePath)` | Converts `'/'` to `''` and `'/previews/pr-142'` to `'/previews/pr-142'`. |
| `isExternalUrl(url)` | Detects absolute scheme URLs, protocol-relative URLs, `data:`, `blob:`, `mailto:`, and `tel:`. |
| `isPackagedAppProtocol(protocol)` / `isPackagedAppRuntime(options?)` | Detects `file:`, `app:`, `widget:`, and `capacitor:` containers. |
| `getSafeRuntimeGlobal()` | Safely resolves `globalThis` -> `window` -> `self` -> `{}` without crashing on legacy TV engines. |

---

## License

MIT — see [../../LICENSE](../../LICENSE).
