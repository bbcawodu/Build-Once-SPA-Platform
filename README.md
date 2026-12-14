# Build-Once SPA Platform (React + Vue + AWS CDK)

> **Vercel-grade developer velocity (live PR preview URLs) and true build-once, deploy-anywhere immutable artifact promotion — natively on AWS S3, CloudFront, and Route 53.**

An open-source reference architecture and reusable AWS CDK v2 construct for engineering organizations that cannot rely on third-party SaaS hosting (multi-OEM streaming/Smart TV portals, regulated enterprise VPCs, white-label/multi-tenant SPAs, and open-source biomedical research portals deployed across independent institutional domains and subpaths).

---

## Why This Exists

Standard React/Vue Webpack SPAs bake `PUBLIC_URL` (or `base`) into bundles at **compile time**. That breaks down at enterprise scale:

1. **Broken artifact immutability:** Rebuilding separately for `dev`, `stg`, `prd`, and each partner subpath means the exact bundle QA verified is *not* byte-for-byte what ships to production.
2. **Broken deep links on subpath mounts:** Relative `./` asset paths fail as soon as a user refreshes a nested SPA route (e.g., `/pr-142/items/99` resolves `./app.js` against `/pr-142/items/` instead of `/pr-142/`).
3. **Shared-staging bottlenecks:** Without cheap, isolated per-PR preview URLs, teams collide on shared lower environments and fall back to *"works on localhost"* verification.

### What This Architecture Solves

| Layer | Package | Responsibility |
| :--- | :--- | :--- |
| **Core Runtime** | `@build-once-spa/runtime-base-path` | Dynamically resolves the active mount prefix at boot (`resolveBasePath`), sets Webpack's `__webpack_public_path__` before async chunks load, and normalizes static asset, external script, and auth redirect URLs. |
| **React Adapter** | `@build-once-spa/react` | Exposes `RuntimeBasePathProvider`, `useRuntimeBasePath()`, and router `basename` integration for React + React Router. |
| **Vue 3 Adapter** | `@build-once-spa/vue` | Exposes a Vue 3 plugin (`createRuntimeBasePathPlugin`), `useRuntimeBasePath()` composable, and Vue Router base-path helper. |
| **AWS CDK v2 Construct** | `@build-once-spa/cdk-spa-preview` | Provisions a versioned S3 bucket (OAC), CloudFront distribution with split CDN cache policies (1-year immutable hashed assets vs. short-TTL `index.html`), subpath-aware SPA deep-link routing via a CloudFront Function, optional Route 53 + ACM custom domain, and 14-day S3 lifecycle cleanup for ephemeral `previews/` prefixes. |
| **CI/CD & Quality** | `.github/workflows/spa-preview-release.yml` + PR template | Builds **once**, stamps a `version.json` manifest, deploys every PR to a live preview URL posted directly onto the PR, and promotes exact artifacts to versioned releases + `-latest` aliases. |

---

## Architecture Overview

```text
                        ┌──────────────────────────────────────────────┐
                        │  GitHub Actions (Build ONCE → ./dist +       │
                        │  version.json manifest)                      │
                        └──────────────────────┬───────────────────────┘
                                               │
                 ┌─────────────────────────────┴─────────────────────────────┐
                 ▼                                                           ▼
   PR Preview Deploy                                            Production / Release Deploy
   s3://<bucket>/previews/pr-142/                               s3://<bucket>/releases/v2.4.0-a1b2c3d/
   • Hashed assets: max-age=1800                                • Hashed assets: max-age=31536000, immutable
   • index.html: max-age=60                                     • index.html: max-age=300 + CF invalidation
   • Auto-expires after 14 days (S3 Lifecycle)                  • S3 Versioning enabled (instant rollback)
                 │                                                           │
                 └─────────────────────────────┬─────────────────────────────┘
                                               ▼
                        ┌──────────────────────────────────────────────┐
                        │  CloudFront Distribution (OAC + ACM + R53)   │
                        │  • Viewer-Request CloudFront Function        │
                        │    rewrites /previews/pr-142/deep/route      │
                        │    → /previews/pr-142/index.html             │
                        └──────────────────────┬───────────────────────┘
                                               ▼
                        ┌──────────────────────────────────────────────┐
                        │  Browser / Smart TV / Embedded Client Boot   │
                        │  1. resolveBasePath(window.location)         │
                        │  2. setWebpackPublicPath() (before imports)  │
                        │  3. Mount React Router / Vue Router basename │
                        │  4. Route static assets & redirects via base │
                        └──────────────────────────────────────────────┘
```

---

## Repository Layout

```text
packages/
├── runtime-base-path/    # Zero-dependency TypeScript core + unit tests
├── react-adapter/        # React Context, hook & Router basename helper
├── vue-adapter/          # Vue 3 plugin, composable & Router base helper
└── cdk-spa-preview/      # Reusable AWS CDK v2 L3 construct
examples/
├── react-webpack/        # React + Webpack 5 starter (async bootstrap pattern)
└── vue-webpack/          # Vue 3 + Webpack 5 starter (async bootstrap pattern)
.github/
├── PULL_REQUEST_TEMPLATE.md
└── workflows/spa-preview-release.yml
```

---

## Quick Start

```bash
# Run core runtime + CloudFront edge router unit tests (Node >= 22.18, zero installs needed)
npm test

# Install workspace dependencies (when ready to build examples / synth CDK)
npm install
npm run typecheck
```

---

## Smart TV & Enterprise Production Features

- **Hybrid Packaged-App Fallback (`file://` / `app://` / `widget://`):** Automatically detects packaged Smart TV containers (Samsung Tizen `.wgt`, LG WebOS `.ipk`, Capacitor) and falls back to relative `./` Webpack `publicPath`, `./` static assets, and hash redirects (`#/route`) instead of breaking against the device root filesystem.
- **Legacy TV Engine Support (`@build-once-spa/runtime-base-path/legacy`):** Avoids `globalThis`-only assumptions (safe on Chromium 53–70 TV WebViews) and ships a dedicated `tsconfig.legacy.json` ES2017 build target alongside the modern ES2022 bundle.
- **Internal Preview Access Control (`previewAccessControl`):** Optionally gates `/previews/*` at CloudFront edge via QA lab IP allowlist, `x-preview-token` header, cookie, or TV-friendly one-time query bootstrap (`?preview_token=<token>` → sets `HttpOnly; Secure` cookie and strips token via `302`) while leaving production `/` and `/releases/*` public.
- **Canary / Progressive Edge Rollouts (`canary`):** Deterministic percentage-based traffic splitting (`0–100%`) at CloudFront edge with sticky cookie support (`spa_release_channel=canary|stable`), QA query overrides (`?release=canary`), and automatic HTML cache-key variance so canary and stable builds never cross-pollute CDN cache.

---

## Next Milestones (Suggested Roadmap to Build On)

1. **Add Vite adapter (`@build-once-spa/vite`):** Pair `experimental.renderBuiltUrl` with `resolveBasePath` for Vite-based React/Vue apps.
2. **Synthetic Preview Smoke Check:** Add a Playwright job after PR preview deployment that hits the live preview URL, asserts `version.json` matches the PR SHA, and verifies deep-link reload + zero console errors.
3. **Publish to npm / GitHub Packages:** Wire Changesets for automated semantic versioning across all four packages.

---

## License

MIT — see [LICENSE](./LICENSE).
