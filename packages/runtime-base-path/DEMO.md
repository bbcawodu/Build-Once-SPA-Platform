<div align="center">

[<kbd>&nbsp;Package README&nbsp;</kbd>](./README.md) [<kbd>&nbsp;Happy Paths&nbsp;</kbd>](#happy-paths) [<kbd>&nbsp;Sad Paths & Guardrails&nbsp;</kbd>](#sad-paths--guardrails) [<kbd>&nbsp;Interactive Runbook&nbsp;</kbd>](#interactive-local-runbook) [<kbd>&nbsp;Full Platform Demo&nbsp;</kbd>](../../DEMO.md)

# `@build-once-spa/runtime-base-path` — Visual Walkthrough & Demo

**Happy paths, sad-path security guardrails, packaged Smart TV (`file://`) fallback & ES2017 legacy target verification**

[![Package README](https://img.shields.io/badge/Docs-Package%20README-0ea5e9.svg)](./README.md)
[![Platform Demo](https://img.shields.io/badge/Platform-Full%20DEMO.md-6366f1.svg)](../../DEMO.md)
[![Zero Dependencies](https://img.shields.io/badge/Dependencies-0-22c55e.svg)](./README.md#installation)

</div>

> [!NOTE]
> Every screenshot and JSON capture below comes from the exact same compiled artifact (`v2.4.0-stable`, `commitSha: 1111aaaa2222bbbb`) served across `/` and `/previews/pr-142/items/99` without recompiling.

<details>
<summary><b>Table of Contents</b></summary>

- [Walkthrough Coverage](#walkthrough-coverage)
- [Happy Paths](#happy-paths)
- [Sad Paths & Guardrails](#sad-paths--guardrails)
- [Interactive Local Runbook](#interactive-local-runbook)

</details>

---

## Walkthrough Coverage

| Scenario | API Exercised | Expected Result |
| :--- | :--- | :--- |
| **Root `/` Mount** | `resolveBasePath()`, `setWebpackPublicPath()` | `basePath: "/"`, `publicPath: "/"`, `routerBasename: ""` |
| **Hard-Refreshed Subpath Deep Link** | `resolveBasePath()`, `stripBasePath()`, `resolveStaticAssetUrl()` | `basePath: "/previews/pr-142"`, `publicPath: "/previews/pr-142/"`, async chunks resolve cleanly |
| **Packaged Smart TV (`file://`)** | `isPackagedAppRuntime()`, `resolveStaticAssetUrl()`, `resolveAppRedirectUrl()` | `publicPath: "./"`, assets -> `./images/logo.svg`, redirects -> `#/watch/123` |
| **Legacy Chromium 53–70 TV WebViews** | `@build-once-spa/runtime-base-path/legacy`, `getSafeRuntimeGlobal()` | Compiles ES2017 (`dist-legacy/`) without assuming `globalThis` |
| **Open-Redirect & Traversal Guardrail** | `normalizeBasePath()` | `//evil.example`, `///evil.example`, `javascript:...` neutralize to `'/'` |

---

## Happy Paths

### 1. Root Production Mount (`/`) vs. Hard-Refreshed PR Preview (`/previews/pr-142/items/99`)

![Root production mount rendering at / with resolvedBasePath "/" and async chunk loaded](../../docs/demo/assets/01-root-mount.png)

![Hard-refreshed PR preview deep link rendering at /previews/pr-142/items/99 with resolvedBasePath "/previews/pr-142" and webpackPublicPath "/previews/pr-142/"](../../docs/demo/assets/02-pr-preview-deep-link.png)

| Field | Root `/` | Subpath `/previews/pr-142/items/99` | Proof |
| :--- | :--- | :--- | :--- |
| `resolvedBasePath` | `"/"` | `"/previews/pr-142"` | Derived at boot — zero compile-time `PUBLIC_URL` |
| `webpackPublicPath` | `"/"` | `"/previews/pr-142/"` | Assigned before `import('./bootstrap')` so chunks never `404` |
| `version.commitSha` | `"1111aaaa2222bbbb"` | `"1111aaaa2222bbbb"` | Identical bytes promoted unchanged |

### 2. Packaged Smart TV (`file://`) Automatic Fallback

```json
{
  "input": { "protocol": "file:", "pathname": "/opt/usr/home/owner/apps_rw/tv-app/index.html" },
  "snapshot": {
    "basePath": "/",
    "publicPath": "./",
    "routerBasename": "",
    "isPackagedApp": true
  },
  "assetUrl": "./images/logo.svg?v=3",
  "redirectUrl": "#/watch/123?t=45"
}
```

---

## Sad Paths & Guardrails

### 1. Open-Redirect & Dot-Traversal Sanitization (`normalizeBasePath`)

> [!WARNING]
> Accepting raw `window.__BUILD_ONCE_BASE_PATH__` or `<meta name="app-base-path">` strings without validation can enable protocol-relative open redirects (`//evil.example/login`).

```json
{
  "normalizeBasePath('//evil.example')": "/",
  "normalizeBasePath('///evil.example')": "/",
  "normalizeBasePath('https://evil.example/app')": "/",
  "normalizeBasePath('/previews/../admin')": "/admin",
  "normalizeBasePath('/previews/pr-142/')": "/previews/pr-142"
}
```

### 2. Legacy Smart TV Engines Without `globalThis`

Importing `@build-once-spa/runtime-base-path/legacy` targets ES2017 (`dist-legacy/`) and resolves globals via `getSafeRuntimeGlobal()` (`globalThis` -> `window` -> `self` -> `{}`), preventing fatal boot-time `ReferenceError`s on Chromium 53–70 TVs.

---

## Interactive Local Runbook

<details>
<summary><b>Run `@build-once-spa/runtime-base-path` verification commands locally</b></summary>

```bash
# Run package unit tests (root, subpath, open-redirect, file:// TV, legacy global)
npm test --workspace=@build-once-spa/runtime-base-path

# Build both modern ES2022 (dist/) and legacy ES2017 (dist-legacy/)
npm run build --workspace=@build-once-spa/runtime-base-path

# Serve the local edge simulator and compare / vs /previews/pr-142/items/99
npm run dev:edge
```

</details>
