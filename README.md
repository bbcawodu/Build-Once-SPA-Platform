# Build-Once SPA Platform (React + Vue + AWS CDK)

[![CI](https://github.com/bbcawodu/Build-Once-SPA-Platform/actions/workflows/ci.yml/badge.svg)](https://github.com/bbcawodu/Build-Once-SPA-Platform/actions/workflows/ci.yml)

> **Build-once, deploy-anywhere SPA architecture with isolated per-PR HTTPS previews, subpath-safe deep linking, and immutable release promotion — natively on AWS S3, CloudFront, and Route 53.**

An open-source reference architecture and reusable AWS CDK v2 construct for engineering organizations that cannot rely on third-party SaaS hosting (multi-OEM streaming/Smart TV portals, regulated enterprise VPCs, white-label/multi-tenant SPAs, and biomedical research portals deployed across independent institutional domains and subpaths).

**Want to see it in action without installing anything?** See the **[Visual Walkthrough & Demo Guide (`DEMO.md`)](./DEMO.md)** for verified screenshots covering happy and sad paths, HTTP header captures, `deploy-cli` outputs, and step-by-step demo instructions.

---

## Real-World Problems This Package Solves

Before defining requirements, here are the five concrete operational problems frontend, Smart TV, and enterprise AWS teams hit with standard React/Vue SPA deployments:

1. **Problem 1 — Rebuilding Per Environment Breaks QA-to-Production Parity & Multi-OEM Certification:** Standard Webpack SPAs freeze `PUBLIC_URL` at compile time. Rebuilding separately for `dev`, `stg`, `prd`, and partner subpaths means the bytes QA verified are never byte-for-byte what ship to production—and when Smart TV OEMs (Samsung Tizen, LG WebOS, Hisense VIDAA) approve releases on different days, teams cannot safely pin multiple certified versions side-by-side from one artifact.
2. **Problem 2 — Shared Lower Environments Cause Collisions & "Works on Localhost" Blind Spots:** Without cheap, isolated HTTPS URLs per pull request, engineers overwrite one another on shared `dev`/`stg` buckets and fall back to local dev servers—missing real-device bugs that only appear over deployed HTTPS (Widevine/PlayReady DRM/EME, Smart TV MSE/memory limits, CORS/CSP, and CDN cache behavior).
3. **Problem 3 — Subpath Mounts & Packaged Smart TV Containers Break Deep Links, Lazy Chunks & Static Assets:** Mounting a build under `/previews/pr-142/` breaks relative `./` chunk fetches on nested deep-link refreshes (`/previews/pr-142/items/99`), breaks bare prefix visits (`/previews/pr-142`), and breaks `public/` assets and redirects. Running the same bundle inside a packaged Smart TV container (`file://` on Tizen `.wgt` / WebOS `.ipk`) breaks root-relative `/` paths against the device filesystem and fails on older TV WebViews lacking `globalThis`.
4. **Problem 4 — SaaS Hosting Restrictions & Fragile Hand-Rolled AWS Setups:** Smart TV and regulated AWS organizations cannot route production or pre-release builds through Vercel/Netlify due to enterprise CDN/WAF contracts, legacy TV TLS constraints, and studio DRM/HIPAA data residency—yet DIY S3/CloudFront setups routinely suffer from publicly exposed internal previews, unbounded stale preview folders, stale `index.html` fetching deleted JS chunks, or canary HTML cross-polluting stable CDN cache.
5. **Problem 5 — Edge Routing Changes Cannot Be Verified Before Cloud Deployment:** CloudFront Function rewrites, preview token gates, and canary traffic splits are typically opaque until deployed to AWS, turning simple routing changes into slow deploy-and-pray cycles.

---

## Design Requirements

Each requirement below maps directly to the real-world problems above:

### 1. Build-Once Artifact Immutability *(Solves Problem 1)*
- **Requirement:** Compile a React or Vue Webpack bundle once per commit SHA, stamp a `version.json` provenance manifest (`releaseId`, `commitSha`, `ref`, `builtAt`), and promote those exact bytes across PR previews (`/previews/pr-<N>/`), OEM-pinned releases (`/releases/<tag>/`), and production (`/`) with zero environment-specific rebuilds.
- **What It Solves:** Guarantees byte-for-byte parity between what QA/devices certified and what runs in production, lets asynchronous OEM releases stay pinned to certified paths side-by-side, and allows on-call/QA to verify the exact running SHA on any device via `version.json`.

### 2. Isolated Ephemeral HTTPS PR Previews *(Solves Problem 2 & preview sprawl in Problem 4)*
- **Requirement:** Automatically deploy every pull request to a live, isolated HTTPS URL (`/previews/pr-<number>/`) posted as a sticky comment on the PR, backed by an S3 Lifecycle Rule that automatically expires preview objects and noncurrent versions after 14 days (configurable).
- **What It Solves:** Eliminates shared-staging collisions, enables physical Smart TVs and QA engineers to test real HTTPS PR builds (including DRM/EME and CORS/CSP) in parallel without touching `dev`/`stg`, and prevents forgotten PR folders from accumulating S3 costs.

### 3. Runtime Subpath & Packaged-App Parity *(Solves Problem 3)*
- **Requirement:** Resolve the active mount prefix dynamically at boot (`resolveBasePath()`), configure Webpack's `__webpack_public_path__` before async imports execute (`setWebpackPublicPath()`), normalize static assets and redirects (`resolveStaticAssetUrl()`, `resolveAppRedirectUrl()`), fall back to relative `./` assets and hash redirects on packaged TV protocols (`file:`, `app:`, `widget:`), and ship an ES2017 legacy target (`@build-once-spa/runtime-base-path/legacy`) without assuming `globalThis`.
- **What It Solves:** Ensures one compiled bundle handles hard-refreshed subpath deep links, lazy chunks, unbundled `public/` assets, open-redirect sanitization, legacy Smart TV Chromium 53–70 WebViews, and packaged `.wgt`/`.ipk` containers identically.

### 4. AWS-Native Control, Cache Discipline & Progressive Delivery *(Solves Problem 4)*
- **Requirement:** Keep 100% of storage, TLS, edge routing, and IAM/OIDC deployment inside the organization's AWS account (private versioned S3 + CloudFront OAC + ACM + Route 53), enforce split CDN cache policies (1-year `immutable` hashed assets vs. 60–300s `index.html` and `version.json`), support optional edge access gating on `/previews/*` (IP allowlist, header, cookie, or TV-friendly `?preview_token` cookie bootstrap), and support deterministic percentage canary routing (`0–100%`) with automatic HTML cache-key variance.
- **What It Solves:** Satisfies studio DRM, HIPAA, and enterprise Infosec boundaries without third-party SaaS hosting, prevents stale-HTML/deleted-chunk outages, protects internal previews from public access, and ensures canary and stable users never cross-pollute CDN cache.

### 5. Zero-Install Local Edge Parity & Automated Verification *(Solves Problem 5)*
- **Requirement:** Execute the exact CloudFront Functions JS 2.0 routing, preview gating, and canary split logic locally over HTTP (`npm run dev:edge`), backed by automated unit tests (`npm run test:unit`) and live local-instance HTTP integration tests (`npm run test:integration`).
- **What It Solves:** Lets engineers verify bare-prefix `302`s, subpath deep-link hard refreshes, `403` preview gates, cookie bootstrap flows, and canary splits in milliseconds on `localhost` before deploying a single CDK change to AWS.

---

## Industry Reference Standards

This architecture combines four established industry standards inside an AWS-native account boundary. Below is what each standard defines, where off-the-shelf implementations fall short for Smart TV / enterprise teams, and how this repository implements it:

### 1. Per-PR Preview Workflow & Immutable Rollbacks — [Vercel Preview Deployments](https://vercel.com/docs/deployments/preview-deployments) & [Netlify Deploy Previews](https://docs.netlify.com/site-deploys/deploy-previews/)
- **Standard:** Managed frontend PaaS platforms established the developer-experience benchmark: every pull request gets an isolated, live HTTPS preview URL posted directly on the PR, and every production deployment is an immutable snapshot enabling instant rollback without rebuilding.
- **Why Off-the-Shelf PaaS Doesn't Fit Here:** Using Vercel or Netlify forces traffic and pre-release builds through a third-party edge network, which conflicts with enterprise CDN/WAF/geo-blocking contracts (CloudFront/Akamai), studio DRM/HIPAA data-residency boundaries, legacy Smart TV TLS requirements, and AWS-native procurement rules.
- **How This Repo Implements It:** `.github/workflows/spa-preview-release.yml` and `BuildOnceSpaConstruct` reproduce the full preview and rollback model natively on private S3 + CloudFront + GitHub Actions OIDC—posting a sticky PR comment with `/previews/pr-<N>/` and `version.json`, auto-expiring previews after 14 days via S3 lifecycle rules, and keeping immutable `/releases/<tag>/` snapshots for instant rollback.

### 2. Build-Once Artifact Promotion — [The Twelve-Factor App (Factor V: Build, Release, Run)](https://12factor.net/build-release-run)
- **Standard:** Strictly separate the **build** stage (compiling code and dependencies into a single immutable artifact), the **release** stage (pairing that exact artifact with environment/mount configuration), and the **run** stage (serving it). Never recompile an artifact between QA sign-off and production promotion.
- **Where Standard SPA Tooling Breaks It:** Conventional React/Vue Webpack setups bake `PUBLIC_URL` and environment paths into the bundle during `npm run build`, forcing separate compilations for `dev`, `stg`, `prd`, and partner subpaths.
- **How This Repo Implements It:** CI compiles `./dist` once per commit SHA, stamps `version.json` (`releaseId`, `commitSha`, `ref`, `builtAt`), uploads a single artifact (`actions/upload-artifact`), and promotes those exact bytes across `/previews/pr-<N>/`, `/releases/<releaseId>/`, and `/` with zero rebuilds.

### 3. Runtime Asset Base-Path Resolution — [Webpack Runtime Public Path (`__webpack_public_path__`)](https://webpack.js.org/guides/public-path/#on-the-fly)
- **Standard:** Webpack supports overriding its chunk base URL at runtime via the free variable `__webpack_public_path__` (`__webpack_require__.p`) instead of freezing `output.publicPath` at build time—provided the assignment runs before any static imports or dynamic chunks evaluate.
- **Where Raw Webpack Usage Falls Short:** Setting `__webpack_public_path__` alone does not prevent hoisted ES imports from firing too early, nor does it handle React/Vue Router `basename`, unbundled `public/` assets, full-page redirects, open-redirect sanitization, legacy TV WebViews missing `globalThis`, or packaged `file://` TV containers.
- **How This Repo Implements It:** `@build-once-spa/runtime-base-path` enforces the async entry bootstrap pattern (`setWebpackPublicPath()` before `import('./bootstrap')`), deterministic `resolveBasePath()` precedence, `resolveStaticAssetUrl()` / `resolveAppRedirectUrl()`, packaged `file://`/`app://` `./` fallback, a legacy ES2017 build target (`tsconfig.legacy.json`), and framework adapters (`@build-once-spa/react`, `@build-once-spa/vue`).

### 4. Edge SPA Routing & Immutable HTTP Caching — [AWS CloudFront OAC + CloudFront Functions](https://docs.aws.amazon.com/AmazonCloudFront/latest/DeveloperGuide/cloudfront-functions.html) & [RFC 8246 (`Cache-Control: immutable`)](https://www.rfc-editor.org/rfc/rfc8246)
- **Standard:** Serve static SPAs from a private S3 bucket locked down via CloudFront Origin Access Control (OAC), run sub-millisecond viewer-request URI rewrites in CloudFront Functions (JS 2.0) rather than heavier origin/Lambda@Edge hops, and pair `Cache-Control: public, max-age=31536000, immutable` (RFC 8246) on content-hashed assets with short, revalidated TTLs on mutable HTML entrypoints.
- **Where Default AWS SPA Templates Fall Short:** Generic S3/CloudFront SPA templates assume a single root `/` mount (rewriting every `404` to `/index.html`), break subpath deep links and bare prefixes (`/previews/pr-142`), and omit edge preview access control and cache-safe canary splitting.
- **How This Repo Implements It:** `BuildOnceSpaConstruct` (`packages/cdk-spa-preview`) provisions private versioned S3 (`BLOCK_ALL`, OAC, `enforceSSL`), split `ImmutableAssetCachePolicy` vs. `HtmlEntryCachePolicy`, a JS 2.0 Viewer-Request Function (`viewerRequestSource.ts`) with subpath-scoped deep-link rewrites, bare-prefix `302`s, optional preview gating, and cache-key-varied canary routing—all executable locally via `tools/local-edge-server/server.mjs`.

---

## Engineering Concerns & Fixes

Standard React/Vue Webpack SPAs bake `PUBLIC_URL` (or `base`) into bundles at **compile time** and rely on root-only S3/CloudFront error rewrites. At multi-OEM Smart TV and enterprise scale, six concrete failure modes emerge—each directly addressed in this repository:

### 1. Compile-Time `PUBLIC_URL` Breaks Artifact Immutability & Multi-OEM Parity
- **Concern:** Rebuilding separately for `dev`, `stg`, `prd`, and partner subpaths violates Twelve-Factor Factor V: the exact bytes QA certified on a TV device are not byte-for-byte what ship to production, and asynchronous OEM approvals (e.g., Hisense, Tizen, and WebOS certifying different releases on different days) force teams to juggle divergent builds.
- **Fix:** CI builds **once** per commit SHA (`.github/workflows/spa-preview-release.yml`), stamps a `version.json` provenance manifest, and promotes that exact artifact unchanged to `/previews/pr-<N>/`, `/releases/<tag>/`, and `/`. At boot, `resolveBasePath()` (`packages/runtime-base-path/src/resolveBasePath.ts`) dynamically detects the active mount prefix using deterministic precedence (`override` > `window.__BUILD_ONCE_BASE_PATH__` > `<meta name="app-base-path">` > `mountPatterns` > `defaultBasePath`).

### 2. Subpath Deep Links, Lazy Chunks & Bare Prefixes Break Relative Loading
- **Concern:** Three failure modes hit SPAs mounted under subpaths such as `/previews/pr-142`:
  1. Hard-refreshing `/previews/pr-142/items/99` causes relative `./assets/chunk.js` requests to resolve against `/previews/pr-142/items/` (`404`).
  2. Visiting bare `/previews/pr-142` (no trailing slash) resolves `./assets/...` against `/previews/` (`404`).
  3. Global CloudFront custom error pages rewrite every `404` to root `/index.html`, loading the production app instead of the PR preview.
- **Fix:**
  - Both Webpack examples (`examples/react-webpack/src/index.ts`, `examples/vue-webpack/src/index.ts`) call `setWebpackPublicPath()` synchronously **before** dynamically running `import('./bootstrap')`, ensuring every code-split chunk fetches from `/previews/pr-142/`.
  - The CloudFront Viewer-Request Function (`packages/cdk-spa-preview/src/viewerRequestSource.ts`) redirects bare mounts (`/previews/pr-142` -> `302 /previews/pr-142/`), passes static files with extensions straight through to S3, and rewrites extensionless subpath deep links to `/<root>/<id>/index.html` while keeping root `/` rewrites isolated to `/index.html`.
  - React Router (`getReactRouterBasename()`) and Vue Router (`getVueRouterBase()`) mount directly on the resolved prefix.

### 3. Unbundled Assets, Open Redirects & Packaged Smart TV Containers (`file://`)
- **Concern:** Static files in `public/` and full-page redirects (`/login`, `/session-expired`) bypass Webpack's chunk loader and `404` on subpath mounts. In packaged Smart TV containers (Samsung Tizen `.wgt`, LG WebOS `.ipk` running on `file://` or `app://`), root-relative `/images/logo.svg` points to the TV's root filesystem instead of the app bundle, and legacy TV WebViews (Chromium 53–70) lack `globalThis` and modern ES2022 syntax.
- **Fix:**
  - `resolveStaticAssetUrl()` and `resolveAppRedirectUrl()` (`packages/runtime-base-path/src/assetUrl.ts`) idempotently prefix local assets while leaving external URLs (`https://`, `data:`, `//`) untouched, and `normalizeBasePath()` rejects scheme-qualified and protocol-relative (`//evil.example`) inputs to prevent open redirects.
  - `isPackagedAppRuntime()` detects `file:`, `app:`, `widget:`, and `capacitor:` protocols and automatically falls back to relative `./` for Webpack `publicPath` and static assets, and hash routes (`#/...`) for internal redirects.
  - `getSafeRuntimeGlobal()` avoids assuming `globalThis`, and `@build-once-spa/runtime-base-path/legacy` (`tsconfig.legacy.json`) provides an ES2017 build target for older TV engines.

### 4. Shared-Staging Collisions, Preview Cost Sprawl & Internal Access Exposure
- **Concern:** Without isolated per-PR previews, engineers overwrite shared `dev`/`stg` environments and fall back to *"works on localhost"* verification (which hides HTTPS-only Widevine/PlayReady DRM flows, TV memory/MSE pressure, and CORS/CSP bugs). Conversely, naively uploading every PR to S3 leaks pre-release builds publicly and leaves stale folders accumulating forever.
- **Fix:**
  - `.github/workflows/spa-preview-release.yml` publishes every PR to `/previews/pr-<N>/` and maintains a sticky PR comment with the live HTTPS preview and `version.json` URLs.
  - `BuildOnceSpaConstruct` configures an S3 Lifecycle Rule expiring `previews/` objects and noncurrent versions after 14 days (`previewRetentionDays`).
  - Optional `previewAccessControl` gates `/previews/*` at CloudFront edge (`403` + `cache-control: no-store` for unauthorized requests) while allowing QA labs via IP allowlist, `x-preview-token` header, cookie, or TV-friendly `?preview_token=<token>` bootstrap (`HttpOnly; Secure; SameSite=Lax` cookie + `302` stripping the token)—without blocking public `/` or `/releases/*`.

### 5. CDN Cache Poisoning, Stale Entrypoints & Canary Cross-Pollination
- **Concern:** Uniform CDN TTLs either cache `index.html` too long (serving stale HTML that requests deleted chunks after a release) or under-cache hashed JS/CSS (hurting TV startup latency and origin cost). Adding percentage canary routing without cache-key variance lets CloudFront cache a canary `index.html` and serve it to stable users.
- **Fix:**
  - `BuildOnceSpaConstruct` enforces split CDN cache policies: long-lived caching (`max-age=31536000, immutable` per RFC 8246) for content-hashed assets vs. short TTLs (`60–300s`) for `index.html`, `*/index.html`, and `version.json`, paired with targeted entrypoint invalidations.
  - When `canary` routing is enabled (`0–100%` deterministic FNV-1a viewer-IP split + `spa_release_channel` cookie + `?release=canary|stable` override), the construct automatically varies `HtmlEntryCachePolicy` by the canary cookie and query parameter so canary and stable entrypoints never cross-pollute CDN cache.

### 6. Why AWS-Native Instead of Third-Party SaaS Hosts (Vercel / Netlify)
- **Concern:** Managed SaaS hosts provide excellent PR previews for standard web apps, but Smart TV and regulated enterprise AWS organizations frequently cannot adopt them due to enterprise CDN/WAF/geo-blocking contracts (CloudFront/Akamai), legacy TV TLS cipher requirements, studio DRM / HIPAA / Infosec data-residency boundaries prohibiting third-party edge clouds, and per-seat/per-bandwidth SaaS pricing.
- **Fix:** Every resource stays inside the organization's own AWS account using private versioned S3 (`BLOCK_ALL`, `S3_MANAGED`, `enforceSSL: true`), CloudFront OAC, ACM, Route 53, and GitHub Actions OIDC—keeping hundreds of ephemeral PR previews to pennies per month.

### Package Responsibilities

| Layer | Package | Responsibility |
| :--- | :--- | :--- |
| **Core Runtime** | `@build-once-spa/runtime-base-path` | Dynamically resolves the active mount prefix at boot (`resolveBasePath`), sets Webpack's `__webpack_public_path__` before async chunks load, and normalizes static asset, external script, and auth redirect URLs. |
| **React Adapter** | `@build-once-spa/react` | Exposes `RuntimeBasePathProvider`, `useRuntimeBasePath()`, and router `basename` integration for React + React Router. |
| **Vue 3 Adapter** | `@build-once-spa/vue` | Exposes a Vue 3 plugin (`createRuntimeBasePathPlugin`), `useRuntimeBasePath()` composable, and Vue Router base-path helper. |
| **AWS CDK v2 Construct** | `@build-once-spa/cdk-spa-preview` | Provisions a versioned S3 bucket (OAC), CloudFront distribution with split CDN cache policies (1-year immutable hashed assets vs. short-TTL `index.html`), subpath-aware SPA deep-link routing via a CloudFront Function, optional Route 53 + ACM custom domain, and 14-day S3 lifecycle cleanup for ephemeral `previews/` prefixes. |
| **CI/CD & Quality CLI** | `@build-once-spa/deploy-cli` | CI-agnostic CLI & library (`stamp`, `plan`, `deploy`, `verify`, `pr-comment`, `check-quality`) that enforces `version.json` provenance, split-cache S3/CloudFront promotion, live post-deploy smoke verification, and PR quality contracts across GitHub Actions, GitLab CI, CodeBuild, or local terminals. |
| **Reusable GitHub Workflow** | `.github/workflows/spa-preview-release.yml` (`workflow_call`) | Thin reusable GitHub Actions orchestrator delegating all deploy and verification logic to `@build-once-spa/deploy-cli` so consuming repos adopt the full pipeline in ~12 lines of YAML. |

---

## Architecture Overview

```mermaid
flowchart TD
    CI["Reusable workflow_call / Any CI -> @build-once-spa/deploy-cli (check-quality, build once, stamp version.json)"]

    subgraph S3["Private Versioned S3 Bucket (OAC Only)"]
        PR["/previews/pr-142/ (14-day S3 lifecycle, 30m asset cache, 60s HTML)"]
        REL["/releases/v2.4.0-sha/ (immutable 1-yr asset cache, 300s HTML)"]
        ROOT["/ Root Production Mount (promoted immutable copy)"]
    end

    subgraph CF["CloudFront Edge (OAC + ACM + Route 53)"]
        GATE["Viewer-Request Function: Preview Access Gate (IP / Token / Cookie)"]
        ROUTE["Subpath Deep-Link Router (/previews/pr-142/deep -> /previews/pr-142/index.html)"]
        CANARY["Canary Traffic Splitter (0-100% deterministic / cookie / ?release=canary)"]
    end

    VERIFY["@build-once-spa/deploy-cli verify (SHA parity + 302 bare redirect + deep-link 200 HTML)"]

    subgraph CLIENT["Browser & Smart TV Runtime Boot"]
        BOOT["1. resolveBasePath + Packaged TV file:// Fallback"]
        WP["2. setWebpackPublicPath() before dynamic import('./bootstrap')"]
        ROUTER["3. React Router basename / Vue Router createWebHistory(base)"]
        ASSETS["4. Static Asset & Redirect URL Normalization"]
    end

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
└── check-publish-readiness.mjs # Verifies Changesets config & publish metadata across all packages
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
# Run everything (27 unit tests + 5 live HTTP & headless Chromium integration tests)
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

### Production Features Mapped to Targeted Problems

- **Hybrid Packaged-App Fallback (`isPackagedAppRuntime`) *(Targets TV-P1)*:** Automatically detects `file:`, `app:`, `widget:`, and `capacitor:` protocols in `packages/runtime-base-path`, switching Webpack `publicPath` and `resolveStaticAssetUrl()` to relative `./` paths and switching `resolveAppRedirectUrl()` to hash routes (`#/route`) while preserving hosted HTTPS subpath behavior unchanged.
- **Legacy TV Engine Support (`@build-once-spa/runtime-base-path/legacy`) *(Targets TV-P2)*:** Uses `getSafeRuntimeGlobal()` (`globalThis` -> `window` -> `self` -> `{}`) instead of assuming `globalThis` exists, and builds a dedicated ES2017 output via `tsconfig.legacy.json` alongside the modern ES2022 bundle so boot logic executes reliably on Chromium 53–70 Smart TV WebViews.
- **Internal Preview Access Control (`previewAccessControl`) *(Targets TV-P3)*:** Gates `/previews/*` at CloudFront edge (`403` + `cache-control: no-store` for unauthorized traffic) while leaving public `/` and `/releases/*` untouched. Supports QA lab IP allowlists, `x-preview-token` headers, cookies, and a TV-friendly one-time query bootstrap (`?preview_token=<token>` -> sets an `HttpOnly; Secure; SameSite=Lax; Path=/previews` cookie and immediately strips the token via `302`).
- **Deterministic Canary / Progressive Edge Rollouts (`canary`) *(Targets TV-P4)*:** Splits root `/` traffic (`0–100%`) deterministically by viewer IP (FNV-1a) inside the CloudFront Function with sticky `spa_release_channel=canary|stable` cookies, deterministic QA `?release=canary|stable` overrides, and automatic CloudFront `HtmlEntryCachePolicy` cookie/query-string cache-key variance so canary and stable builds never cross-pollute CDN cache.

---

## Consuming the CI/CD & Quality Contract

All deployment and quality-gate logic is abstracted into **`@build-once-spa/deploy-cli`** so it is versioned, unit-tested, and CI-provider-agnostic.

### Option A — GitHub Actions Reusable Workflow (`workflow_call`)

Consuming React or Vue repositories adopt the entire build-once, PR preview, smoke verification, and release promotion pipeline in ~15 lines of YAML:

```yaml
name: SPA Preview & Release
on:
  pull_request:
  push:
    branches: [main]

jobs:
  spa:
    uses: bbcawodu/Build-Once-SPA-Platform/.github/workflows/spa-preview-release.yml@main
    with:
      app_name: my-portal
      build_command: npm run build
      dist_dir: dist
      spa_bucket_name: ${{ vars.SPA_BUCKET_NAME }}
      cloudfront_distribution_id: ${{ vars.CLOUDFRONT_DISTRIBUTION_ID }}
      spa_site_url: ${{ vars.SPA_SITE_URL }}
    secrets: inherit
```

### Option B — Any CI System or Local Terminal (`@build-once-spa/deploy-cli`)

Teams on GitLab CI, AWS CodeBuild, Jenkins, or local release scripts invoke the exact same commands directly:

```bash
# 1. Enforce repo PR quality contract
node packages/deploy-cli/bin/cli.mjs check-quality --root .

# 2. Stamp version.json provenance manifest into compiled dist/
node packages/deploy-cli/bin/cli.mjs stamp --dist dist --sha "$GIT_SHA" --ref main

# 3. Preview exact AWS S3 + CloudFront commands without credentials (--dry-run / plan)
node packages/deploy-cli/bin/cli.mjs plan \
  --mode preview --dist dist --bucket my-bucket --pr 142 --site-url https://portal.example.com

# 4. Run live HTTP + optional headless Chromium smoke verification against CloudFront OR localhost
node packages/deploy-cli/bin/cli.mjs verify \
  --url http://127.0.0.1:4173/previews/pr-142/ --expected-sha 1111aaaa \
  --browser --expect-selector "#diagnostics" --expect-text "/previews/pr-142"
```

---

## Vite Integration (`@build-once-spa/vite`)

For Vite-based React or Vue apps, drop `buildOnceSpaVitePlugin()` into `vite.config.ts`:

```ts
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { buildOnceSpaVitePlugin } from '@build-once-spa/vite';

export default defineConfig({
  plugins: [react(), buildOnceSpaVitePlugin()],
});
```

What the plugin configures automatically:
- Sets `base: './'` and wires `experimental.renderBuiltUrl` so dynamic JS chunks/assets resolve at runtime via `window.__BUILD_ONCE_RESOLVE_ASSET__`, while CSS `url(...)` stays relative to the stylesheet directory.
- Injects a tiny ES5/ES2017-safe synchronous script at the top of `<head>` (`head-prepend`) that resolves `window.__BUILD_ONCE_BASE_PATH__`, injects `<base href="<resolvedBasePath>/">` for hosted HTTP/HTTPS deep links, and automatically falls back to `./` without `<base href="/">` on packaged Smart TV (`file://`) containers.

---

## Publishing & Release Management (Changesets)

All six packages under `packages/*` are configured with Changesets (`.changeset/config.json`), explicit `files` whitelists, `exports` maps, and public npm / GitHub Packages metadata:

```bash
# Record a semantic version bump & changelog entry on a feature branch
npm run changeset

# Validate publish metadata & Changesets integrity locally (also runs in CI)
npm run release:check

# Bump versions & changelogs locally (or let .github/workflows/release.yml open a Release PR)
npm run version-packages
```

Trigger **`.github/workflows/release.yml`** manually via `workflow_dispatch` with `registry: npm | github` and `dry_run: true` to verify every package tarball (`npm pack --dry-run`) before publishing.

---

## License

MIT — see [LICENSE](./LICENSE).
