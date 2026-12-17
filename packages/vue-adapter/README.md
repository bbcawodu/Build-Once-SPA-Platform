<div align="center">

# `@build-once-spa/vue`

**Vue 3 plugin, `useRuntimeBasePath()` composable, `$assetUrl` / `$basePath` template globals, and Vue Router `createWebHistory()` base helper backed by `@build-once-spa/runtime-base-path`.**

[![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg)](../../LICENSE)
[![Peer: Vue >= 3.3](https://img.shields.io/badge/Vue-%3E%3D3.3.0-4FC08D.svg?logo=vue.js&logoColor=white)](https://vuejs.org/)
[![TypeScript Strict](https://img.shields.io/badge/TypeScript-Strict-3178C6.svg?logo=typescript&logoColor=white)](https://www.typescriptlang.org/)

**Jump to:** [**Quickstart →**](#quickstart) · [**Plugin & Composable Data Contract →**](#configuration--data-contract) · [**API & Fallback Behavior →**](#api-reference--failure-modes) · [**Walkthrough (`DEMO.md`) →**](./DEMO.md) · [**Runnable Starter ↗**](../../examples/vue-webpack)

</div>

> [!TIP]
> `useRuntimeBasePath(fallbackOptions?)` falls back cleanly to a live snapshot even when called outside `createRuntimeBasePathPlugin()`, making isolated component tests effortless.

---

## Problem Solved

1. **Broken Vue Router History Mode on Subpath Previews:** Passing hardcoded `createWebHistory('/')` causes navigation and hard refreshes under `/previews/pr-142/` or `/releases/v2.4.0/` to lose the mount prefix.
2. **Broken `public/` Assets in SFC Templates:** Static `<img src="/images/logo.svg" />` bypasses bundler chunk resolution and `404`s on subpath mounts or packaged `file://` Smart TV apps.
3. **Inconsistent Base-Path Injection Across Composables & Templates:** Manually parsing `location.pathname` across composables causes drift between router base, asset URLs, and full-page redirects.

---

## Quickstart

```bash
npm install @build-once-spa/vue @build-once-spa/runtime-base-path
```

```ts
// src/bootstrap.ts (after setWebpackPublicPath() on Webpack, or with @build-once-spa/vite on Vite)
import { createApp } from 'vue';
import { createRouter, createWebHistory } from 'vue-router';
import { createRuntimeBasePathPlugin, getVueRouterBase } from '@build-once-spa/vue';
import App from './App.vue';
import { routes } from './routes';

const router = createRouter({
  history: createWebHistory(getVueRouterBase()),
  routes,
});

const app = createApp(App);
app.use(createRuntimeBasePathPlugin());
app.use(router);
app.mount('#app');
```

```vue
<script setup lang="ts">
import { useRuntimeBasePath } from '@build-once-spa/vue';

const { basePath, isPackagedApp, assetUrl, redirectUrl } = useRuntimeBasePath();
</script>

<template>
  <header>
    <img :src="$assetUrl('/images/logo.svg')" alt="Portal Logo" />
    <a :href="assetUrl('/docs/guide.pdf')">Guide</a>
    <button type="button" @click="window.location.assign(redirectUrl('/login'))">
      Sign In ({{ $basePath }} · {{ basePath }} · packaged={{ isPackagedApp }})
    </button>
  </header>
</template>
```

---

## Configuration & Data Contract

All exports live in `src/plugin.ts` and delegate option resolution to [`@build-once-spa/runtime-base-path`](../runtime-base-path/README.md#configuration--data-contract).

### Plugin & Composable Options (`ResolveBasePathOptions`)

`createRuntimeBasePathPlugin(options?)`, `useRuntimeBasePath(fallbackOptions?)`, and `getVueRouterBase(options?)` accept `ResolveBasePathOptions`:

| Field | Type | Default | Description |
| :--- | :--- | :--- | :--- |
| `override` | `string \| undefined` | `undefined` | Explicit base-path override (highest precedence). |
| `protocol` | `string \| undefined` | `location.protocol` | Protocol checked against `PACKAGED_APP_PROTOCOLS`. |
| `pathname` | `string \| undefined` | `location.pathname` | Pathname matched against `mountPatterns`. |
| `mountPatterns` | `readonly BasePathPattern[] \| undefined` | `DEFAULT_MOUNT_PATTERNS` (`/previews/*`, `/releases/*`) | Ordered subpath prefixes or regexes. |
| `defaultBasePath` | `string \| undefined` | `'/'` | Fallback base path when no pattern matches. |
| `metaTagName` | `string \| undefined` | `'app-base-path'` | `<meta name="...">` override tag name. |
| `runtimeGlobal` | `GlobalRuntimeLike \| undefined` | `getSafeRuntimeGlobal()` | Optional injected global object for SSR or tests. |

### `VueRuntimeBasePath` Contract (Injected via `RUNTIME_BASE_PATH_KEY` & Returned by `useRuntimeBasePath()`)

Extends `RuntimeBasePathSnapshot`:

| Field | Type | Description |
| :--- | :--- | :--- |
| `basePath` | `string` | Normalized mount prefix (`'/'` or `'/previews/pr-142'`). |
| `publicPath` | `string` | Trailing-slash public path (`'/'`, `'/previews/pr-142/'`, or `'./'` on packaged TV apps). |
| `routerBasename` | `string` | Router basename (`''` for root/packaged apps, `'/previews/pr-142'` for HTTP subpath mounts). |
| `isPackagedApp` | `boolean` | `true` on `file:`, `app:`, `widget:`, `capacitor:`, or `chrome-extension:`. |
| `assetUrl` | `(assetPath: string) => string` | Resolves local static assets idempotently against `basePath`; leaves external URLs untouched. |
| `redirectUrl` | `(routePath: string, origin?: string) => string` | Anchors redirect URLs to `basePath` (or `#/<route>` on packaged TV apps unless `origin` is supplied). |

### Global Template Properties Installed by `createRuntimeBasePathPlugin()`

| Global Property | Type | Value |
| :--- | :--- | :--- |
| `app.config.globalProperties.$basePath` | `string` | `api.basePath` |
| `app.config.globalProperties.$assetUrl` | `(assetPath: string) => string` | `api.assetUrl` |

---

## API Reference & Failure Modes

| Export | Signature | Behavior & Fallback / Edge-Case Notes |
| :--- | :--- | :--- |
| `createRuntimeBasePathPlugin` | `(options?: ResolveBasePathOptions) => Plugin` | Computes snapshot once inside `install(app)`, provides `RUNTIME_BASE_PATH_KEY`, and attaches `$basePath` and `$assetUrl` to `app.config.globalProperties`. |
| `useRuntimeBasePath` | `(fallbackOptions?: ResolveBasePathOptions) => VueRuntimeBasePath` | Calls `inject(RUNTIME_BASE_PATH_KEY, null)`. When not provided (e.g., isolated unit tests), builds and returns a live `VueRuntimeBasePath` from `fallbackOptions` without throwing. |
| `getVueRouterBase` | `(options?: ResolveBasePathOptions) => string` | Returns `toRouterBasename(resolveBasePath(options))` for `createWebHistory(...)`. Pass matching `options` if using custom `mountPatterns`. |
| `RUNTIME_BASE_PATH_KEY` | `InjectionKey<VueRuntimeBasePath>` | Typed `Symbol('@build-once-spa/vue:runtime-base-path')` for manual `app.provide(...)` in custom test harnesses. |

### Peer Dependencies

| Package | Version Range |
| :--- | :--- |
| `vue` | `>= 3.3.0` |
| `@build-once-spa/runtime-base-path` | Runtime dependency (`^0.1.0`) |

---

## Where to Go Next

- [Package Walkthrough (`DEMO.md`) →](./DEMO.md)
- [Runnable Vue 3 + Webpack 5 Starter →](../../examples/vue-webpack)
- [`@build-once-spa/runtime-base-path`](../runtime-base-path/README.md) — Core `ResolveBasePathOptions` contract
- [← Platform Monorepo Hub](../../README.md)
