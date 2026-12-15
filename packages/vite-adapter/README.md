<div align="center">

[<kbd>&nbsp;Package Walkthrough (`DEMO.md`)&nbsp;</kbd>](./DEMO.md) [<kbd>&nbsp;How It Works&nbsp;</kbd>](#how-it-works) [<kbd>&nbsp;Usage Guide&nbsp;</kbd>](#standalone-usage-guide) [<kbd>&nbsp;API Reference&nbsp;</kbd>](#api-reference) [<kbd>&nbsp;Platform Root&nbsp;</kbd>](../../README.md)

# `@build-once-spa/vite`

**Part of the [Build-Once SPA Platform](../../README.md) — Drop-in Vite plugin (`experimental.renderBuiltUrl` + synchronous `<head>` runtime bootstrap)**

[![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg)](../../LICENSE)
[![Peer: Vite >= 4](https://img.shields.io/badge/Vite-%3E%3D4.0.0-646CFF.svg?logo=vite&logoColor=white)](https://vite.dev/)
[![TypeScript Strict](https://img.shields.io/badge/TypeScript-Strict-3178C6.svg?logo=typescript&logoColor=white)](https://www.typescriptlang.org/)

</div>

> [!NOTE]
> Built on [`@build-once-spa/runtime-base-path`](../runtime-base-path/README.md). Works with React, Vue, Svelte, or zero-framework Web Component Vite apps.

<details>
<summary><b>Table of Contents</b></summary>

- [Real-World Problems This Package Solves](#real-world-problems-this-package-solves)
- [How It Works](#how-it-works)
- [Installation](#installation)
- [Standalone Usage Guide](#standalone-usage-guide)
- [API Reference](#api-reference)

</details>

---

## Real-World Problems This Package Solves

1. **Compile-Time `base` Lock-In in Vite:** Standard Vite builds freeze `base: '/'` or `base: '/subpath/'` into every HTML `<script>` tag and dynamic ES module chunk import. Reusing that single build under `/previews/pr-142/`, `/releases/v2.4.0/`, and `/` breaks module loading.
2. **Broken Relative Assets on Deep-Link Refreshes:** Setting `base: './'` alone fails when a user hard-refreshes `/previews/pr-142/items/99`, because the browser resolves `./assets/index.js` relative to `/previews/pr-142/items/` instead of `/previews/pr-142/`.
3. **Packaged Smart TV `<base href="/">` Failure:** Hardcoding `<base href="/">` fixes hosted deep links but breaks locally packaged `file://` Smart TV apps (Tizen `.wgt`, LG WebOS `.ipk`).

---

## How It Works

```mermaid
flowchart LR
    Build["Vite Build (base: './' + experimental.renderBuiltUrl)"] --> HTML["index.html head-prepend synchronous script"]
    HTML --> Hosted["Hosted HTTPS (/previews/pr-142/items/99): injects <base href='/previews/pr-142/'> + window.__BUILD_ONCE_RESOLVE_ASSET__"]
    HTML --> Packaged["Packaged TV (file://): skips <base href> and resolves assets via relative './'"]
    Hosted --> Chunks["Dynamic JS chunks & assets resolve against active mount prefix"]
    Packaged --> Chunks
```

1. **Build time (`config()`):** Sets `base: './'` and wires `experimental.renderBuiltUrl` so dynamic JS asset URLs call `window.__BUILD_ONCE_RESOLVE_ASSET__(filename)` at runtime, while CSS `url(...)` and HTML links stay relative.
2. **HTML boot time (`transformIndexHtml()`):** Prepends a tiny, ES5/ES2017-safe inline `<script>` to `<head>` (`head-prepend`) that resolves `window.__BUILD_ONCE_BASE_PATH__`, defines `window.__BUILD_ONCE_RESOLVE_ASSET__`, and inserts `<base href="<resolvedBasePath>/">` only on hosted HTTP/HTTPS origins (never on `file://` TV apps).

---

## Installation

```bash
npm install --save-dev @build-once-spa/vite
npm install @build-once-spa/runtime-base-path
```

---

## Standalone Usage Guide

### 1. Drop-In Vite Configuration (`vite.config.ts`)

```ts
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react'; // or @vitejs/plugin-vue, or omit for vanilla/Web Components
import { buildOnceSpaVitePlugin } from '@build-once-spa/vite';

export default defineConfig({
  plugins: [
    react(),
    buildOnceSpaVitePlugin(),
  ],
});
```

### 2. Custom Mount Patterns & Options

```ts
import { defineConfig } from 'vite';
import { buildOnceSpaVitePlugin } from '@build-once-spa/vite';

export default defineConfig({
  plugins: [
    buildOnceSpaVitePlugin({
      mountPatterns: [
        /^\/previews\/[^/]+/,
        /^\/releases\/[^/]+/,
        /^\/tenants\/[^/]+/,
      ],
      defaultBasePath: '/',
      metaTagName: 'app-base-path',
      injectBaseTag: true,
      resolverGlobalName: '__BUILD_ONCE_RESOLVE_ASSET__',
      packagedProtocols: ['file:', 'app:', 'widget:', 'capacitor:'],
    }),
  ],
});
```

### 3. Custom Build Pipelines (Without Vite Config)

If you assemble HTML manually in a custom bundler or release composer (without invoking Vite's plugin pipeline), generate the synchronous `<head>` bootstrap directly:

```ts
import fs from 'node:fs/promises';
import { createViteRuntimeBootstrapScript } from '@build-once-spa/vite';

const template = await fs.readFile('public/index.html', 'utf8');
const script = createViteRuntimeBootstrapScript({
  mountPatterns: [/^\/previews\/[^/]+/, /^\/releases\/[^/]+/],
});
const html = template.replace(
  '<!-- __BUILD_ONCE_BOOTSTRAP__ -->',
  `<script>${script}</script>`,
);
await fs.writeFile('dist/index.html', html, 'utf8');
```

### 4. Programmatic Resolver Installation in Unit Tests

Use `installViteAssetResolver()` when testing Vite-bundled modules in Node/JSDOM without executing inline `<head>` scripts:

```ts
import { installViteAssetResolver } from '@build-once-spa/vite';

const resolveAsset = installViteAssetResolver({
  pathname: '/previews/pr-42/items/99',
  protocol: 'https:',
});
resolveAsset('assets/chunk-abc.js');
// -> '/previews/pr-42/assets/chunk-abc.js'
```

---

## API Reference

| Export | Description |
| :--- | :--- |
| `buildOnceSpaVitePlugin(options?)` | Returns a Vite plugin (`enforce: 'pre'`) configuring `base: './'`, `experimental.renderBuiltUrl`, and `head-prepend` HTML bootstrap injection. |
| `createRenderBuiltUrl(options?)` | Creates only the `experimental.renderBuiltUrl` callback (`{ relative: true }` for CSS/HTML/SSR; runtime resolver expression for JS). |
| `createViteRuntimeBootstrapScript(options?)` | Returns the minified ES5/ES2017-safe inline `<head>` bootstrap script string. |
| `installViteAssetResolver(options?)` | Programmatically registers `__BUILD_ONCE_BASE_PATH__` and the asset resolver function on `runtimeGlobal`. |

### `BuildOnceVitePluginOptions`

| Option | Default | Description |
| :--- | :--- | :--- |
| `mountPatterns` | `[/^\/previews\/[^/]+/, /^\/releases\/[^/]+/]` | Subpath prefixes matched against `window.location.pathname`. |
| `defaultBasePath` | `'/'` | Fallback base path when no mount pattern matches. |
| `metaTagName` | `'app-base-path'` | `<meta name="...">` override checked before pathname patterns. |
| `resolverGlobalName` | `'__BUILD_ONCE_RESOLVE_ASSET__'` | Valid JS identifier assigned on `window` for runtime chunk URL resolution. |
| `injectBaseTag` | `true` | Injects `<base href="<basePath>/">` for hosted HTTP/HTTPS mounts; automatically disabled on packaged protocols. |
| `packagedProtocols` | `['file:', 'app:', 'widget:', 'capacitor:']` | Protocols treated as packaged Smart TV / mobile containers. |

---

## License

MIT — see [../../LICENSE](../../LICENSE).
