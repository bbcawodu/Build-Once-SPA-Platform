<script setup lang="ts">
import { useRuntimeBasePath } from '@build-once-spa/vue';

const { basePath, publicPath, routerBasename, assetUrl, redirectUrl } =
  useRuntimeBasePath();
</script>

<template>
  <main style="font-family: system-ui, sans-serif; padding: 2rem">
    <h1>Build-Once Vue 3 + Webpack 5 SPA</h1>
    <p>
      This exact compiled bundle runs unchanged at root (<code>/</code>) or any
      preview/release subpath (<code>/previews/pr-142</code>).
    </p>

    <pre>{{ JSON.stringify({ basePath, publicPath, routerBasename }, null, 2) }}</pre>

    <nav style="display: flex; gap: 1rem; margin-bottom: 1.5rem">
      <RouterLink to="/">Home</RouterLink>
      <RouterLink to="/items/99">Deep Link (Lazy Chunk)</RouterLink>
      <a :href="redirectUrl('/session-expired?reason=demo')">
        Full-Page Redirect Example
      </a>
    </nav>

    <img :src="assetUrl('/images/brand-mark.svg')" alt="Static brand mark" width="32" />

    <RouterView />
  </main>
</template>
