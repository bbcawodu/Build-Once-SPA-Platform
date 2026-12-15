<div align="center">

[<kbd>&nbsp;Package README&nbsp;</kbd>](./README.md) [<kbd>&nbsp;Happy Paths&nbsp;</kbd>](#happy-paths) [<kbd>&nbsp;Sad Paths & Guardrails&nbsp;</kbd>](#sad-paths--guardrails) [<kbd>&nbsp;Interactive Runbook&nbsp;</kbd>](#interactive-local-runbook) [<kbd>&nbsp;Full Platform Demo&nbsp;</kbd>](../../DEMO.md)

# `@build-once-spa/vite` — Visual Walkthrough & Demo

**Vite `experimental.renderBuiltUrl` runtime chunk resolution, synchronous `<head>` bootstrap & Smart TV `file://` parity**

[![Package README](https://img.shields.io/badge/Docs-Package%20README-0ea5e9.svg)](./README.md)
[![Platform Demo](https://img.shields.io/badge/Platform-Full%20DEMO.md-6366f1.svg)](../../DEMO.md)
[![Vite >= 4](https://img.shields.io/badge/Vite-%3E%3D4.0.0-646CFF.svg?logo=vite&logoColor=white)](https://vite.dev/)

</div>

> [!IMPORTANT]
> Unlike Webpack's `__webpack_public_path__`, Vite relies on `experimental.renderBuiltUrl` plus a synchronous `<head>` bootstrap script injected via `head-prepend` so dynamic chunks and `<base href>` resolve before the first ES module executes.

<details>
<summary><b>Table of Contents</b></summary>

- [Walkthrough Coverage](#walkthrough-coverage)
- [Happy Paths](#happy-paths)
- [Sad Paths & Guardrails](#sad-paths--guardrails)
- [Interactive Local Runbook](#interactive-local-runbook)

</details>

---

## Walkthrough Coverage

| Scenario | API Exercised | Verified Behavior |
| :--- | :--- | :--- |
| **Vite Build Config Injection** | `buildOnceSpaVitePlugin().config()` | Sets `base: './'` and attaches `experimental.renderBuiltUrl` |
| **Context-Aware Asset URL Output** | `createRenderBuiltUrl()` | JS modules get runtime `window.__BUILD_ONCE_RESOLVE_ASSET__(...)`; CSS/HTML/SSR stay `{ relative: true }` |
| **Hosted HTTPS `<head>` Bootstrap** | `transformIndexHtml()` | Injects `<base href="/previews/pr-142/">` and sets `window.__BUILD_ONCE_BASE_PATH__` |
| **Packaged Smart TV (`file://`)** | `createViteRuntimeBootstrapScript()` | Skips `<base href="/">` and resolves assets via relative `./` |
| **Sad Path: Unsafe Global Identifier** | `assertSafeIdentifier()` | Rejects invalid/injected `resolverGlobalName` (e.g. `foo;alert(1)`) at config time |

---

## Happy Paths

### 1. Generated `renderBuiltUrl` Expressions by Host Type

| Vite `context` | Returned Result | Why |
| :--- | :--- | :--- |
| `{ hostType: 'js', type: 'asset', ssr: false }` | `{ runtime: '(typeof window!=="undefined"&&...window.__BUILD_ONCE_RESOLVE_ASSET__("assets/app.js"):"./assets/app.js")' }` | Dynamic ES imports resolve against active mount prefix at runtime |
| `{ hostType: 'css', type: 'asset', ssr: false }` | `{ relative: true }` | CSS `url(...)` stays relative to the stylesheet's own directory |
| `{ hostType: 'html', type: 'asset', ssr: false }` | `{ relative: true }` | Works seamlessly with the injected `<base href>` on hosted mounts and `./` on `file://` |
| `{ hostType: 'js', type: 'asset', ssr: true }` | `{ relative: true }` | Never emits `window.*` references into SSR server bundles |

### 2. Runtime Resolution Across Hosted Preview vs. Packaged TV

```json
{
  "hostedPreview": {
    "pathname": "/previews/pr-142/items/99",
    "protocol": "https:",
    "basePath": "/previews/pr-142",
    "resolvedChunk": "/previews/pr-142/assets/player-chunk.js"
  },
  "packagedSmartTv": {
    "pathname": "/opt/apps/media-app/index.html",
    "protocol": "file:",
    "basePath": "/",
    "resolvedChunk": "./assets/player-chunk.js"
  }
}
```

---

## Sad Paths & Guardrails

### 1. Code-Injection Rejection on `resolverGlobalName`

> [!WARNING]
> Because `resolverGlobalName` is embedded inside generated JS and inline `<head>` bootstrap code, invalid identifiers are rejected immediately before build output is emitted.

```text
Error: Invalid resolverGlobalName "foo;alert(1)" — must be a valid JavaScript identifier.
```

---

## Interactive Local Runbook

<details>
<summary><b>Run `@build-once-spa/vite` unit tests locally</b></summary>

```bash
npm run build --workspace=@build-once-spa/vite
npm test --workspace=@build-once-spa/vite
```

</details>
