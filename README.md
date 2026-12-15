<div align="center">

# Build-Once SPA Platform

**Build-once, deploy-anywhere SPA architecture, AWS CDK v2 construct, CI/CD deploy verifier & injectable-registry npm publisher for React, Vue, Vite, Smart TVs & Enterprise AWS**

[![CI](https://github.com/bbcawodu/Build-Once-SPA-Platform/actions/workflows/ci.yml/badge.svg)](https://github.com/bbcawodu/Build-Once-SPA-Platform/actions/workflows/ci.yml)
[![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg)](./LICENSE)
[![Node >= 22.18](https://img.shields.io/badge/Node-%3E%3D22.18-339933.svg?logo=node.js&logoColor=white)](https://nodejs.org/)
[![TypeScript Strict](https://img.shields.io/badge/TypeScript-Strict-3178C6.svg?logo=typescript&logoColor=white)](https://www.typescriptlang.org/)
[![Packages: 7](https://img.shields.io/badge/Packages-7%20%40build--once--spa%2F*-0ea5e9.svg)](#package-responsibilities--standalone-guides)
[![Tests: 43 Passing](https://img.shields.io/badge/Tests-41%20Unit%2FE2E%20%2B%202%20CDK-22c55e.svg)](#local-testing--local-instance-verification)

[Visual Walkthrough & Demo (`DEMO.md`)](./DEMO.md) · [Where to Drop In](#where-to-drop-in-4-independent-entry-points) · [Architecture](#architecture-overview) · [7 Package Guides](#package-responsibilities--standalone-guides) · [Local Edge Testing](#local-testing--local-instance-verification)

</div>

An open-source reference architecture and reusable AWS CDK v2 construct for engineering organizations that cannot rely on third-party SaaS hosting (multi-OEM streaming/Smart TV portals, regulated enterprise VPCs, white-label/multi-tenant SPAs, and biomedical research portals deployed across independent institutional domains and subpaths).

> [!TIP]
> **Want to see every package in action without installing anything?** Open the **[Visual Walkthrough & Demo Guide (`DEMO.md`)](./DEMO.md)** for verified screenshots covering happy and sad paths, HTTP header captures, `deploy-cli` & `npm-publisher` outputs, and individual walkthroughs for all 7 packages.

<details>
<summary><b>Table of Contents</b></summary>

- [Where to Drop In: 4 Independent Entry Points](#where-to-drop-in-4-independent-entry-points)
- [Real-World Problems This Platform Solves](#real-world-problems-this-package-solves)
- [Design Requirements](#design-requirements)
- [Industry Reference Standards](#industry-reference-standards)
- [Engineering Concerns & Fixes](#engineering-concerns--fixes)
- [Package Responsibilities & Standalone Guides](#package-responsibilities--standalone-guides)
- [Architecture Overview](#architecture-overview)
- [Repository Layout](#repository-layout)
- [Local Testing & Local Instance Verification](#local-testing--local-instance-verification)
- [Smart TV & Enterprise Production Features](#smart-tv--enterprise-production-features)
- [Consuming Each Package Independently](#consuming-each-package-independently)
- [Publishing & Release Management](#publishing--release-management-changesets--injectable-registry)
- [License](#license)

</details>

---

## Where to Drop In: 4 Independent Entry Points

> [!IMPORTANT]
> **Start at any single entry point below—you never have to adopt the whole platform at once.** Each entry point solves a distinct domain and works standalone inside a single frontend repository or across separate repositories.

### 1. Drop-In Points Across a Normal Software Lifecycle

```mermaid
flowchart LR
    subgraph D1["Entry Point A: App Code & Build"]
        direction TB
        S1["When: Local dev, npm run build & browser/TV boot"]
        P1["Use: @build-once-spa/runtime-base-path (Webpack/JS) OR @build-once-spa/vite (Vite)"]
        P1B["Optional UI: @build-once-spa/react OR @build-once-spa/vue"]
        S1 --> P1 --> P1B
    end

    subgraph D2["Entry Point B: AWS Hosting Infra"]
        direction TB
        S2["When: cdk deploy (in app repo infra/ OR IaC repo)"]
        P2["Use: @build-once-spa/cdk-spa-preview"]
        S2 --> P2
    end

    subgraph D3["Entry Point C: CI Deploy & Smoke Checks"]
        direction TB
        S3["When: PR checks, S3 upload & post-deploy verify"]
        P3["Use: @build-once-spa/deploy-cli (or spa-preview-release.yml)"]
        S3 --> P3
    end

    subgraph D4["Entry Point D: npm Library Publishing"]
        direction TB
        S4["When: Publishing npm packages or syncing consumer .npmrc"]
        P4["Use: @build-once-spa/npm-publisher (or npm-publish.yml)"]
        S4 --> P4
    end

    D1 -. optional handoff .-> D2
    D2 -. optional handoff .-> D3
    D4 -. independent tool .-> D1
```

### 2. Real-World Domains & Exact Package Mapping

Each row below represents a concrete **domain** you can adopt on its own (or combine in a single frontend repo):

| Domain | When to Drop In Here | Exact Packages Used | Example Repo Setup |
| :--- | :--- | :--- | :--- |
| **1. Frontend Subpath & Smart TV Runtime** | You already have hosting (Nginx, Akamai, Cloudflare, S3, or packaged Tizen `.wgt` / webOS `.ipk`) and only need one bundle to work on arbitrary subpaths and `file://` TV containers. | **Pick 1 bundler:** `@build-once-spa/runtime-base-path` *(Webpack / Plain JS)* **OR** `@build-once-spa/vite` *(Vite)*<br>**Pick 0–1 framework:** `@build-once-spa/react` **OR** `@build-once-spa/vue` | Existing frontend app repo (`src/` + `webpack.config.js` or `vite.config.ts`). |
| **2. AWS S3 + CloudFront Hosting Infrastructure** | You want to provision private S3 + CloudFront OAC + subpath SPA routing + preview gating + canary splitting in AWS—for **any** static frontend repo, using **any** CI runner. | `@build-once-spa/cdk-spa-preview` *(full `BuildOnceSpaConstruct` or standalone `createViewerRequestFunctionCode()`)* | Single frontend repo with an `infra/` folder (`cdk deploy` via GitHub Actions / GitLab / CodeBuild), **or** a dedicated IaC repo. |
| **3. CI/CD SPA Stamping, Deploy & Verification** | You already have an S3 bucket & CloudFront distribution (CDK, Terraform, or manual) and want `version.json` stamping, split-cache uploads, live HTTP/Chromium smoke tests, and PR quality gates. | `@build-once-spa/deploy-cli` *(or `.github/workflows/spa-preview-release.yml`)* | Any SPA repo's CI pipeline (`devDependencies` or GitHub Actions `workflow_call`). |
| **4. Multi-Package npm Library Publishing** | You publish reusable component/SDK packages to an injectable registry (npmjs, GitHub Packages, Verdaccio, Artifactory, AWS CodeArtifact) or sync consumer `.npmrc`/dependencies. | `@build-once-spa/npm-publisher` *(or `.github/workflows/npm-publish.yml`)* | Any component library or monorepo (completely independent of SPA hosting). |
| **5. End-to-End Single-Repo AWS SPA** | You want the complete build-once workflow (app runtime + AWS hosting + CI deploy & smoke verification) in one frontend repository. | **Entry A** (`runtime-base-path` OR `vite` + optional `react`/`vue`) + **Entry B** (`cdk-spa-preview` in `infra/`) + **Entry C** (`deploy-cli` in CI) | One frontend repo with `src/`, `infra/`, and `.github/workflows/` (or GitLab/CodeBuild). |

```mermaid
flowchart LR
    DOM1["Domain 1: Subpath & Smart TV Runtime (Non-AWS or Packaged TV)"] --> PKG_RT["@build-once-spa/runtime-base-path OR @build-once-spa/vite (+ optional react OR vue)"]
    DOM2["Domain 2: AWS Edge Hosting (Single App infra/ or IaC Repo)"] --> PKG_CDK["@build-once-spa/cdk-spa-preview"]
    DOM3["Domain 3: CI Deploy & Live Smoke Verification (Any S3/CloudFront)"] --> PKG_CLI["@build-once-spa/deploy-cli"]
    DOM4["Domain 4: Multi-Package npm Publishing (Any Registry)"] --> PKG_PUB["@build-once-spa/npm-publisher"]
    DOM5["Domain 5: Full End-to-End Single-Repo AWS SPA"] --> PKG_RT
    DOM5 --> PKG_CDK
    DOM5 --> PKG_CLI
```

### 3. Stack Selection Quick Reference

| Your Stack / Goal | Packages to Install | Where It Lives & Runs |
| :--- | :--- | :--- |
| **React + Webpack 5 SPA** | [`@build-once-spa/runtime-base-path`](./packages/runtime-base-path/README.md) + [`@build-once-spa/react`](./packages/react-adapter/README.md) | App `dependencies` -> runs at bundle & browser/TV boot. |
| **React + Vite 4+ SPA** | [`@build-once-spa/vite`](./packages/vite-adapter/README.md) + [`@build-once-spa/react`](./packages/react-adapter/README.md) | `vite` in `devDependencies` (`vite.config.ts`) + `react` in `dependencies` *(pulls `runtime-base-path` automatically)*. |
| **Vue 3 + Webpack 5 SPA** | [`@build-once-spa/runtime-base-path`](./packages/runtime-base-path/README.md) + [`@build-once-spa/vue`](./packages/vue-adapter/README.md) | App `dependencies` -> runs at bundle & browser/TV boot. |
| **Vue 3 + Vite 4+ SPA** | [`@build-once-spa/vite`](./packages/vite-adapter/README.md) + [`@build-once-spa/vue`](./packages/vue-adapter/README.md) | `vite` in `devDependencies` (`vite.config.ts`) + `vue` in `dependencies` *(pulls `runtime-base-path` automatically)*. |
| **Plain JS / Web Components / Svelte / Lit (Webpack or No Bundler)** | [`@build-once-spa/runtime-base-path`](./packages/runtime-base-path/README.md) only | App `dependencies` (`./legacy` subpath adds ES2017 support for Chromium 53–70 Smart TVs). |
| **Plain JS / Web Components (Vite)** | [`@build-once-spa/vite`](./packages/vite-adapter/README.md) | `devDependencies` (`vite.config.ts`); add `runtime-base-path` only if calling helpers directly in app code. |
| **AWS S3 + CloudFront Hosting (CDK v2)** | [`@build-once-spa/cdk-spa-preview`](./packages/cdk-spa-preview/README.md) | Standalone in `infra/` inside a single frontend repo **or** in a shared IaC repo -> executed by any CI runner (`cdk deploy`). |
| **CI/CD SPA Stamping, Deploy & Live Verify** | [`@build-once-spa/deploy-cli`](./packages/deploy-cli/README.md) | `devDependencies` (or `.github/workflows/spa-preview-release.yml`) -> executed on PRs & releases in any CI runner. |
| **Multi-Package npm Publishing & Consumer Sync** | [`@build-once-spa/npm-publisher`](./packages/npm-publisher/README.md) | `devDependencies` (or `.github/workflows/npm-publish.yml`) -> executed during library publish or consumer setup. |

---

## Real-World Problems This Package Solves

Before defining requirements, here are the six concrete operational problems frontend, Smart TV, and enterprise AWS teams hit with standard React/Vue SPA deployments and multi-package component libraries:

1. **Problem 1 — Rebuilding Per Environment Breaks QA-to-Production Parity & Multi-OEM Certification:** Standard Webpack SPAs freeze `PUBLIC_URL` at compile time. Rebuilding separately for `dev`, `stg`, `prd`, and partner subpaths means the bytes QA verified are never byte-for-byte what ship to production—and when Smart TV OEMs (Samsung Tizen, LG WebOS, Hisense VIDAA) approve releases on different days, teams cannot safely pin multiple certified versions side-by-side from one artifact.
2. **Problem 2 — Shared Lower Environments Cause Collisions & "Works on Localhost" Blind Spots:** Without cheap, isolated HTTPS URLs per pull request, engineers overwrite one another on shared `dev`/`stg` buckets and fall back to local dev servers—missing real-device bugs that only appear over deployed HTTPS (Widevine/PlayReady DRM/EME, Smart TV MSE/memory limits, CORS/CSP, and CDN cache behavior).
3. **Problem 3 — Subpath Mounts & Packaged Smart TV Containers Break Deep Links, Lazy Chunks & Static Assets:** Mounting a build under `/previews/pr-142/` breaks relative `./` chunk fetches on nested deep-link refreshes (`/previews/pr-142/items/99`), breaks bare prefix visits (`/previews/pr-142`), and breaks `public/` assets and redirects. Running the same bundle inside a packaged Smart TV container (`file://` on Tizen `.wgt` / WebOS `.ipk`) breaks root-relative `/` paths against the device filesystem and fails on older TV WebViews lacking `globalThis`.
4. **Problem 4 — SaaS Hosting Restrictions & Fragile Hand-Rolled AWS Setups:** Smart TV and regulated AWS organizations cannot route production or pre-release builds through Vercel/Netlify due to enterprise CDN/WAF contracts, legacy TV TLS constraints, and studio DRM/HIPAA data residency—yet DIY S3/CloudFront setups routinely suffer from publicly exposed internal previews, unbounded stale preview folders, stale `index.html` fetching deleted JS chunks, or canary HTML cross-polluting stable CDN cache.
5. **Problem 5 — Edge Routing Changes Cannot Be Verified Before Cloud Deployment:** CloudFront Function rewrites, preview token gates, and canary traffic splits are typically opaque until deployed to AWS, turning simple routing changes into slow deploy-and-pray cycles.
6. **Problem 6 — Hardcoded npm Registries, Out-of-Order Multi-Package Publishing & Consumer Drift:** Modular SPA architectures split UI components and domain libraries across many scoped packages (`@org/core`, `@org/atoms`, `@org/components`). Publishing them manually fails on out-of-order internal dependencies, breaks CI retries when a version already exists, leaks hardcoded registry URLs or tokens in `.npmrc`, and leaves downstream app composers out of sync with the target registry (npmjs, GitHub Packages, Verdaccio, Artifactory, or AWS CodeArtifact).

---

## Design Requirements

Each requirement below maps directly to the real-world problems above:

### 1. Build-Once Artifact Immutability *(Solves Problem 1)*
- **Packages:** [`@build-once-spa/deploy-cli`](./packages/deploy-cli/README.md) *(CI stamping & promotion)* + **pick one bundler runtime:** [`@build-once-spa/runtime-base-path`](./packages/runtime-base-path/README.md) *(Webpack / plain JS)* **OR** [`@build-once-spa/vite`](./packages/vite-adapter/README.md) *(Vite)*
- **Requirement:** Compile a React, Vue, or vanilla SPA bundle once per commit SHA, stamp a `version.json` provenance manifest (`releaseId`, `commitSha`, `ref`, `builtAt`), and promote those exact bytes across PR previews (`/previews/pr-<N>/`), OEM-pinned releases (`/releases/<tag>/`), and production (`/`) with zero environment-specific rebuilds.
- **What It Solves:** Guarantees byte-for-byte parity between what QA/devices certified and what runs in production, lets asynchronous OEM releases stay pinned to certified paths side-by-side, and allows on-call/QA to verify the exact running SHA on any device via `version.json`.

### 2. Isolated Ephemeral HTTPS PR Previews *(Solves Problem 2 & preview sprawl in Problem 4)*
- **Packages:** [`@build-once-spa/cdk-spa-preview`](./packages/cdk-spa-preview/README.md) *(AWS S3 lifecycle & CloudFront)* + [`@build-once-spa/deploy-cli`](./packages/deploy-cli/README.md) *(PR upload & sticky comment)*
- **Requirement:** Automatically deploy every pull request to a live, isolated HTTPS URL (`/previews/pr-<number>/`) posted as a sticky comment on the PR, backed by an S3 Lifecycle Rule that automatically expires preview objects and noncurrent versions after 14 days (configurable).
- **What It Solves:** Eliminates shared-staging collisions, enables physical Smart TVs and QA engineers to test real HTTPS PR builds (including DRM/EME and CORS/CSP) in parallel without touching `dev`/`stg`, and prevents forgotten PR folders from accumulating S3 costs.

### 3. Runtime Subpath & Packaged-App Parity *(Solves Problem 3)*
- **Packages:**
  - **Bundler (pick one):** [`@build-once-spa/runtime-base-path`](./packages/runtime-base-path/README.md) *(Webpack / plain JS / Web Components)* **OR** [`@build-once-spa/vite`](./packages/vite-adapter/README.md) *(Vite 4+)*
  - **UI Framework Adapter (optional — pick zero or one):** [`@build-once-spa/react`](./packages/react-adapter/README.md) *(React only)* **OR** [`@build-once-spa/vue`](./packages/vue-adapter/README.md) *(Vue 3 only)* **OR** *none for plain JS / Web Components*
- **Requirement:** Resolve the active mount prefix dynamically at boot (`resolveBasePath()`), configure Webpack's `__webpack_public_path__` before async imports execute (`setWebpackPublicPath()`) or Vite's `experimental.renderBuiltUrl` (`buildOnceSpaVitePlugin()`), normalize static assets and redirects (`resolveStaticAssetUrl()`, `resolveAppRedirectUrl()`), fall back to relative `./` assets and hash redirects on packaged TV protocols (`file:`, `app:`, `widget:`), and ship an ES2017 legacy target (`@build-once-spa/runtime-base-path/legacy`) without assuming `globalThis`.
- **What It Solves:** Ensures one compiled bundle handles hard-refreshed subpath deep links, lazy chunks, unbundled `public/` assets, open-redirect sanitization, legacy Smart TV Chromium 53–70 WebViews, and packaged `.wgt`/`.ipk` containers identically.

### 4. AWS-Native Control, Cache Discipline & Progressive Delivery *(Solves Problem 4)*
- **Packages:** [`@build-once-spa/cdk-spa-preview`](./packages/cdk-spa-preview/README.md) · [`@build-once-spa/deploy-cli`](./packages/deploy-cli/README.md)
- **Requirement:** Keep 100% of storage, TLS, edge routing, and IAM/OIDC deployment inside the organization's AWS account (private versioned S3 + CloudFront OAC + ACM + Route 53), enforce split CDN cache policies (1-year `immutable` hashed assets vs. 60–300s `index.html` and `version.json`), support optional edge access gating on `/previews/*` (IP allowlist, header, cookie, or TV-friendly `?preview_token` cookie bootstrap), and support deterministic percentage canary routing (`0–100%`) with automatic HTML cache-key variance.
- **What It Solves:** Satisfies studio DRM, HIPAA, and enterprise Infosec boundaries without third-party SaaS hosting, prevents stale-HTML/deleted-chunk outages, protects internal previews from public access, and ensures canary and stable users never cross-pollute CDN cache.

### 5. Zero-Install Local Edge Parity & Automated Verification *(Solves Problem 5)*
- **Packages:** [`@build-once-spa/cdk-spa-preview`](./packages/cdk-spa-preview/README.md) · [`@build-once-spa/deploy-cli`](./packages/deploy-cli/README.md) · `tools/local-edge-server`
- **Requirement:** Execute the exact CloudFront Functions JS 2.0 routing, preview gating, and canary split logic (`createViewerRequestFunctionCode()`) locally over HTTP (`npm run dev:edge`), backed by automated unit tests (`npm run test:unit`) and live local-instance HTTP + headless Chromium verification (`verifyLiveDeployment()` / `npm run test:integration`).
- **What It Solves:** Lets engineers verify bare-prefix `302`s, subpath deep-link hard refreshes, `403` preview gates, cookie bootstrap flows, and canary splits in milliseconds on `localhost` before deploying a single CDK change to AWS.

### 6. Registry-Injectable, Idempotent Topological Package Publishing *(Solves Problem 6)*
- **Packages:** [`@build-once-spa/npm-publisher`](./packages/npm-publisher/README.md)
- **Requirement:** Provide a standalone publisher CLI & library (`@build-once-spa/npm-publisher`) that accepts any injectable npm registry URL (`NPM_REGISTRY_URL` / `--registry`), renders secret-free scoped `.npmrc` files (`${ENV_VAR}` placeholders), discovers and topologically sorts multi-package workspaces, rewrites local `file:` dependencies to semver ranges, skips already-published versions idempotently, and syncs downstream consumer dependencies.
- **What It Solves:** Enables teams to publish granular component and platform libraries cleanly to npmjs, GitHub Packages, Verdaccio, Artifactory, or AWS CodeArtifact without hardcoded registries, dependency ordering failures, or manual `.npmrc` drift.

---

## Industry Reference Standards

This architecture combines four established industry standards inside an AWS-native account boundary. Below is what each standard defines, where off-the-shelf implementations fall short for Smart TV / enterprise teams, and how this repository implements it:

### 1. Per-PR Preview Workflow & Immutable Rollbacks — [Vercel Preview Deployments](https://vercel.com/docs/deployments/preview-deployments) & [Netlify Deploy Previews](https://docs.netlify.com/site-deploys/deploy-previews/)
- **Standard:** Managed frontend PaaS platforms established the developer-experience benchmark: every pull request gets an isolated, live HTTPS preview URL posted directly on the PR, and every production deployment is an immutable snapshot enabling instant rollback without rebuilding.
- **Why Off-the-Shelf PaaS Doesn't Fit Here:** Using Vercel or Netlify forces traffic and pre-release builds through a third-party edge network, which conflicts with enterprise CDN/WAF/geo-blocking contracts (CloudFront/Akamai), studio DRM/HIPAA data-residency boundaries, legacy Smart TV TLS requirements, and AWS-native procurement rules.
- **How This Repo Implements It ([`@build-once-spa/cdk-spa-preview`](./packages/cdk-spa-preview/README.md) · [`@build-once-spa/deploy-cli`](./packages/deploy-cli/README.md)):** `.github/workflows/spa-preview-release.yml`, `@build-once-spa/deploy-cli`, and `BuildOnceSpaConstruct` reproduce the full preview and rollback model natively on private S3 + CloudFront + GitHub Actions OIDC—posting a sticky PR comment with `/previews/pr-<N>/` and `version.json`, auto-expiring previews after 14 days via S3 lifecycle rules, and keeping immutable `/releases/<tag>/` snapshots for instant rollback.

### 2. Build-Once Artifact Promotion — [The Twelve-Factor App (Factor V: Build, Release, Run)](https://12factor.net/build-release-run)
- **Standard:** Strictly separate the **build** stage (compiling code and dependencies into a single immutable artifact), the **release** stage (pairing that exact artifact with environment/mount configuration), and the **run** stage (serving it). Never recompile an artifact between QA sign-off and production promotion.
- **Where Standard SPA Tooling Breaks It:** Conventional React/Vue Webpack setups bake `PUBLIC_URL` and environment paths into the bundle during `npm run build`, forcing separate compilations for `dev`, `stg`, `prd`, and partner subpaths.
- **How This Repo Implements It ([`@build-once-spa/deploy-cli`](./packages/deploy-cli/README.md)):** CI compiles `./dist` once per commit SHA, stamps `version.json` (`releaseId`, `commitSha`, `ref`, `builtAt`) via `build-once-spa stamp`, uploads a single artifact (`actions/upload-artifact`), and promotes those exact bytes across `/previews/pr-<N>/`, `/releases/<releaseId>/`, and `/` with zero rebuilds.

### 3. Runtime Asset Base-Path Resolution — [Webpack Runtime Public Path (`__webpack_public_path__`)](https://webpack.js.org/guides/public-path/#on-the-fly)
- **Standard:** Webpack supports overriding its chunk base URL at runtime via the free variable `__webpack_public_path__` (`__webpack_require__.p`) instead of freezing `output.publicPath` at build time—provided the assignment runs before any static imports or dynamic chunks evaluate.
- **Where Raw Webpack Usage Falls Short:** Setting `__webpack_public_path__` alone does not prevent hoisted ES imports from firing too early, nor does it handle React/Vue Router `basename`, unbundled `public/` assets, full-page redirects, open-redirect sanitization, legacy TV WebViews missing `globalThis`, or packaged `file://` TV containers.
- **How This Repo Implements It (pick your bundler & optional framework):**
  - **Webpack / Plain JS:** [`@build-once-spa/runtime-base-path`](./packages/runtime-base-path/README.md) enforces the async entry bootstrap (`setWebpackPublicPath()` before `import('./bootstrap')`), deterministic `resolveBasePath()` precedence, `resolveStaticAssetUrl()` / `resolveAppRedirectUrl()`, packaged `file://` `./` fallback, and ES2017 `./legacy`.
  - **Vite *(alternative to Webpack bootstrap)*:** [`@build-once-spa/vite`](./packages/vite-adapter/README.md) provides the equivalent `experimental.renderBuiltUrl` + synchronous `<head>` bootstrap without needing an async entry split.
  - **Optional UI Adapters *(use at most one)*:** [`@build-once-spa/react`](./packages/react-adapter/README.md) for React Router + `<StaticImg>`, **OR** [`@build-once-spa/vue`](./packages/vue-adapter/README.md) for Vue Router + `$assetUrl`, **OR** neither for plain JS / Web Components.

### 4. Edge SPA Routing & Immutable HTTP Caching — [AWS CloudFront OAC + CloudFront Functions](https://docs.aws.amazon.com/AmazonCloudFront/latest/DeveloperGuide/cloudfront-functions.html) & [RFC 8246 (`Cache-Control: immutable`)](https://www.rfc-editor.org/rfc/rfc8246)
- **Standard:** Serve static SPAs from a private S3 bucket locked down via CloudFront Origin Access Control (OAC), run sub-millisecond viewer-request URI rewrites in CloudFront Functions (JS 2.0) rather than heavier origin/Lambda@Edge hops, and pair `Cache-Control: public, max-age=31536000, immutable` (RFC 8246) on content-hashed assets with short, revalidated TTLs on mutable HTML entrypoints.
- **Where Default AWS SPA Templates Fall Short:** Generic S3/CloudFront SPA templates assume a single root `/` mount (rewriting every `404` to `/index.html`), break subpath deep links and bare prefixes (`/previews/pr-142`), and omit edge preview access control and cache-safe canary splitting.
- **How This Repo Implements It ([`@build-once-spa/cdk-spa-preview`](./packages/cdk-spa-preview/README.md) · [`@build-once-spa/deploy-cli`](./packages/deploy-cli/README.md)):** `BuildOnceSpaConstruct` (`@build-once-spa/cdk-spa-preview`) provisions private versioned S3 (`BLOCK_ALL`, OAC, `enforceSSL`), split `ImmutableAssetCachePolicy` vs. `HtmlEntryCachePolicy`, a JS 2.0 Viewer-Request Function (`createViewerRequestFunctionCode()`) with subpath-scoped deep-link rewrites, bare-prefix `302`s, optional preview gating, and cache-key-varied canary routing—paired with `@build-once-spa/deploy-cli`'s split-cache S3 sync headers and locally executable via `tools/local-edge-server/server.mjs`.

---

## Engineering Concerns & Fixes

Standard React/Vue Webpack SPAs bake `PUBLIC_URL` (or `base`) into bundles at **compile time** and rely on root-only S3/CloudFront error rewrites. At multi-OEM Smart TV and enterprise scale, six concrete failure modes emerge—each directly addressed in this repository:

### 1. Compile-Time `PUBLIC_URL` Breaks Artifact Immutability & Multi-OEM Parity
- **Concern:** Rebuilding separately for `dev`, `stg`, `prd`, and partner subpaths violates Twelve-Factor Factor V: the exact bytes QA certified on a TV device are not byte-for-byte what ship to production, and asynchronous OEM approvals (e.g., Hisense, Tizen, and WebOS certifying different releases on different days) force teams to juggle divergent builds.
- **Fix ([`@build-once-spa/deploy-cli`](./packages/deploy-cli/README.md) + pick one: [`@build-once-spa/runtime-base-path`](./packages/runtime-base-path/README.md) *for Webpack/JS* OR [`@build-once-spa/vite`](./packages/vite-adapter/README.md) *for Vite*):** CI builds **once** per commit SHA (`.github/workflows/spa-preview-release.yml` -> `@build-once-spa/deploy-cli`), stamps a `version.json` provenance manifest, and promotes that exact artifact unchanged to `/previews/pr-<N>/`, `/releases/<tag>/`, and `/`. At boot, `resolveBasePath()` dynamically detects the active mount prefix using deterministic precedence (`override` > `window.__BUILD_ONCE_BASE_PATH__` > `<meta name="app-base-path">` > `mountPatterns` > `defaultBasePath`).

### 2. Subpath Deep Links, Lazy Chunks & Bare Prefixes Break Relative Loading
- **Concern:** Three failure modes hit SPAs mounted under subpaths such as `/previews/pr-142`:
  1. Hard-refreshing `/previews/pr-142/items/99` causes relative `./assets/chunk.js` requests to resolve against `/previews/pr-142/items/` (`404`).
  2. Visiting bare `/previews/pr-142` (no trailing slash) resolves `./assets/...` against `/previews/` (`404`).
  3. Global CloudFront custom error pages rewrite every `404` to root `/index.html`, loading the production app instead of the PR preview.
- **Fix (use only the package matching your bundler & UI framework, plus [`@build-once-spa/cdk-spa-preview`](./packages/cdk-spa-preview/README.md) at the edge):**
  - **Bundler chunk loading (pick one):** Webpack apps call `setWebpackPublicPath()` ([`@build-once-spa/runtime-base-path`](./packages/runtime-base-path/README.md)) synchronously **before** `import('./bootstrap')`; Vite apps instead add `buildOnceSpaVitePlugin()` ([`@build-once-spa/vite`](./packages/vite-adapter/README.md)) in `vite.config.ts`.
  - **Edge rewrites:** The CloudFront Viewer-Request Function ([`@build-once-spa/cdk-spa-preview`](./packages/cdk-spa-preview/README.md)) redirects bare mounts (`/previews/pr-142` -> `302 /previews/pr-142/`), passes static files with extensions straight through to S3, and rewrites extensionless subpath deep links to `/<root>/<id>/index.html` while keeping root `/` rewrites isolated to `/index.html`.
  - **Client routing (pick zero or one):** React Router uses `getReactRouterBasename()` ([`@build-once-spa/react`](./packages/react-adapter/README.md)); Vue Router uses `getVueRouterBase()` ([`@build-once-spa/vue`](./packages/vue-adapter/README.md)); plain JS / Web Component routers call `stripBasePath()` directly from [`@build-once-spa/runtime-base-path`](./packages/runtime-base-path/README.md).

### 3. Unbundled Assets, Open Redirects & Packaged Smart TV Containers (`file://`)
- **Concern:** Static files in `public/` and full-page redirects (`/login`, `/session-expired`) bypass Webpack's chunk loader and `404` on subpath mounts. In packaged Smart TV containers (Samsung Tizen `.wgt`, LG WebOS `.ipk` running on `file://` or `app://`), root-relative `/images/logo.svg` points to the TV's root filesystem instead of the app bundle, and legacy TV WebViews (Chromium 53–70) lack `globalThis` and modern ES2022 syntax.
- **Fix ([`@build-once-spa/runtime-base-path`](./packages/runtime-base-path/README.md) core + optional bundler/framework wrapper):**
  - `resolveStaticAssetUrl()` and `resolveAppRedirectUrl()` in `@build-once-spa/runtime-base-path` (with optional ergonomics via `<StaticImg>` if using `@build-once-spa/react`, or `$assetUrl` if using `@build-once-spa/vue`) idempotently prefix local assets while leaving external URLs (`https://`, `data:`, `//`) untouched, and `normalizeBasePath()` rejects scheme-qualified and protocol-relative (`//evil.example`) inputs to prevent open redirects.
  - `isPackagedAppRuntime()` detects `file:`, `app:`, `widget:`, and `capacitor:` protocols and automatically falls back to relative `./` for Webpack `publicPath` (or Vite `<head>` bootstrap in `@build-once-spa/vite`) and static assets, and hash routes (`#/...`) for internal redirects.
  - `getSafeRuntimeGlobal()` avoids assuming `globalThis`, and `@build-once-spa/runtime-base-path/legacy` (`tsconfig.legacy.json`) provides an ES2017 build target for older TV engines.

### 4. Shared-Staging Collisions, Preview Cost Sprawl & Internal Access Exposure
- **Concern:** Without isolated per-PR previews, engineers overwrite shared `dev`/`stg` environments and fall back to *"works on localhost"* verification (which hides HTTPS-only Widevine/PlayReady DRM flows, TV memory/MSE pressure, and CORS/CSP bugs). Conversely, naively uploading every PR to S3 leaks pre-release builds publicly and leaves stale folders accumulating forever.
- **Fix ([`@build-once-spa/deploy-cli`](./packages/deploy-cli/README.md) · [`@build-once-spa/cdk-spa-preview`](./packages/cdk-spa-preview/README.md)):**
  - `.github/workflows/spa-preview-release.yml` and `@build-once-spa/deploy-cli` publish every PR to `/previews/pr-<N>/` and maintain a sticky PR comment (`pr-comment`) with the live HTTPS preview and `version.json` URLs.
  - `BuildOnceSpaConstruct` (`@build-once-spa/cdk-spa-preview`) configures an S3 Lifecycle Rule expiring `previews/` objects and noncurrent versions after 14 days (`previewRetentionDays`).
  - Optional `previewAccessControl` (`@build-once-spa/cdk-spa-preview`) gates `/previews/*` at CloudFront edge (`403` + `cache-control: no-store` for unauthorized requests) while allowing QA labs via IP allowlist, `x-preview-token` header, cookie, or TV-friendly `?preview_token=<token>` bootstrap (`HttpOnly; Secure; SameSite=Lax` cookie + `302` stripping the token)—without blocking public `/` or `/releases/*`.

### 5. CDN Cache Poisoning, Stale Entrypoints & Canary Cross-Pollination
- **Concern:** Uniform CDN TTLs either cache `index.html` too long (serving stale HTML that requests deleted chunks after a release) or under-cache hashed JS/CSS (hurting TV startup latency and origin cost). Adding percentage canary routing without cache-key variance lets CloudFront cache a canary `index.html` and serve it to stable users.
- **Fix ([`@build-once-spa/cdk-spa-preview`](./packages/cdk-spa-preview/README.md) · [`@build-once-spa/deploy-cli`](./packages/deploy-cli/README.md)):**
  - `BuildOnceSpaConstruct` (`@build-once-spa/cdk-spa-preview`) and `buildDeployPlan()` (`@build-once-spa/deploy-cli`) enforce split CDN cache policies: long-lived caching (`max-age=31536000, immutable` per RFC 8246) for content-hashed assets vs. short TTLs (`60–300s`) for `index.html`, `*/index.html`, and `version.json`, paired with targeted entrypoint invalidations.
  - When `canary` routing is enabled (`0–100%` deterministic FNV-1a viewer-IP split + `spa_release_channel` cookie + `?release=canary|stable` override), `@build-once-spa/cdk-spa-preview` automatically varies `HtmlEntryCachePolicy` by the canary cookie and query parameter so canary and stable entrypoints never cross-pollute CDN cache.

### 6. Why AWS-Native Instead of Third-Party SaaS Hosts (Vercel / Netlify)
- **Concern:** Managed SaaS hosts provide excellent PR previews for standard web apps, but Smart TV and regulated enterprise AWS organizations frequently cannot adopt them due to enterprise CDN/WAF/geo-blocking contracts (CloudFront/Akamai), legacy TV TLS cipher requirements, studio DRM / HIPAA / Infosec data-residency boundaries prohibiting third-party edge clouds, and per-seat/per-bandwidth SaaS pricing.
- **Fix ([`@build-once-spa/cdk-spa-preview`](./packages/cdk-spa-preview/README.md)):** Every resource provisioned by `BuildOnceSpaConstruct` stays inside the organization's own AWS account using private versioned S3 (`BLOCK_ALL`, `S3_MANAGED`, `enforceSSL: true`), CloudFront OAC, ACM, Route 53, and GitHub Actions OIDC—keeping hundreds of ephemeral PR previews to pennies per month.

### Package Responsibilities & Standalone Guides

Each package in `packages/*` owns one clearly isolated responsibility and can be installed and used independently. Open any package's dedicated **`README.md`** for full installation, standalone usage examples, API/CLI tables, and troubleshooting:

| Layer | Package | When You Need It | Guide & Walkthrough | Responsibility |
| :--- | :--- | :--- | :--- | :--- |
| **Core Runtime** | `@build-once-spa/runtime-base-path` | **Webpack, plain JS, Web Components, or legacy TVs** *(pulled in automatically by `vite`, `react`, `vue`)* | [README](./packages/runtime-base-path/README.md) · [DEMO](./packages/runtime-base-path/DEMO.md) | Zero-dependency runtime base-path resolution (`resolveBasePath`), Webpack `__webpack_public_path__`, asset/redirect normalization, packaged Smart TV (`file://`) fallback, and ES2017 `./legacy` target. |
| **Vite Bundler Plugin** | `@build-once-spa/vite` | **Vite 4+ apps only** *(replaces Webpack's `setWebpackPublicPath` entry split)* | [README](./packages/vite-adapter/README.md) · [DEMO](./packages/vite-adapter/DEMO.md) | Drop-in Vite plugin (`buildOnceSpaVitePlugin`) wiring `base: './'`, `experimental.renderBuiltUrl`, and synchronous `<head>` runtime base-path bootstrap injection. |
| **React Adapter** | `@build-once-spa/react` | **React 18+ apps only** *(skip for Vue or plain JS)* | [README](./packages/react-adapter/README.md) · [DEMO](./packages/react-adapter/DEMO.md) | `RuntimeBasePathProvider`, `useRuntimeBasePath()`, `<StaticImg>`, and `getReactRouterBasename()` for React 18+ and React Router. |
| **Vue 3 Adapter** | `@build-once-spa/vue` | **Vue 3 apps only** *(skip for React or plain JS)* | [README](./packages/vue-adapter/README.md) · [DEMO](./packages/vue-adapter/DEMO.md) | Vue 3 plugin (`createRuntimeBasePathPlugin`), `useRuntimeBasePath()` composable, `$assetUrl`/`$basePath` helpers, and `getVueRouterBase()` for Vue Router. |
| **AWS CDK v2 Construct** | `@build-once-spa/cdk-spa-preview` | **Standalone — `infra/` in a single frontend repo OR a shared IaC repo** *(any CI runner)* | [README](./packages/cdk-spa-preview/README.md) · [DEMO](./packages/cdk-spa-preview/DEMO.md) | Provisions private versioned S3 (OAC), CloudFront with split CDN cache policies, JS 2.0 subpath SPA router/preview gate/canary splitter, optional Route 53 + ACM, and 14-day preview lifecycle rules. |
| **CI/CD & Quality CLI** | `@build-once-spa/deploy-cli` | **Optional — CI/CD deploy & live verification** *(devDependency or GitHub workflow)* | [README](./packages/deploy-cli/README.md) · [DEMO](./packages/deploy-cli/DEMO.md) | CI-agnostic `build-once-spa` CLI & library (`stamp`, `plan`, `deploy`, `verify`, `pr-comment`, `check-quality`) with live HTTP + headless Chromium smoke verification. |
| **Injectable-Registry npm Publisher** | `@build-once-spa/npm-publisher` | **Independent — publishing or syncing multi-package npm libraries only** | [README](./packages/npm-publisher/README.md) · [DEMO](./packages/npm-publisher/DEMO.md) | Registry-injectable `build-once-spa-publish` CLI & library (`plan`, `publish`, `render-npmrc`, consumer dependency sync) for idempotent topological publishing to npmjs, GitHub Packages, Verdaccio, Artifactory, or CodeArtifact. |
| **Reusable GitHub Workflows** | `.github/workflows/{spa-preview-release,npm-publish}.yml` | **Optional — GitHub Actions callers only** | [`deploy-cli`](./packages/deploy-cli/README.md#reusable-github-actions-workflow-spa-preview-releaseyml) · [`npm-publisher`](./packages/npm-publisher/README.md#reusable-github-actions-workflow-npm-publishyml) | Thin `workflow_call` orchestrators delegating SPA preview/release promotion to `deploy-cli` and multi-package publishing to `npm-publisher`. |

---

## Architecture Overview

```mermaid
flowchart TD
    CI["Reusable workflow_call / Any CI -> @build-once-spa/deploy-cli (check-quality, build once, stamp version.json)"]

    subgraph S3["Private Versioned S3 Bucket (@build-once-spa/cdk-spa-preview)"]
        PR["/previews/pr-142/ (14-day S3 lifecycle, 30m asset cache, 60s HTML)"]
        REL["/releases/v2.4.0-sha/ (immutable 1-yr asset cache, 300s HTML)"]
        ROOT["/ Root Production Mount (promoted immutable copy)"]
    end

    subgraph CF["CloudFront Edge (@build-once-spa/cdk-spa-preview: OAC + ACM + Route 53)"]
        GATE["Viewer-Request Function: Preview Access Gate (IP / Token / Cookie)"]
        ROUTE["Subpath Deep-Link Router (/previews/pr-142/deep -> /previews/pr-142/index.html)"]
        CANARY["Canary Traffic Splitter (0-100% deterministic / cookie / ?release=canary)"]
    end

    VERIFY["@build-once-spa/deploy-cli verify (SHA parity + 302 bare redirect + deep-link 200 HTML)"]

    subgraph CLIENT["Browser & Smart TV Runtime Boot (Pick Your Bundler + Optional Framework)"]
        BOOT["1. resolveBasePath + Packaged TV file:// Fallback (@build-once-spa/runtime-base-path)"]
        WP["2. Webpack: setWebpackPublicPath() OR Vite: buildOnceSpaVitePlugin() (@build-once-spa/vite)"]
        ROUTER["3. Optional Adapter: React (@build-once-spa/react) OR Vue (@build-once-spa/vue) OR Vanilla JS (none)"]
        ASSETS["4. Static Asset & Redirect URL Normalization (@build-once-spa/runtime-base-path)"]
    end

    subgraph PUB["Multi-Package Publishing (@build-once-spa/npm-publisher)"]
        NPUB["build-once-spa-publish (Topological Sort + Validation + Idempotent Publish)"]
        REG["Injected npm Registry (npmjs / GitHub Packages / Verdaccio / Artifactory / CodeArtifact)"]
        SYNC["Consumer Dependency Sync + Scoped .npmrc"]
        NPUB --> REG --> SYNC
    end

    SYNC --> CI
    CI --> PR
    CI --> REL
    CI --> ROOT

    PR --> GATE
    REL --> ROUTE
    ROOT --> CANARY

    GATE --> ROUTE
    CANARY --> ROUTE
    ROUTE --> VERIFY
    ROUTE --> BOOT
    BOOT --> WP --> ROUTER --> ASSETS
```

---

## Repository Layout

```text
packages/
├── runtime-base-path/    # Zero-dependency TypeScript core (+ legacy ES2017 target & unit tests)
├── react-adapter/        # React Context, hook & Router basename helper
├── vue-adapter/          # Vue 3 plugin, composable & Router base helper
├── vite-adapter/         # Vite plugin (experimental.renderBuiltUrl + head bootstrap & unit tests)
├── cdk-spa-preview/      # Reusable AWS CDK v2 L3 construct + CloudFront Function & unit tests
├── deploy-cli/           # CI-agnostic CLI, headless browser smoke verifier & PR quality contract
└── npm-publisher/        # Registry-injectable, topological npm package publisher & consumer sync CLI
examples/
├── react-webpack/        # React + Webpack 5 starter (async bootstrap pattern)
├── vue-webpack/          # Vue 3 + Webpack 5 starter (async bootstrap pattern)
└── cdk-app/              # Deploy-ready AWS CDK v2 stack + CloudFormation synth assertion tests
tools/
├── local-edge-server/    # Zero-dependency local CloudFront + S3 simulator & runnable SPA fixtures
└── check-publish-readiness.ts # Verifies Changesets config & publish metadata across all packages
.changeset/               # Changesets semver configuration for npm / GitHub Packages publishing
docs/
└── demo/assets/          # Verified PNG screenshots captured from the local edge simulator
DEMO.md                   # Screenshot-first visual walkthrough & demo guide (happy + sad paths)
tests/
└── integration/          # Live HTTP + headless Chromium integration tests against local edge server
.github/
├── PULL_REQUEST_TEMPLATE.md
└── workflows/
    ├── ci.yml                     # Full monorepo CI (quality, release check, build, typecheck, tests, CDK)
    ├── npm-publish.yml            # Reusable workflow_call delegating to @build-once-spa/npm-publisher
    ├── release.yml                # Changesets versioning + dry-run pack + npm / GitHub Packages release
    └── spa-preview-release.yml    # Reusable workflow_call delegating to @build-once-spa/deploy-cli
```

---

## Local Testing & Local Instance Verification

All automated tests and the local CloudFront + S3 edge simulator use **Node's built-in test runner and HTTP server (Node >= 22.18)** with **zero external installs required**.

### 1. Run Automated Unit & Integration Test Suites

```bash
# Run everything (41 unit & live HTTP/Chromium integration tests; plus npm run test:cdk for 2 CDK template tests)
npm test

# Or run each layer independently
npm run test:unit          # Runtime, Vite adapter, CloudFront Function, deploy-cli, and CDK config tests
npm run test:integration   # Live HTTP + headless Chromium smoke checks against local edge simulator
npm run quality:check      # Validate repository PR template quality contract via deploy-cli
npm run release:check      # Validate Changesets config and publish metadata across all 7 packages
```

### 2. Spin Up a Local CloudFront + S3 Edge Instance

Start the local simulator (executes the exact CloudFront Function code from `@build-once-spa/cdk-spa-preview` against a multi-mount S3 layout):

```bash
npm run dev:edge
```

Open these URLs in your browser (or point a local Smart TV emulator at `http://127.0.0.1:4173`) and hard-refresh each one to verify deep links, lazy chunks, and `version.json`:

- **Root production mount:** `http://127.0.0.1:4173/`
- **Root deep-link hard refresh:** `http://127.0.0.1:4173/items/99`
- **Bare PR preview redirect (`302 -> /previews/pr-142/`):** `http://127.0.0.1:4173/previews/pr-142`
- **PR preview deep-link hard refresh:** `http://127.0.0.1:4173/previews/pr-142/items/99`
- **Pinned release mount:** `http://127.0.0.1:4173/releases/v2.4.0/`

You can also inspect edge rewrites and split `Cache-Control` headers directly via `curl`:

```bash
curl -i http://127.0.0.1:4173/previews/pr-142/items/99
curl -i http://127.0.0.1:4173/releases/v2.4.0/assets/lazy-chunk.js
```

### 3. Test Preview Access Gating & Canary Routing Locally

```bash
# Start with both internal preview token gating AND 50% canary routing enabled
node tools/local-edge-server/server.mjs --preview-token qa-secret --canary-pct 50
```

Verify in a second terminal or browser:

```bash
# 1. Unauthenticated preview is blocked (403)
curl -i http://127.0.0.1:4173/previews/pr-142/

# 2. TV-friendly query bootstrap returns 302, strips token, and sets HttpOnly cookie
curl -i "http://127.0.0.1:4173/previews/pr-142?preview_token=qa-secret"

# 3. Override canary vs. stable manifests deterministically
curl -s "http://127.0.0.1:4173/version.json?release=stable"
curl -s "http://127.0.0.1:4173/version.json?release=canary"
```

### 4. Serve Your Own Compiled React or Vue Webpack Bundle Locally

Once you install workspace dependencies and build an example app, mount its real `dist/` directory inside the local edge simulator:

```bash
npm install
npm run build
node tools/local-edge-server/server.mjs --dist examples/react-webpack/dist
```

Or run the Webpack dev servers directly for hot module reload:

```bash
npm run dev --workspace=@build-once-spa/example-react-webpack  # http://localhost:3000
npm run dev --workspace=@build-once-spa/example-vue-webpack    # http://localhost:3001
```

### 5. Synthesize, Assert & Deploy the AWS CDK Stack (`examples/cdk-app`)

Once workspace dependencies are installed, you can verify the generated CloudFormation template locally and deploy a complete S3 + CloudFront + OAC stack in one command:

```bash
npm install
npm run test:cdk  # Runs aws-cdk-lib/assertions CloudFormation template tests

# Synthesize CloudFormation YAML/JSON locally (zero AWS credentials required)
npm run synth --workspace=@build-once-spa/example-cdk-app -- -c appName=my-portal -c env=dev

# Deploy with gated PR previews and optional canary routing
npm run deploy --workspace=@build-once-spa/example-cdk-app -- \
  -c appName=my-portal \
  -c env=stg \
  -c previewToken=qa-secret \
  -c canaryReleasePath=/releases/v2.5.0-rc1 \
  -c canaryRolloutPct=10
```

---

## Smart TV & Enterprise Production Features

Beyond standard web SPA hosting, Smart TV living-room fleets and regulated enterprise portals encounter four production failure modes that break typical frontend toolchains.

### Problems Encountered in Smart TV & Enterprise Production

1. **TV-P1 — Packaged-App Filesystem Breakage (`file://` / `app://` / `widget://`):** Smart TV teams often ship both hosted HTTPS web apps (CloudFront) and locally packaged OEM containers (Samsung Tizen `.wgt`, LG WebOS `.ipk`, Capacitor) from one codebase. Under `file:///opt/usr/home/owner/apps_rw/.../index.html`, root-relative `/assets/chunk.js` and `/images/logo.svg` paths resolve against the TV OS root filesystem instead of the app package directory (causing immediate blank-screen failures), and History API redirects fail on `file://` origins.
2. **TV-P2 — Legacy Embedded WebView Boot Crashes:** TVs stay in living rooms for 7–10 years. Older Tizen 4/5 (Chromium 56–69), WebOS 4/5 (Chromium 53–68), and budget VIDAA/Hisense engines predate `globalThis` (Chromium 71) and ES2022 syntax; if the runtime base-path bootstrapper crashes on unsupported globals or syntax, the app fails before React, Vue, or telemetry can mount.
3. **TV-P3 — Pre-Release Preview Exposure vs. Physical TV Auth Friction:** PR previews often surface unreleased media catalogs, partner features, or regulated clinical workflows and cannot sit open to the public internet. At the same time, physical TVs in QA labs cannot easily attach custom HTTP headers from a remote-control browser, while leaving raw access tokens in URLs leaks secrets in history and logs.
4. **TV-P4 — High Blast Radius on Big-Bang Releases & CDN Canary Cache Poisoning:** Smart TV regressions (MSE/DRM playback stalls, remote-focus deadlocks, OOM crashes on low-RAM hardware) are costly when pushed to 100% of devices at once, and OEM store re-certification takes days. Meanwhile, adding naive CloudFront canary routing without cache-key variance lets CloudFront cache a canary `index.html` and serve it to stable users.

### Production Features Mapped to Targeted Problems & Owning Packages

- **Hybrid Packaged-App Fallback (`isPackagedAppRuntime`) — [`@build-once-spa/runtime-base-path`](./packages/runtime-base-path/README.md) *(Webpack/Plain JS)* OR [`@build-once-spa/vite`](./packages/vite-adapter/README.md) *(Vite)* *(Targets TV-P1)*:** Automatically detects `file:`, `app:`, `widget:`, and `capacitor:` protocols, switching Webpack `publicPath` (or Vite's HTML bootstrap) and `resolveStaticAssetUrl()` to relative `./` paths and switching `resolveAppRedirectUrl()` to hash routes (`#/route`) while preserving hosted HTTPS subpath behavior unchanged.
- **Legacy TV Engine Support (`@build-once-spa/runtime-base-path/legacy`) — [`@build-once-spa/runtime-base-path`](./packages/runtime-base-path/README.md) *(Targets TV-P2)*:** Uses `getSafeRuntimeGlobal()` (`globalThis` -> `window` -> `self` -> `{}`) instead of assuming `globalThis` exists, and builds a dedicated ES2017 output via `tsconfig.legacy.json` alongside the modern ES2022 bundle so boot logic executes reliably on Chromium 53–70 Smart TV WebViews.
- **Internal Preview Access Control (`previewAccessControl`) — [`@build-once-spa/cdk-spa-preview`](./packages/cdk-spa-preview/README.md) · [`@build-once-spa/deploy-cli`](./packages/deploy-cli/README.md) *(Targets TV-P3)*:** Gates `/previews/*` at CloudFront edge (`403` + `cache-control: no-store` for unauthorized traffic) while leaving public `/` and `/releases/*` untouched. Supports QA lab IP allowlists, `x-preview-token` headers, cookies, and a TV-friendly one-time query bootstrap (`?preview_token=<token>` -> sets an `HttpOnly; Secure; SameSite=Lax; Path=/previews` cookie and immediately strips the token via `302`), verifiable via `build-once-spa verify --preview-token`.
- **Deterministic Canary / Progressive Edge Rollouts (`canary`) — [`@build-once-spa/cdk-spa-preview`](./packages/cdk-spa-preview/README.md) *(Targets TV-P4)*:** Splits root `/` traffic (`0–100%`) deterministically by viewer IP (FNV-1a) inside the CloudFront Function with sticky `spa_release_channel=canary|stable` cookies, deterministic QA `?release=canary|stable` overrides, and automatic CloudFront `HtmlEntryCachePolicy` cookie/query-string cache-key variance so canary and stable builds never cross-pollute CDN cache.

---

## Consuming Each Package Independently

Every package is self-contained and documented with copy-pasteable standalone usage instructions, configuration tables, and troubleshooting. Pick **only** the packages matching your stack:

- **Bundler Layer (Pick ONE):**
  - **Webpack 5 or No Bundler / Plain ESM:** [`@build-once-spa/runtime-base-path`](./packages/runtime-base-path/README.md) — Webpack async bootstrap (`setWebpackPublicPath`), `resolveBasePath`, asset/redirect helpers, packaged `file://` TV fallback, and ES2017 `./legacy` entry.
  - **Vite 4+:** [`@build-once-spa/vite`](./packages/vite-adapter/README.md) — `buildOnceSpaVitePlugin()` (`experimental.renderBuiltUrl` + synchronous `<head>` bootstrap) and `createViteRuntimeBootstrapScript()`. *(Replaces Webpack's async entry split; depends on `runtime-base-path` automatically.)*
- **UI Framework Adapter Layer (Optional — Pick ZERO or ONE):**
  - **React 18+:** [`@build-once-spa/react`](./packages/react-adapter/README.md) — `RuntimeBasePathProvider`, `useRuntimeBasePath()`, `<StaticImg>`, and `getReactRouterBasename()`.
  - **Vue 3:** [`@build-once-spa/vue`](./packages/vue-adapter/README.md) — `createRuntimeBasePathPlugin()`, `useRuntimeBasePath()`, `$assetUrl`/`$basePath`, and `getVueRouterBase()`.
  - **Vanilla JS / Web Components / Svelte / Lit:** *No framework adapter needed* — call `@build-once-spa/runtime-base-path` directly.
- **AWS Hosting & Edge Routing (Standalone — Single Frontend Repo `infra/` OR Shared IaC Repo):**
  - [`@build-once-spa/cdk-spa-preview`](./packages/cdk-spa-preview/README.md) — `BuildOnceSpaConstruct` (private S3 OAC, split CDN cache policies, preview access control, canary routing, Route 53/ACM) and standalone `createViewerRequestFunctionCode()`, deployable via any CI workflow runner (`cdk deploy`).
- **CI/CD Deployment & Multi-Package Publishing (Independent & Opt-In):**
  - **SPA Deployment & Smoke Verification:** [`@build-once-spa/deploy-cli`](./packages/deploy-cli/README.md) — `build-once-spa` CLI (`check-quality`, `stamp`, `plan`, `deploy`, `verify`, `pr-comment`), programmatic API, and reusable `.github/workflows/spa-preview-release.yml`.
  - **Multi-Package npm Library Publishing:** [`@build-once-spa/npm-publisher`](./packages/npm-publisher/README.md) — `build-once-spa-publish` CLI (`plan`, `publish`, `render-npmrc`), topological registry-injectable publishing (`NPM_REGISTRY_URL`), consumer `.npmrc`/dependency sync (`syncConsumerPackageDependencies`), and reusable `.github/workflows/npm-publish.yml`. *(Completely standalone—no SPA hosting or bundler packages required.)*

---

## Publishing & Release Management (Changesets & Injectable Registry)

All **7 packages** under `packages/*` are configured with Changesets (`.changeset/config.json`), explicit `files` whitelists, `exports` maps, and public npm / GitHub Packages metadata—and can also be published topologically to any private or public registry using [`@build-once-spa/npm-publisher`](./packages/npm-publisher/README.md):

```bash
# Record a semantic version bump & changelog entry on a feature branch
npm run changeset

# Validate publish metadata & Changesets integrity locally across all 7 packages (also runs in CI)
npm run release:check

# Bump versions & changelogs locally (or let .github/workflows/release.yml open a Release PR)
npm run version-packages

# Plan or dry-run topological publishing to any injected registry via @build-once-spa/npm-publisher
npx build-once-spa-publish plan --packages-dir packages --scope @build-once-spa --skip-registry-check
```

Trigger **`.github/workflows/release.yml`** manually via `workflow_dispatch` with `registry: npm | github` and `dry_run: true` to verify every package tarball (`npm pack --dry-run`) before publishing, or call **`.github/workflows/npm-publish.yml`** from downstream component repositories (see [`packages/npm-publisher/README.md`](./packages/npm-publisher/README.md#reusable-github-actions-workflow-npm-publishyml)).

---

## License

MIT — see [LICENSE](./LICENSE).
