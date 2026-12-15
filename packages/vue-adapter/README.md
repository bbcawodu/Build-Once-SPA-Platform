# `@build-once-spa/vue`

> **Vue 3 plugin, `useRuntimeBasePath()` composable, `$assetUrl`/`$basePath` template helpers, and Vue Router `getVueRouterBase()` helper for build-once, subpath-safe SPAs.**

Peer dependency: `vue >= 3.3.0`. Depends on [`@build-once-spa/runtime-base-path`](../runtime-base-path/README.md).

---

## Real-World Problems This Package Solves

1. **Broken Vue Router History Mode on Subpath Previews:** Passing a hardcoded `createWebHistory('/')` causes navigation and hard refreshes under `/previews/pr-142/` or `/releases/v2.4.0/` to drop the mount prefix.
2. **Broken `public/` Assets in SFC Templates:** Static `<img src="/images/logo.svg" />` references bypass bundler chunk resolution and `404` on subpath mounts or packaged `file://` Smart TV apps.
3. **Inconsistent Base-Path Injection Across Composables & Templates:** Manually resolving `location.pathname` in multiple composables causes drift between router base, asset URLs, and full-page redirects.

---

## Installation

```bash
npm install @build-once-spa/vue @build-once-spa/runtime-base-path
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

- **Vite:** Add `buildOnceSpaVitePlugin()` from [`@build-once-spa/vite`](../vite-adapter/README.md) in `vite.config.ts`.

### Step 2 — Register the Vue 3 Plugin & Configure Vue Router

```ts
// src/bootstrap.ts
import { createApp } from 'vue';
import { createRouter, createWebHistory } from 'vue-router';
import {
  createRuntimeBasePathPlugin,
  getVueRouterBase,
} from '@build-once-spa/vue';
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

### Step 3 — Use `useRuntimeBasePath()` in `<script setup>` or `$assetUrl` in Templates

```vue
<script setup lang="ts">
import { useRuntimeBasePath } from '@build-once-spa/vue';

const { basePath, isPackagedApp, assetUrl, redirectUrl } = useRuntimeBasePath();

function goToLogin() {
  window.location.assign(redirectUrl('/login'));
}
</script>

<template>
  <header>
    <!-- Global template helper installed by createRuntimeBasePathPlugin() -->
    <img :src="$assetUrl('/images/logo.svg')" alt="Portal Logo" />

    <!-- Or use the composable directly -->
    <a :href="assetUrl('/docs/guide.pdf')">Guide</a>

    <button type="button" @click="goToLogin">
      Sign In ({{ $basePath }} · {{ basePath }} · packaged={{ isPackagedApp }})
    </button>
  </header>
</template>
```

### Step 4 — Custom Mount Patterns or Standalone Composable Fallback

`useRuntimeBasePath(fallbackOptions?)` works even outside `createRuntimeBasePathPlugin()` (e.g., in isolated Vitest/Vue Test Utils component tests):

```ts
import { useRuntimeBasePath } from '@build-once-spa/vue';

const runtime = useRuntimeBasePath({ override: '/previews/pr-142' });
runtime.assetUrl('/images/hero.webp');
// -> '/previews/pr-142/images/hero.webp'
```

---

## API Reference

| Export | Signature | Description |
| :--- | :--- | :--- |
| `createRuntimeBasePathPlugin` | `(options?: ResolveBasePathOptions) => Plugin` | Vue 3 plugin that provides `RUNTIME_BASE_PATH_KEY` and attaches `$basePath` and `$assetUrl` to `app.config.globalProperties`. |
| `useRuntimeBasePath` | `(fallbackOptions?: ResolveBasePathOptions) => VueRuntimeBasePath` | Composable returning `{ basePath, publicPath, routerBasename, isPackagedApp, assetUrl, redirectUrl }`. |
| `getVueRouterBase` | `(options?: ResolveBasePathOptions) => string` | Returns `''` on root mount or `'/previews/pr-142'` on subpath mounts for `createWebHistory(...)`. |
| `RUNTIME_BASE_PATH_KEY` | `InjectionKey<VueRuntimeBasePath>` | Typed Vue injection key for manual `provide`/`inject` in custom test harnesses. |

See the complete runnable starter in [`../../examples/vue-webpack`](../../examples/vue-webpack).

---

## License

MIT — see [../../LICENSE](../../LICENSE).
