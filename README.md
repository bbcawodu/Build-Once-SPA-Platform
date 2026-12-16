<div align="center">

# Build-Once SPA Platform

**Build-once, deploy-anywhere SPA platform for general constrained-app parity—spanning Smart TVs, Healthcare/HIPAA portals, embedded kiosks, and regulated enterprise AWS**

[![CI](https://github.com/build-once-spa/Build-Once-SPA-Platform/actions/workflows/ci.yml/badge.svg)](https://github.com/build-once-spa/Build-Once-SPA-Platform/actions/workflows/ci.yml)
[![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg)](./LICENSE)
[![Node >= 22.18](https://img.shields.io/badge/Node-%3E%3D22.18-339933.svg?logo=node.js&logoColor=white)](https://nodejs.org/)
[![TypeScript Strict](https://img.shields.io/badge/TypeScript-Strict-3178C6.svg?logo=typescript&logoColor=white)](https://www.typescriptlang.org/)
[![Packages: 7](https://img.shields.io/badge/Packages-7%20%40build--once--spa%2F*-0ea5e9.svg)](#2-packages--drop-in-guide)
[![Tests: 111 Passing](https://img.shields.io/badge/Tests-109%20Unit%2FInt%20%2B%202%20CDK-22c55e.svg)](#4-quick-start--local-verification)
[![Coverage Gate](https://img.shields.io/badge/Coverage-96.9%25%20L%20%7C%2088.6%25%20B%20%7C%2092.3%25%20F-10b981.svg)](#4-quick-start--local-verification)

**Jump to:** &nbsp; [**🧭 Codebase Tour →**](./CODEBASE_TOUR.md) &nbsp;·&nbsp; [**🎬 Visual Demo →**](./DEMO.md) &nbsp;·&nbsp; [**📦 Packages →**](#2-packages--drop-in-guide) &nbsp;·&nbsp; [**🏗️ Architecture →**](#3-architecture-overview) &nbsp;·&nbsp; [**🔒 Security Policy →**](./SECURITY.md) &nbsp;·&nbsp; [**🤝 Contributing →**](./CONTRIBUTING.md)

</div>

> [!TIP]
> **General constrained-app parity — adopt only what you need.** Compile a single immutable SPA artifact once and promote it identically across restricted runtimes, subpath mounts, and zero-SaaS AWS accounts—from **Smart TV / embedded apps** (Tizen `.wgt`, webOS `.ipk`, legacy Chromium) to **Healthcare / HIPAA clinical portals** (private AWS residency, reverse-proxy EHR subpaths, SHA-pinned audit trails). See **[`DEMO.md`](./DEMO.md)** for verified screenshots, HTTP captures, and CLI outputs.
>
> **Plain-Language Key Terms:** **Build-Once Artifact Promotion** = build your frontend once per Git commit and ship that exact tested zip to PR previews, staging, and production instead of rebuilding per environment · **Runtime Base-Path** = figuring out whether the app lives at `/` or `/previews/pr-42/` at page load instead of hardcoding it at compile time · **Cloud-Agnostic Host Contract (`SpaHostingSpec`)** = vendor-neutral hosting/lifecycle policy (Object Store + Edge Router + Preview Gate) mapped to AWS CDK, GCP, Cloudflare, Heroku, or GitHub Pages via thin native adapters · **CloudFront OAC** = AWS CDN access control keeping S3 100% private while serving public/gated HTTPS traffic.

<details>
<summary><b>Table of Contents</b></summary>

- [1. Real-World Problem Cases, Solutions & Monthly Cost Breakdown](#1-real-world-problem-cases-solutions--monthly-cost-breakdown)
- [2. Packages & Drop-In Guide](#2-packages--drop-in-guide)
- [3. Architecture Overview](#3-architecture-overview)
- [4. Quick Start & Local Verification](#4-quick-start--local-verification)
- [5. Repository Layout](#5-repository-layout)
- [License](#license)

</details>

<details>
<summary><b>Constrained-App Parity Matrix: Smart TV vs. Healthcare Applications</b></summary>

| Constraint Dimension | Smart TV & Embedded Clients | Healthcare & Regulated Clinical Apps | Platform Primitive Solving Both |
| :--- | :--- | :--- | :--- |
| **Runtime & Container** | Packaged `file://` containers (Tizen `.wgt` / webOS `.ipk`), legacy Chromium 53–70 lacking `globalThis`, low-RAM SoCs | Locked-down hospital workstations, clinical kiosks, embedded EHR WebViews, reverse-proxy hospital subpaths (`/ehr/portal/`) | `@build-once-spa/runtime-base-path` (`./legacy` ES2017, `file://` + `#/` fallback) + `@build-once-spa/vite` / `react` / `vue` |
| **Data Residency & Hosting** | Studio DRM/EME contracts, regional WAF/geo-blocking, custom TLS ciphers; SaaS hosts (Vercel/Netlify) blocked | HIPAA / PHI compliance & BAA boundaries; zero third-party SaaS hosting allowed; strict preview access control | `@build-once-spa/cdk-spa-preview` (private versioned S3 `BLOCK_ALL`, CloudFront OAC, `403` preview gate, 14-day expiry) |
| **Release Parity & Auditability** | Identical bits from PR preview → QA TV → OEM-pinned `/releases/<tag>/` without rebuilding | Validated build-once promotion across dev → clinical UAT → prod with SHA-pinned `version.json` audit trails & instant rollback | `@build-once-spa/cdk-spa-preview` + `@build-once-spa/deploy-cli` (`stamp`, `verify --browser`, deterministic canary split) |
| **Supply-Chain & Registry Control** | Private internal SDKs & component packages across Verdaccio / GitHub Packages / AWS CodeArtifact | Air-gapped or VPC-bound enterprise artifact registries (AWS CodeArtifact / Artifactory) with strict manifest & dependency hygiene | `@build-once-spa/npm-publisher` + `CodeArtifactRegistryConstruct` |

</details>

---

## 1. Real-World Problem Cases, Solutions & Monthly Cost Breakdown

Every package in this monorepo exists to eliminate a concrete, expensive operational failure mode seen in production Smart TV, streaming, and regulated healthcare/enterprise SPA deployments.

### Problem 1 — Rebuilding Per Environment Breaks Release Parity, Subpath Deep Links & Legacy Boot
- **Real-World Case (Smart TV & Regulated Healthcare):**
  - *Smart TV Release Regression:* A streaming team validates `build-qa` on Samsung Tizen (`file://` `.wgt`) and LG webOS (`file://` `.ipk`), then rebuilds with `PUBLIC_URL=https://tv.prod.example.com/` for production. A silent bundler difference or missing polyfill slips into the prod bundle, crashing Chromium 53–70 WebViews that lack `globalThis` and breaking nested deep links (`/previews/pr-142/items/99`).
  - *Healthcare / HIPAA Clinical Portal:* A hospital patient-intake SPA must mount under a reverse-proxied EHR subpath (`/ehr/intake/`) in UAT and `/` in production. Rebuilding per environment invalidates QA/compliance sign-off because production bits are no longer the exact SHA-verified bytes tested in UAT.
- **How `Build-Once-SPA-Platform` Directly Solves It:**
  - Compiles **one immutable artifact per Git commit SHA** ([Twelve-Factor Factor V](https://12factor.net/build-release-run)), resolves the mount prefix dynamically at boot (`override` > `window.__BUILD_ONCE_BASE_PATH__` > `<meta>` > `mountPatterns` > `'/'`), sanitizes open redirects (`//evil.example`), falls back to `./` and `#/` on `file://` containers, and ships an ES2017 `./legacy` build.
- **Drop-In Packages *(works on AWS, Akamai, Nginx, Cloudflare, hospital reverse proxies, or packaged TVs)*:**
  - **Pick 1 bundler:** [`@build-once-spa/runtime-base-path`](./packages/runtime-base-path/README.md) *(Webpack / Plain JS / ES2017 `./legacy`)* **OR** [`@build-once-spa/vite`](./packages/vite-adapter/README.md) *(Vite 4+ `experimental.renderBuiltUrl` + `<head>` bootstrap)*.
  - **Optional UI adapter *(pick 0 or 1)*:** [`@build-once-spa/react`](./packages/react-adapter/README.md) *(React Router + `<StaticImg>`)* **OR** [`@build-once-spa/vue`](./packages/vue-adapter/README.md) *(Vue Router + `$assetUrl`)* **OR** *none for plain JS / Web Components*.

### Problem 2 — Shared Lower Environments Collide, Previews Leak & Third-Party SaaS Hosts Are Blocked
- **Real-World Case:**
  - *4-Team Staging Bottleneck:* Engineers overwrite one shared `dev` / `stg` S3 bucket every afternoon, blocking QA sign-off and hiding HTTPS-only bugs (DRM/EME licenses on Smart TVs; WebAuthn, OAuth callbacks, and strict CSP/CORS in healthcare portals).
  - *Compliance & BAA Block:* Vercel Pro/Enterprise (`$20–$200+/seat/mo` + enterprise SSO/BAA contracts) or Netlify cannot host studio-DRM pre-release apps or HIPAA/PHI portals that must keep 100% of storage, TLS, WAF, and access logs inside the company's own AWS account.
- **How `Build-Once-SPA-Platform` Directly Solves It:**
  - Provisions **100% AWS-account-resident per-PR HTTPS previews** (`/previews/pr-142/`) on private versioned S3 (`BLOCK_ALL`) + CloudFront OAC + JS 2.0 CloudFront Functions (`302` bare-prefix normalization, `403 no-store` preview gate, remote-control-friendly `?preview_token` cookie bootstrap, `X-Robots-Tag: noindex`, and 14-day S3 lifecycle auto-expiry so preview storage never grows unbounded).
- **Drop-In Package:** [`@build-once-spa/cdk-spa-preview`](./packages/cdk-spa-preview/README.md) (`BuildOnceSpaConstruct`, `CodeArtifactRegistryConstruct`, or standalone `createViewerRequestFunctionCode()`).

### Problem 3 — Stale `index.html`, Deleted-Chunk Outages & Canary Cache Poisoning
- **Real-World Case:**
  - *Mid-Deploy Chunk 404 Storm:* A team uploads a new SPA build to S3 with uniform CDN TTLs. Cached `index.html` keeps requesting deleted `chunk-a1b2.js` files, white-screening active living-room TVs and clinical workstations. Worse, pushing a risky release to 100% of users simultaneously—or naively splitting canary traffic without varying CloudFront cache keys—serves broken canary HTML to stable users.
- **How `Build-Once-SPA-Platform` Directly Solves It:**
  - Enforces [RFC 8246](https://www.rfc-editor.org/rfc/rfc8246) split caching (`max-age=31536000, immutable` for hashed assets vs. `60–300s, must-revalidate` for `index.html` and `version.json`), deterministic `0–100%` IP/cookie/`?release=canary` root splitting with isolated CloudFront `HtmlEntryCachePolicy` keys, and instant zero-rebuild rollbacks via immutable `/releases/<tag>/` prefixes.
- **Drop-In Packages:** [`@build-once-spa/cdk-spa-preview`](./packages/cdk-spa-preview/README.md) + [`@build-once-spa/deploy-cli`](./packages/deploy-cli/README.md).

### Problem 4 — Opaque CI Pipelines, Unverified Deploys & Cross-Repo RFC Drift
- **Real-World Case:**
  - *"Green CI, Broken Preview" & Eroding Standards:* Bash scripts buried inside GitHub Actions YAML cannot be tested locally, miss stale SHA rollouts, and let coding standards (`any` leaks, wildcard IAM, missing error handling) quietly regress as teams rotate across repositories.
- **How `Build-Once-SPA-Platform` Directly Solves It:**
  - Ships a zero-dependency, CI-agnostic CLI (`stamp`, `stamp-static`, `plan`, `deploy`, `verify --browser`, `lint`, `coverage-gate`, `check-quality`, and injectable `rfc-score` syncing pinned `rules/rfc-manifest.json` releases with `0–100` PR scorecards & SARIF inline annotations) plus a zero-install local CloudFront + S3 edge simulator (`npm run dev:edge`).
- **Drop-In Package:** [`@build-once-spa/deploy-cli`](./packages/deploy-cli/README.md).

### Problem 5 — Hardcoded npm Registries, Out-of-Order Multi-Package Publishes & Supply-Chain Drift
- **Real-World Case:**
  - *Broken Monorepo Publishing:* Publishing 14+ shared component packages manually fails when a leaf package has not finished publishing before a dependent package, breaks CI retries when a version already exists, risks leaking `.npmrc` auth tokens into Git, and locks teams into a single registry instead of switching cleanly across `npmjs.org`, GitHub Packages, local Verdaccio, Artifactory, or VPC-isolated **AWS CodeArtifact**.
- **How `Build-Once-SPA-Platform` Directly Solves It:**
  - Topologically sorts workspaces (with cycle detection), validates built `dist/` outputs, skips already-published versions idempotently, emits secret-free `${ENV_VAR}` `.npmrc` configs, and pairs optionally with least-privilege AWS CodeArtifact IaC (`CodeArtifactRegistryConstruct`).
- **Drop-In Package:** [`@build-once-spa/npm-publisher`](./packages/npm-publisher/README.md).

### Monthly Infrastructure & Tooling Cost Breakdown (Real Numbers)

Compare typical 10-engineer team costs (50 PR previews/month, ~100 GB/month CDN egress, private preview gating, CI compliance scoring):

- **Managed PaaS Pro / Enterprise (e.g., Vercel Pro / Enterprise + Add-On Security / BAA):**
  - **Seats & Previews:** `$200/mo` (10 seats × `$20/seat` Pro) up to **`$2,000–$5,000+/mo`** for Enterprise SSO, HIPAA BAA, custom WAF, and dedicated IP/VPC controls.
  - **Compliance Blocker:** Frequently rejected outright by studio DRM contracts or healthcare security teams requiring 100% AWS account residency.
- **Naive DIY AWS Setup (NAT Gateways + Lambda@Edge + Unexpired S3 Previews):**
  - **2 NAT Gateways (unnecessary for static SPAs):** `~$65–$90/mo` idle fixed cost.
  - **Lambda@Edge on every HTML hit + unbounded S3 preview growth:** `~$15–$40/mo` and rising every sprint.
  - **Total:** **`~$80–$130+/mo`** before engineering maintenance time.
- **`Build-Once-SPA-Platform` — AWS-Native Serverless Mode (`BuildOnceSpaConstruct`):**
  - **CloudFront CDN (1 TB/mo always-free tier):** `$0.00/mo` (then `$0.085/GB` above 1 TB).
  - **CloudFront Functions JS 2.0 (2M invocations/mo always-free tier):** `$0.00/mo` (then `$0.10` per 1M invocations — ~1/6th Lambda@Edge).
  - **Private Versioned S3 + 14-Day Lifecycle Expiry (~2–5 GB active artifacts):** `~$0.05–$0.15/mo`.
  - **Optional Route 53 Hosted Zone + ACM TLS Certificate:** `$0.50/mo` (ACM public TLS cert is `$0.00`).
  - **NAT Gateways:** `$0.00/mo` (zero NAT Gateways provisioned).
  - **`@build-once-spa/deploy-cli` (`rfc-score` + GitHub Models advisory + SARIF) & `@build-once-spa/npm-publisher`:** `$0.00/mo` (MIT open source).
  - **Total AWS-Native Production + Unlimited PR Previews:** **`$0.05 – $1.50/month`** (under AWS free tiers; `~$5–$15/month` at heavy multi-TB traffic) — a **>95% cost reduction** with 100% AWS data residency.
- **`Build-Once-SPA-Platform` — Static Host Mode (`stamp-static --platform github-pages` / Cloudflare Pages):**
  - **Total:** **`$0.00/month`** for public repos and open-source workbenches using the exact same build-once artifact.

<details>
<summary><b>Engineering Trade-Offs: Why AWS-Native vs. Vercel/Netlify & Why CloudFront Functions vs. Lambda@Edge?</b></summary>

- **Why AWS-Native instead of Vercel/Netlify:** Constrained applications—especially **Smart TV streaming platforms** (studio DRM/EME, enterprise CDN/WAF/geo-blocking contracts, legacy TV TLS cipher suites) and **Healthcare / HIPAA systems** (BAA data residency, private S3 encryption/access logs, VPC/IP-restricted clinical previews)—frequently cannot route builds or traffic through third-party edge SaaS clouds. Private S3 + CloudFront OAC keeps 100% of assets and audit logs inside your AWS account for pennies per month.
- **Why CloudFront Functions (JS 2.0) instead of Lambda@Edge:** URI rewrites, bare-prefix `302`s, token cookie bootstrap, and FNV-1a canary hashing require zero network I/O. CloudFront Functions run at sub-millisecond latency with zero cold starts at ~1/6th the cost of Lambda@Edge—and run identically locally via `tools/local-edge-server/server.mjs`.

</details>

---

## 2. Packages & Drop-In Guide

Each package owns one focused responsibility and includes its own standalone **`README.md`** (install, API/CLI, config) and **`DEMO.md`** (happy & sad-path walkthrough):

| Package | Problem Solved | When to Install *(Pick Only What You Need)* | Docs & Walkthrough |
| :--- | :--- | :--- | :--- |
| **`@build-once-spa/runtime-base-path`** | Problem 1 | **Webpack 5, Plain JS, Web Components, Smart TVs, clinical kiosks, or legacy browsers (`./legacy`)** *(pulled in automatically by `vite`, `react`, `vue`)* | [README](./packages/runtime-base-path/README.md) · [DEMO](./packages/runtime-base-path/DEMO.md) |
| **`@build-once-spa/vite`** | Problem 1 | **Vite 4+ apps only** *(replaces Webpack's `setWebpackPublicPath` entry split)* | [README](./packages/vite-adapter/README.md) · [DEMO](./packages/vite-adapter/DEMO.md) |
| **`@build-once-spa/react`** | Problem 1 | **React 18+ apps only** *(optional; skip for Vue or plain JS)* | [README](./packages/react-adapter/README.md) · [DEMO](./packages/react-adapter/DEMO.md) |
| **`@build-once-spa/vue`** | Problem 1 | **Vue 3 apps only** *(optional; skip for React or plain JS)* | [README](./packages/vue-adapter/README.md) · [DEMO](./packages/vue-adapter/DEMO.md) |
| **`@build-once-spa/cdk-spa-preview`** | Problems 2 & 3 | **AWS S3 + CloudFront hosting** *(drop into `infra/` in a single frontend repo OR a shared IaC repo; deploy via any CI runner)* | [README](./packages/cdk-spa-preview/README.md) · [DEMO](./packages/cdk-spa-preview/DEMO.md) |
| **`@build-once-spa/deploy-cli`** | Problems 3 & 4 | **CI/CD SPA stamping, deploy plans, live HTTP/Chromium verification & PR quality gates** *(any CI runner or `spa-preview-release.yml`)* | [README](./packages/deploy-cli/README.md) · [DEMO](./packages/deploy-cli/DEMO.md) |
| **`@build-once-spa/npm-publisher`** | Problem 5 | **Multi-package npm publishing & consumer `.npmrc` sync** *(completely independent of SPA hosting/bundlers; or `npm-publish.yml`)* | [README](./packages/npm-publisher/README.md) · [DEMO](./packages/npm-publisher/DEMO.md) |

---

## 3. Architecture Overview

How the packages connect when combined end-to-end (any vertical slice can be adopted independently):

```mermaid
flowchart TD
    PUB["Problem 5: @build-once-spa/npm-publisher (Topological Publish -> Injected npm Registry -> Consumer .npmrc Sync)"]
    CI["Problems 3 & 4: @build-once-spa/deploy-cli (check-quality, build once, stamp version.json, split-cache S3 deploy)"]

    subgraph AWS["Problems 2 & 3: @build-once-spa/cdk-spa-preview (Private Versioned S3 OAC + CloudFront JS 2.0)"]
        S3["S3 Mounts: /previews/pr-N/ (14d lifecycle) | /releases/tag/ (1yr immutable) | / (root)"]
        EDGE["CloudFront Function: Preview Access Gate (403/302) -> Canary Split (0-100%) -> Subpath SPA Rewrite"]
        S3 --> EDGE
    end

    VERIFY["Problem 4: @build-once-spa/deploy-cli verify (SHA parity + bare 302 + deep-link 200 + headless Chromium)"]

    subgraph APP["Problem 1: Client Runtime Boot (Pick Your Bundler + Optional UI Adapter)"]
        BOOT["resolveBasePath() + file:// & Subpath Parity (@build-once-spa/runtime-base-path)"]
        BUNDLER["Webpack: setWebpackPublicPath() OR Vite: buildOnceSpaVitePlugin() (@build-once-spa/vite)"]
        UI["Optional: React (@build-once-spa/react) OR Vue (@build-once-spa/vue) OR Plain JS (none)"]
        BOOT --> BUNDLER --> UI
    end

    PUB -. optional library deps .-> CI
    CI --> S3
    EDGE --> VERIFY
    EDGE --> BOOT
```

---

## 4. Quick Start & Local Verification

All automated suites and the local CloudFront + S3 edge simulator run natively on **Node.js `>= 22.18.0`** with zero AWS credentials required:

```bash
# 1. Run full automated verification (41 unit & live HTTP/Chromium tests + quality & publish readiness)
npm test
npm run quality:check
npm run release:check

# 2. Spin up the local CloudFront JS 2.0 + S3 edge simulator (http://127.0.0.1:4173)
npm run dev:edge
```

Open `http://127.0.0.1:4173/`, `http://127.0.0.1:4173/previews/pr-142` (`302 -> /previews/pr-142/`), and `http://127.0.0.1:4173/previews/pr-142/items/99` to test live subpath deep links and `version.json`.

<details>
<summary><b>More Local Commands: Preview Gating, Canary, Example Apps, CDK Synth/Assertions & Publishing</b></summary>

```bash
# Test edge preview token gating (403 / 302 cookie bootstrap) + 50% canary split locally
node tools/local-edge-server/server.mjs --preview-token qa-secret --canary-pct 50
curl -i "http://127.0.0.1:4173/previews/pr-142/"                                  # 403 no-store
curl -i "http://127.0.0.1:4173/previews/pr-142?preview_token=qa-secret"           # 302 + Set-Cookie
curl -s "http://127.0.0.1:4173/version.json?release=canary"                       # Canary manifest

# Build & mount the React or Vue Webpack starter on the local edge simulator
npm install && npm run build
node tools/local-edge-server/server.mjs --dist examples/react-webpack/dist
# Or run HMR dev servers:
npm run dev --workspace=@build-once-spa/example-react-webpack                     # http://localhost:3000
npm run dev --workspace=@build-once-spa/example-vue-webpack                       # http://localhost:3001

# Run AWS CDK CloudFormation assertion tests & synth locally (zero AWS credentials)
npm run test:cdk
npm run synth --workspace=@build-once-spa/example-cdk-app -- -c appName=my-portal -c env=dev

# Plan topological npm publishing across all 7 packages (Changesets + npm-publisher)
npx build-once-spa-publish plan --packages-dir packages --scope @build-once-spa --skip-registry-check
npm run changeset
```

</details>

---

## 5. Repository Layout

```text
packages/
├── runtime-base-path/    # Problem 1 — Core runtime base-path, Webpack publicPath, file:// TV & ES2017 legacy
├── vite-adapter/         # Problem 1 — Vite plugin (experimental.renderBuiltUrl + synchronous <head> bootstrap)
├── react-adapter/        # Problem 1 — Optional React 18+ Context, hook, <StaticImg> & React Router basename
├── vue-adapter/          # Problem 1 — Optional Vue 3 plugin, composable, $assetUrl & Vue Router base
├── cdk-spa-preview/      # Problems 2 & 3 — AWS CDK v2 construct & CloudFront JS 2.0 subpath/gate/canary router
├── deploy-cli/           # Problems 3 & 4 — CI-agnostic stamp, split-cache deploy plan, live verify & PR quality gate
└── npm-publisher/        # Problem 5 — Injectable-registry topological npm publisher & consumer .npmrc sync CLI
examples/
├── react-webpack/        # React + Webpack 5 starter (async bootstrap pattern)
├── vue-webpack/          # Vue 3 + Webpack 5 starter (async bootstrap pattern)
└── cdk-app/              # Deploy-ready AWS CDK v2 stack + aws-cdk-lib/assertions template tests
tools/
├── local-edge-server/    # Zero-dependency local CloudFront JS 2.0 + S3 simulator & SPA fixtures
├── lint-rfc001.ts        # Strict TypeScript AST linter (RFC-001 §4/§7/§7.5/§8)
├── check-coverage-gate.ts # Scoped coverage safety-floor gate (lines/branches/functions)
└── check-publish-readiness.ts
docs/demo/assets/         # Verified PNG screenshots captured from the local edge simulator
DEMO.md                   # Complete screenshot-first walkthrough covering all 7 packages
tests/integration/        # Live HTTP + headless Chromium integration tests
.github/
├── workflows/            # ci.yml, pr-merge-gate.yml, release.yml, spa-preview-release.yml, npm-publish.yml
├── rulesets/             # main-branch-protection.json (PR & main merge-gate ruleset)
└── CODEOWNERS            # Required reviewer ownership for main branch protection
```

---

## License

MIT — see [LICENSE](./LICENSE).
