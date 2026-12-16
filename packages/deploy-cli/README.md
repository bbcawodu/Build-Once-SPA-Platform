<div align="center">

# `@build-once-spa/deploy-cli`

**Part of the [Build-Once SPA Platform](../../README.md) — CI-agnostic `build-once-spa` CLI for manifest stamping, split-cache S3/CloudFront plans, live HTTP/Chromium smoke verification & PR quality gates**

[![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg)](../../LICENSE)
[![Node >= 22.18](https://img.shields.io/badge/Node-%3E%3D22.18-339933.svg?logo=node.js&logoColor=white)](https://nodejs.org/)
[![Zero Dependencies](https://img.shields.io/badge/Dependencies-0-22c55e.svg)](#installation)
[![TypeScript Strict](https://img.shields.io/badge/TypeScript-Strict-3178C6.svg?logo=typescript&logoColor=white)](https://www.typescriptlang.org/)

[<kbd>&nbsp;Package Walkthrough (`DEMO.md`)&nbsp;</kbd>](./DEMO.md) [<kbd>&nbsp;CLI Usage&nbsp;</kbd>](#standalone-cli-usage-build-once-spa) [<kbd>&nbsp;Programmatic API&nbsp;</kbd>](#programmatic-typescript--esm-api) [<kbd>&nbsp;Reusable Workflow&nbsp;</kbd>](#reusable-github-actions-workflow-spa-preview-releaseyml) [<kbd>&nbsp;Platform Root&nbsp;</kbd>](../../README.md)

</div>

> [!NOTE]
> Zero external runtime dependencies on Node.js `>= 22.18.0`. Optional AWS CLI is needed only for live `deploy` execution; optional local Chromium or Playwright enables `--browser` headless smoke checks.

<details>
<summary><b>Table of Contents</b></summary>

- [Real-World Problems This Package Solves](#real-world-problems-this-package-solves)
- [Pipeline Flow](#pipeline-flow)
- [Installation](#installation)
- [Standalone CLI Usage (`build-once-spa`)](#standalone-cli-usage-build-once-spa)
- [Programmatic TypeScript / ESM API](#programmatic-typescript--esm-api)
- [Reusable GitHub Actions Workflow (`spa-preview-release.yml`)](#reusable-github-actions-workflow-spa-preview-releaseyml)

</details>

---

## Real-World Problems This Package Solves

1. **Vendor-Locked CI YAML Logic:** Embedding S3 sync headers, CloudFront invalidations, and smoke curls inside GitHub Actions YAML makes pipelines untestable locally and impossible to reuse across GitLab CI, AWS CodeBuild, or Jenkins.
2. **Stale Entrypoints & Broken Chunk Caches:** Running a single `aws s3 sync` without split `Cache-Control` headers either caches `index.html` for a year (causing broken chunk 404s on release) or disables caching on content-hashed assets.
3. **Unverified Deployments ("Green CI, Broken Preview"):** Uploading files to S3 does not prove that `version.json` matches the built commit SHA, that bare subpath redirects (`302`) work, that deep links return `200 text/html`, or that the SPA boots in a real browser without console/page errors.
4. **Inconsistent PR Hygiene:** Without an automated contract check, repositories drift away from required testing instructions and operational readiness checklists.

---

## Pipeline Flow

```mermaid
flowchart LR
    Q["1. check-quality (PR template contract)"] --> S["2. stamp (write dist/version.json)"]
    S --> P["3. plan / deploy (split-cache S3 sync + CloudFront invalidation)"]
    P --> V["4. verify (SHA parity + 302 bare redirect + deep-link 200 HTML + headless Chromium smoke)"]
    V --> C["5. pr-comment (sticky PR preview markdown)"]
```

---

## Installation

```bash
npm install --save-dev @build-once-spa/deploy-cli
```

Or run directly via `npx`:

```bash
npx --package @build-once-spa/deploy-cli build-once-spa --help
```

---

## Standalone CLI Usage (`build-once-spa`)

### 1. Enforce Repository PR Quality Contract (`check-quality`)

Validates that `.github/PULL_REQUEST_TEMPLATE.md` exists and contains all required sections (`PR Checklist`, `Overview`, `Description`, `Reviewer Roles`, `Testing Instructions`, `Operational Readiness Checklist`):

```bash
npx build-once-spa check-quality --root .
```

### 2. Stamp `version.json` Provenance Manifest (`stamp`)

Writes `<dist>/version.json` with `{ releaseId, commitSha, ref, builtAt, appName }` so QA and automated verifiers can prove which exact bytes are live:

```bash
npx build-once-spa stamp \
  --dist dist \
  --sha "$(git rev-parse HEAD)" \
  --ref main \
  --release-id v2.4.0 \
  --app-name my-portal
```

### 3. Plan or Execute Split-Cache S3 + CloudFront Deployment (`plan` / `deploy`)

`plan` computes the exact shell-injection-safe `aws s3 sync` and `aws cloudfront create-invalidation` commands without needing AWS credentials; `deploy` executes them (or prints them with `--dry-run`):

```bash
# Preview exact commands for a PR preview deployment (no AWS credentials required)
npx build-once-spa plan \
  --mode preview \
  --dist dist \
  --bucket my-spa-bucket \
  --distribution-id E1234567890ABC \
  --pr 142 \
  --site-url https://portal.example.com

# Execute a production release promotion (publishes /releases/<id>/ AND promotes to /)
npx build-once-spa deploy \
  --mode release \
  --dist dist \
  --bucket my-spa-bucket \
  --distribution-id E1234567890ABC \
  --release-id v2.4.0 \
  --site-url https://portal.example.com
```

### 4. Verify a Live Deployment Over HTTP & Headless Chromium (`verify`)

Checks `version.json` SHA parity, bare-prefix `302` redirect (for subpath mounts), deep-link `200 text/html` rewrite, optional preview token bootstrap (`--preview-token`), and optional real-browser boot (`--browser`):

```bash
# HTTP + headless Chromium verification against CloudFront OR local edge server
npx build-once-spa verify \
  --url http://127.0.0.1:4173/previews/pr-142/ \
  --expected-sha 1111aaaa \
  --deep-link items/99 \
  --preview-token qa-secret \
  --browser \
  --browser-engine auto \
  --expect-selector "#diagnostics" \
  --expect-text "/previews/pr-142"
```

### 5. Render a Sticky PR Preview Comment (`pr-comment`)

```bash
npx build-once-spa pr-comment \
  --preview-url https://portal.example.com/previews/pr-142/ \
  --manifest-url https://portal.example.com/previews/pr-142/version.json \
  --sha 1111aaaa2222bbbb \
  --retention-days 14 \
  --verified
```

---

## Programmatic TypeScript / ESM API

Every CLI command is backed by a clean, dependency-injectable TypeScript function:

```ts
import {
  buildDeployPlan,
  checkRepoQualityContract,
  findSystemChromeExecutable,
  stampVersionManifest,
  verifyLiveDeployment,
} from '@build-once-spa/deploy-cli';

// 1. Validate repo quality contract in unit tests or CI scripts
const quality = await checkRepoQualityContract(process.cwd());
if (!quality.ok) throw new Error(`Missing PR sections: ${quality.missingSections.join(', ')}`);

// 2. Stamp version.json during your custom build script
const { manifest } = await stampVersionManifest('./dist', {
  commitSha: process.env.GITHUB_SHA ?? '1111aaaa2222bbbb',
  ref: process.env.GITHUB_REF_NAME ?? 'main',
  appName: 'my-portal',
});

// 3. Build a split-cache deploy plan
const plan = buildDeployPlan({
  mode: 'preview',
  distDir: './dist',
  bucketName: 'my-spa-bucket',
  distributionId: 'E1234567890ABC',
  prNumber: 142,
  siteUrl: 'https://portal.example.com',
});

// 4. Run live HTTP + optional headless Chrome verification in integration tests
const report = await verifyLiveDeployment({
  url: 'http://127.0.0.1:4173/previews/pr-142/',
  expectedSha: manifest.commitSha.slice(0, 8),
  deepLinkPath: 'items/99',
  browserSmoke: findSystemChromeExecutable()
    ? { engine: 'chrome', expectSelector: '#app', expectText: 'Loaded', settleMs: 400 }
    : false,
});
if (!report.ok) throw new Error(JSON.stringify(report.checks, null, 2));
```

### Exported API Summary

| Export | Purpose |
| :--- | :--- |
| `createVersionManifest` / `stampVersionManifest` / `validateVersionManifest` | Creates, writes, and validates `<dist>/version.json` provenance manifests. |
| `buildDeployPlan` / `executeDeployPlan` | Builds and executes split-cache AWS S3 sync + CloudFront invalidation steps (`preview` or `release` mode). |
| `verifyLiveDeployment` | Orchestrates live HTTP checks (`version.json`, bare `302`, deep-link HTML, preview token) + optional headless browser smoke. |
| `verifyBrowserSmoke` / `findSystemChromeExecutable` | Launches headless Chromium or Playwright to assert zero console/page errors and expected DOM selectors/text. |
| `checkRepoQualityContract` / `validatePrTemplateContent` / `renderPrPreviewComment` | Validates `.github/PULL_REQUEST_TEMPLATE.md` sections and formats sticky PR preview comments. |
| `runRfcScore` / `loadRfcManifest` / `formatRfcScoreMarkdown` / `formatRfcScoreSarif` | Evaluates PR diffs against any injectable `rules/rfc-manifest.json` (defaulting to `bbcawodu/engineering-rfcs@v2.6`), enforces `RFC-001 §10.5` invariants (`FM-1`..`FM-4`), and emits `0–100` Markdown scorecards + SARIF 2.1.0 annotations. |
| `dispatchCliCommand` / `parseCliFlags` / `createServices` | Programmatic CLI middleware & router entrypoint for embedding or unit testing. |

---

## Reusable GitHub Actions Workflow (`spa-preview-release.yml`)

Adopt the full build-once preview & release pipeline in ~15 lines of YAML via [`../../.github/workflows/spa-preview-release.yml`](../../.github/workflows/spa-preview-release.yml):

```yaml
name: SPA Preview & Release
on:
  pull_request:
  push:
    branches: [main]

jobs:
  spa:
    uses: build-once-spa/Build-Once-SPA-Platform/.github/workflows/spa-preview-release.yml@main
    with:
      app_name: my-portal
      build_command: npm run build
      dist_dir: dist
      spa_bucket_name: ${{ vars.SPA_BUCKET_NAME }}
      cloudfront_distribution_id: ${{ vars.CLOUDFRONT_DISTRIBUTION_ID }}
      spa_site_url: ${{ vars.SPA_SITE_URL }}
    secrets: inherit
```

---

## License

MIT — see [../../LICENSE](../../LICENSE).
