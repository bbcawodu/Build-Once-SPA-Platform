<div align="center">

# `@build-once-spa/vite`

**Zero-rebuild Vite plugin (`enforce: 'post'`) pairing `base: './'`, `experimental.renderBuiltUrl`, static preload rewriting, and a synchronous ES5/ES2017-safe `<head>` runtime bootstrap.**

[![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg)](../../LICENSE)
[![Peer: Vite >= 4](https://img.shields.io/badge/Vite-%3E%3D4.0.0-646CFF.svg?logo=vite&logoColor=white)](https://vite.dev/)
[![TypeScript Strict](https://img.shields.io/badge/TypeScript-Strict-3178C6.svg?logo=typescript&logoColor=white)](https://www.typescriptlang.org/)

**Jump to:** [**Quickstart →**](#quickstart) · [**Bootstrap Precedence →**](#bootstrap-resolution-precedence) · [**Full Data Contract →**](#configuration--data-contract) · [**API & Failure Modes →**](#api-reference--failure-modes) · [**Walkthrough (`DEMO.md`) →**](./DEMO.md) · [**Platform Root ↗**](../../README.md)

</div>

> [!NOTE]
> Built on [`@build-once-spa/runtime-base-path`](../runtime-base-path/README.md). Works with React, Vue, Svelte, or zero-framework Web Component Vite apps—with no async `bootstrap.ts` entry split required.

---

## Problem Solved

1. **Compile-Time `base` Lock-In in Vite:** Standard Vite builds freeze `base: '/'` or `base: '/subpath/'` into every HTML `<script>` tag and dynamic ES module chunk import. Reusing that single build under `/previews/pr-142/`, `/releases/v2.4.0/`, and `/` breaks module loading.
2. **Broken Relative Assets on Deep-Link Refreshes:** Setting `base: './'` alone fails when a user hard-refreshes `/previews/pr-142/items/99`, because the browser resolves `./assets/index.js` relative to `/previews/pr-142/items/` instead of `/previews/pr-142/`.
3. **Packaged Smart TV `<base href="/">` Failure:** Hardcoding `<base href="/">` fixes hosted deep links but breaks locally packaged `file://` Smart TV apps (Tizen `.wgt`, LG WebOS `.ipk`).

---

## Quickstart

```bash
npm install --save-dev @build-once-spa/vite
npm install @build-once-spa/runtime-base-path
```

```ts
// vite.config.ts
import { defineConfig } from 'vite';
import { buildOnceSpaVitePlugin } from '@build-once-spa/vite';

export default defineConfig({
  plugins: [
    buildOnceSpaVitePlugin({
      mountPatterns: [/^\/previews\/[^/]+/, /^\/releases\/[^/]+/, /^\/tenants\/[^/]+/],
    }),
  ],
});
```

---

## Bootstrap Resolution Precedence

The synchronous `<head>` script emitted by `createViteRuntimeBootstrapScript()` (injected via `transformIndexHtml` with `injectTo: 'head-prepend'`) resolves `window.__BUILD_ONCE_BASE_PATH__` and `window[resolverGlobalName]` in this exact order before any module script runs:

```mermaid
flowchart LR
    P["1. Packaged Protocol Check (file:/app:/widget:/capacitor:/chrome-extension: -> base='/', prefix='./', skip <base>)"] --> G["2. window.__BUILD_ONCE_BASE_PATH__"]
    G --> M["3. <meta name='app-base-path' content='...'>"]
    M --> Pat["4. First match in mountPatterns against location.pathname"]
    Pat --> Def["5. defaultBasePath ('/')"]
```

1. **Packaged protocol short-circuit** (`packagedProtocols`) — Sets `base = '/'`, `prefix = './'`, and skips `<base href>` injection.
2. **`window.__BUILD_ONCE_BASE_PATH__`** — Non-empty trimmed string override (sanitized via `norm()`).
3. **`<meta name="<metaTagName>" content="...">`** — Edge-injected or `stamp-static` HTML meta override.
4. **First matching entry in `mountPatterns`** — Prefix strings or serialized RegExp patterns matched against `location.pathname`.
5. **`defaultBasePath`** — Normalized fallback (defaults to `'/'`).

On hosted HTTP/HTTPS origins when `injectBaseTag !== false`, the script updates an existing `<base>` tag or prepends `<base href="<prefix>">` to `<head>`. `transformIndexHtml()` also rewrites `./*.js` module scripts and `./*.css` stylesheet links to load via `window.<resolverGlobalName>(relPath)`.

---

## Configuration & Data Contract

All TypeScript interfaces are exported from `@build-once-spa/vite` (`src/types.ts`).

### `BuildOnceVitePluginOptions`

Used by `buildOnceSpaVitePlugin(options?)`, `createRenderBuiltUrl(options?)`, and `createViteRuntimeBootstrapScript(options?)`:

| Option | Type | Default | Valid Values / Constraints | Description |
| :--- | :--- | :--- | :--- | :--- |
| `mountPatterns` | `readonly BasePathPattern[] \| undefined` | `DEFAULT_MOUNT_PATTERNS` (`[/^\/previews\/[^/]+/, /^\/releases\/[^/]+/]`) | Array of prefix strings or `RegExp` (replace semantics; regex `g` flag stripped on serialization) | Subpath mount patterns matched against `window.location.pathname`. |
| `defaultBasePath` | `string \| undefined` | `'/'` | Normalized POSIX path (unsafe schemes sanitize to `'/'`) | Fallback base path when no earlier precedence layer matches. |
| `metaTagName` | `string \| undefined` | `'app-base-path'` | HTML `<meta name="...">` value | Meta tag queried before `mountPatterns`. |
| `resolverGlobalName` | `string \| undefined` | `'__BUILD_ONCE_RESOLVE_ASSET__'` | Valid JS identifier matching `/^[A-Za-z_$][A-Za-z0-9_$]*$/` (throws `Error` if invalid) | Global function name registered on `window` and invoked by `experimental.renderBuiltUrl` and rewritten HTML preload tags. |
| `injectBaseTag` | `boolean \| undefined` | `true` | `boolean` (`injectBaseTag !== false`) | Injects or updates `<base href="<prefix>">` on hosted HTTP/HTTPS mounts; always skipped on `packagedProtocols`. |
| `packagedProtocols` | `readonly string[] \| undefined` | `PACKAGED_APP_PROTOCOLS` (`['file:', 'app:', 'widget:', 'capacitor:', 'chrome-extension:']`) | Lowercase protocol strings with trailing `:` (replace semantics) | Protocols treated as packaged Smart TV / mobile / extension containers. |

### `InstallViteAssetResolverOptions`

Extends `ResolveBasePathOptions` from [`@build-once-spa/runtime-base-path`](../runtime-base-path/README.md#resolvebasepathoptions):

| Option | Type | Default | Description |
| :--- | :--- | :--- | :--- |
| `resolverGlobalName` | `string \| undefined` | `'__BUILD_ONCE_RESOLVE_ASSET__'` | Valid JS identifier assigned on `runtimeGlobal` (`assertSafeIdentifier` enforced). |
| `...ResolveBasePathOptions` | `override`, `protocol`, `pathname`, `mountPatterns`, `defaultBasePath`, `metaTagName`, `runtimeGlobal` | See `@build-once-spa/runtime-base-path` | Controls base-path resolution and packaged-app detection when registering the resolver in Node/JSDOM tests. |

### Plugin Contract (`VitePluginLike`)

`buildOnceSpaVitePlugin()` returns a zero-dependency `VitePluginLike` object:

| Property / Hook | Exact Behavior |
| :--- | :--- |
| `name` | `'build-once-spa-runtime-base-path'` |
| `enforce` | `'post'` |
| `config()` | Sets `{ base: './', experimental: { renderBuiltUrl } }`. |
| `renderBuiltUrl(filename, context)` | Returns `{ relative: true }` when `context.ssr \|\| context.hostType === 'css' \|\| context.hostType === 'html'`; returns `{ runtime: '(typeof window!=="undefined"&&typeof window.<resolverName>==="function"?window.<resolverName>(...):"./...")' }` for JS chunks. |
| `transformIndexHtml(html)` | Rewrites `<script type="module" src="./*.js">` and `<link rel="stylesheet" href="./*.css">` to call `window.<resolverName>(relPath)` and injects the synchronous bootstrap script with `injectTo: 'head-prepend'`. |

---

## API Reference & Failure Modes

| Export | Signature | Failure / Validation Modes |
| :--- | :--- | :--- |
| `buildOnceSpaVitePlugin` | `(options?: BuildOnceVitePluginOptions) => VitePluginLike` | Throws `Error('Invalid resolverGlobalName ...')` immediately at config time if `resolverGlobalName` fails `/^[A-Za-z_$][A-Za-z0-9_$]*$/`. |
| `createRenderBuiltUrl` | `(options?: BuildOnceVitePluginOptions) => (filename, context) => ViteRenderBuiltUrlResult` | Throws on invalid `resolverGlobalName`. |
| `createViteRuntimeBootstrapScript` | `(options?: BuildOnceVitePluginOptions) => string` | Throws on invalid `resolverGlobalName`. Emits ES5/ES2017-compatible IIFE string safe for legacy Smart TVs. |
| `installViteAssetResolver` | `(options?: InstallViteAssetResolverOptions) => (filename: string) => string` | Throws on invalid `resolverGlobalName`. Assigns both `runtimeGlobal.__BUILD_ONCE_BASE_PATH__` and `runtimeGlobal[resolverGlobalName]`, then returns the resolver function. |

---

## Where to Go Next

- [Package Walkthrough (`DEMO.md`) →](./DEMO.md)
- [`@build-once-spa/runtime-base-path`](../runtime-base-path/README.md) — Core resolver & legacy ES2017 entrypoint
- [`@build-once-spa/deploy-cli`](../deploy-cli/README.md) — `stamp-static` for GitHub Pages / Cloudflare Pages / Netlify
- [← Platform Monorepo Hub](../../README.md)
