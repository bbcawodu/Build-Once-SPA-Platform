<div align="center">

# `@build-once-spa/npm-publisher`

**Part of the [Build-Once SPA Platform](../../README.md) — Registry-injectable, idempotent, topological npm package publisher, `.npmrc` renderer & consumer dependency sync CLI**

[![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg)](../../LICENSE)
[![Node >= 22.18](https://img.shields.io/badge/Node-%3E%3D22.18-339933.svg?logo=node.js&logoColor=white)](https://nodejs.org/)
[![Zero Dependencies](https://img.shields.io/badge/Dependencies-0-22c55e.svg)](#installation)
[![TypeScript Strict](https://img.shields.io/badge/TypeScript-Strict-3178C6.svg?logo=typescript&logoColor=white)](https://www.typescriptlang.org/)

[<kbd>&nbsp;Package Walkthrough (`DEMO.md`)&nbsp;</kbd>](./DEMO.md) [<kbd>&nbsp;CLI Usage&nbsp;</kbd>](#standalone-cli-usage-build-once-spa-publish) [<kbd>&nbsp;Programmatic API&nbsp;</kbd>](#programmatic-typescript--esm-api) [<kbd>&nbsp;Reusable Workflow&nbsp;</kbd>](#reusable-github-actions-workflow-npm-publishyml) [<kbd>&nbsp;Platform Root&nbsp;</kbd>](../../README.md)

</div>

> [!NOTE]
> Works identically with **npmjs**, **GitHub Packages**, **Verdaccio**, **JFrog Artifactory**, **AWS CodeArtifact**, or any standard npm-compatible registry—both via the `build-once-spa-publish` CLI and as a typed programmatic library.

<details>
<summary><b>Table of Contents</b></summary>

- [Real-World Problems This Package Solves](#real-world-problems-this-package-solves)
- [Architecture & Publishing Pipeline](#architecture--publishing-pipeline)
- [Installation](#installation)
- [Injectable Registry Configuration](#injectable-registry-configuration)
- [Standalone CLI Usage (`build-once-spa-publish`)](#standalone-cli-usage-build-once-spa-publish)
- [Programmatic TypeScript / ESM API](#programmatic-typescript--esm-api)
- [Reusable GitHub Actions Workflow (`npm-publish.yml`)](#reusable-github-actions-workflow-npm-publishyml)
- [Troubleshooting](#troubleshooting)

</details>

---

## Real-World Problems This Package Solves

Teams publishing modular component libraries or monorepo packages across enterprise environments hit five recurring failure modes:

1. **Problem 1 — Hardcoded Registry URLs & Secret Leaks in `.npmrc`:** Hardcoding `registry.npmjs.org` or committing `.npmrc` tokens breaks when organizations mirror packages into GitHub Packages, AWS CodeArtifact, Artifactory, or a local Verdaccio registry during QA.
2. **Problem 2 — Out-of-Order Multi-Package Publishing:** Publishing 5–20 granular packages (e.g., `@org/core` -> `@org/atoms` -> `@org/components` -> `@org/umbrella`) in alphabetical or parallel order fails when a dependent package tries to resolve an internal dependency that has not been published yet.
3. **Problem 3 — Non-Idempotent CI Retries:** Standard `npm publish` exits non-zero when a version already exists on the registry, breaking CI retries after a transient failure midway through a multi-package release.
4. **Problem 4 — Broken Local `file:` Specs in Published Manifests:** Workspace development often relies on local `file:../pkg` references, which break external installs if accidentally published without rewriting to semver ranges.
5. **Problem 5 — Consumer Repo Registry Drift:** Downstream app composers must separately configure scoped `.npmrc` files, pin exact versions, and verify that required versions actually exist on the target registry before upgrading.

---

## Architecture & Publishing Pipeline

```mermaid
flowchart LR
    Env["Injected Registry Config (NPM_REGISTRY_URL / --registry / --scope)"] --> Config["createRegistryConfig() + renderNpmrc()"]
    Pkgs["Single Package or Multi-Package Directory"] --> Discover["discoverPublishablePackages()"]
    Discover --> Sort["topologicalSortPackages() (Kahn's Algorithm + Cycle Detection)"]
    Sort --> Validate["validatePackageForPublish() (semver, license, main/exports/types)"]
    Validate --> Plan["buildPublishPlan() (Idempotent Registry Version Lookup)"]
    Config --> Plan
    Plan --> Exec["executePublishPlan() (Isolated Temp .npmrc -> npm publish)"]
    Config --> Consumer["syncConsumerPackageDependencies() (Consumer package.json + .npmrc)"]
```

---

## Installation

### Prerequisites
- **Node.js** `>= 22.18.0`
- **npm** `>= 10`

### Install in a Publishing or Consuming Repository

```bash
npm install --save-dev @build-once-spa/npm-publisher
```

Or run directly via `npx` without adding to `dependencies`:

```bash
npx --package @build-once-spa/npm-publisher build-once-spa-publish help
```

---

## Injectable Registry Configuration

Every CLI command and programmatic API accepts a registry URL via `--registry <url>`, `NPM_REGISTRY_URL`, or explicit options, falling back to `https://registry.npmjs.org/`:

| Target Registry | `NPM_REGISTRY_URL` / `--registry` Example | Typical `--auth-token-env` | Typical `--access` |
| :--- | :--- | :--- | :--- |
| **Public npmjs** | `https://registry.npmjs.org/` | `NPM_TOKEN` | `public` |
| **GitHub Packages** | `https://npm.pkg.github.com/` | `GITHUB_TOKEN` | `public` or `restricted` |
| **Local Verdaccio** | `http://127.0.0.1:4873/` | `NPM_TOKEN` | `public` |
| **JFrog Artifactory** | `https://artifactory.example.com/artifactory/api/npm/npm-local/` | `ARTIFACTORY_NPM_TOKEN` | `restricted` |
| **AWS CodeArtifact** | `https://my-domain-123456.d.codeartifact.us-east-1.amazonaws.com/npm/my-repo/` | `CODEARTIFACT_AUTH_TOKEN` | `restricted` |

> [!IMPORTANT]
> **Security invariant:** `renderNpmrc()` never writes raw secrets to disk. It emits `${<authTokenEnv>}` placeholders (for example `//npm.pkg.github.com/:_authToken=${GITHUB_TOKEN}`), and `executePublishPlan()` writes the temporary `.npmrc` inside `os.tmpdir()` and deletes it inside a `finally` block.

---

## Standalone CLI Usage (`build-once-spa-publish`)

### 1. Plan & Validate Packages (Zero Registry Mutation)

Discover a single package or every non-private immediate child directory under `--packages-dir`, topologically sort internal dependencies, validate manifests and compiled entrypoints, and diff against the target registry:

```bash
# Offline validation + topological ordering (no network calls)
npx build-once-spa-publish plan \
  --packages-dir dist-packages \
  --scope @openclient \
  --skip-registry-check

# Online idempotent diff against an injected private or public registry
NPM_TOKEN="$MY_TOKEN" npx build-once-spa-publish plan \
  --packages-dir dist-packages \
  --registry https://npm.pkg.github.com/ \
  --scope @openclient
```

### 2. Dry-Run or Live Topological Publish

```bash
# Safe dry-run (executes npm publish --dry-run in topological order)
NPM_TOKEN="$MY_TOKEN" npx build-once-spa-publish publish \
  --packages-dir dist-packages \
  --registry http://127.0.0.1:4873/ \
  --scope @openclient \
  --dry-run

# Live idempotent publish (skips versions already present on the registry)
NPM_TOKEN="$MY_TOKEN" npx build-once-spa-publish publish \
  --packages-dir dist-packages \
  --registry https://registry.npmjs.org/ \
  --scope @openclient \
  --tag latest \
  --access public \
  --provenance
```

### 3. Render a Scoped `.npmrc` for Consuming Repositories

```bash
npx build-once-spa-publish render-npmrc \
  --registry https://npm.pkg.github.com/ \
  --scope @openclient \
  --auth-token-env GITHUB_TOKEN > .npmrc
```

Generated output:

```ini
@openclient:registry=https://npm.pkg.github.com/
//npm.pkg.github.com/:_authToken=${GITHUB_TOKEN}
always-auth=true
```

### CLI Options Reference

| Flag | Default | Env Var Fallback | Description |
| :--- | :--- | :--- | :--- |
| `--packages-dir <dir>` | `.` | — | Single package directory or folder containing child package subdirectories. |
| `--registry <url>` | `https://registry.npmjs.org/` | `NPM_REGISTRY_URL` | Target HTTP/HTTPS npm registry URL (normalized with trailing `/`). |
| `--scope <@scope>` | *(unscoped)* | `NPM_PUBLISH_SCOPE` | Optional npm scope for scoped `.npmrc` routing (auto-prefixed with `@`). |
| `--tag <dist-tag>` | `latest` | `NPM_PUBLISH_TAG` | npm dist-tag (`latest`, `next`, `canary`). |
| `--access <mode>` | `public` | — | `public` or `restricted`. |
| `--auth-token-env <NAME>` | `NPM_TOKEN` | — | Environment variable name referenced inside the generated `.npmrc`. |
| `--provenance` | `false` | — | Passes `--provenance` to `npm publish` (OIDC provenance attestation). |
| `--dry-run` | `false` | — | Runs `npm publish --dry-run` without mutating the registry. |
| `--skip-registry-check` | `false` | — | Skips remote HTTP version lookups during `plan` or `publish`. |

### Structured JSON Output

`build-once-spa-publish plan` prints the `PublishPlan` JSON directly to stdout (`dispatchPublishCliCommand()` wraps it in `{ ok, body: { code, type, message, data } }`):

```json
{
  "ok": true,
  "registry": {
    "registryUrl": "https://registry.npmjs.org/",
    "scope": "@openclient",
    "authTokenEnv": "NPM_TOKEN",
    "access": "public",
    "tag": "latest",
    "provenance": false
  },
  "entries": [],
  "counts": { "total": 14, "publish": 14, "skipExisting": 0, "invalid": 0 }
}
```

---

## Programmatic TypeScript / ESM API

Use the library directly inside custom build scripts, monorepo release tools, or consumer dependency-sync scripts.

### 1. Prepare Manifests (`rewriteFileDepsForPublish`) & Execute a Topological Publish

```ts
import {
  buildPublishPlan,
  executePublishPlan,
  rewriteFileDepsForPublish,
} from '@build-once-spa/npm-publisher';

// 1. Rewrite local workspace `file:` specs to semver ranges before emitting dist-packages/
const publishableManifest = rewriteFileDepsForPublish(
  {
    name: '@openclient/sbc-components',
    version: '0.2.0',
    dependencies: { '@openclient/sbc-core': 'file:../sbc-core' },
  },
  { '@openclient/sbc-core': '0.2.0' },
  '^',
);

// 2. Discover, topologically sort, validate, and diff against any injected registry
const plan = await buildPublishPlan({
  packagesDir: './dist-packages',
  registryUrl: process.env.NPM_REGISTRY_URL ?? 'https://registry.npmjs.org/',
  scope: '@openclient',
  tag: 'latest',
  access: 'public',
  authToken: process.env.NPM_TOKEN,
});

if (!plan.ok) {
  throw new Error(`Invalid packages: ${JSON.stringify(plan.entries, null, 2)}`);
}

// 3. Publish only non-existing versions in dependency order
const report = await executePublishPlan(plan, { dryRun: false });
console.log(report.results);
```

### 2. Sync a Consuming App's Dependencies & `.npmrc` (`syncConsumerPackageDependencies`)

```ts
import fs from 'node:fs/promises';
import { syncConsumerPackageDependencies } from '@build-once-spa/npm-publisher';

const syncReport = await syncConsumerPackageDependencies({
  registryUrl: process.env.NPM_REGISTRY_URL ?? 'https://npm.pkg.github.com/',
  scope: '@openclient',
  authTokenEnv: 'GITHUB_TOKEN',
  authToken: process.env.GITHUB_TOKEN,
  mode: 'registry', // or 'local-file' for offline workspace dev
  verifyOnRegistry: true,
  packages: [
    { name: '@openclient/sbc-core', version: '0.2.0', localPath: '../shared/dist-packages/sbc-core' },
    { name: '@openclient/sbc-components', version: '0.2.0', localPath: '../shared/dist-packages/sbc-components' },
  ],
});

if (!syncReport.ok) {
  throw new Error(`Missing on registry: ${syncReport.missingOnRegistry.join(', ')}`);
}

await fs.writeFile('.npmrc', syncReport.npmrc, 'utf8');
console.log('Resolved dependency pins:', syncReport.dependencies);
```

### Exported API Summary

| Export | Purpose |
| :--- | :--- |
| `createRegistryConfig(options)` | Normalizes `registryUrl`, `scope`, `authTokenEnv`, `access`, `tag`, and `provenance` from explicit args or env vars. |
| `normalizeRegistryUrl(url)` / `normalizeScope(scope)` | Validates HTTP/HTTPS registry URLs (ensuring trailing `/`) and `@`-prefixed scopes. |
| `renderNpmrc(config)` | Renders scoped/unscoped `.npmrc` content using `${ENV_VAR}` placeholders. |
| `checkPackageVersionExists(options)` | Queries `<registry>/<encodedName>` to detect already-published versions idempotently. |
| `discoverPublishablePackages(dir)` | Scans a single package or immediate subdirectories, skipping `"private": true` manifests. |
| `topologicalSortPackages(packages)` | Deterministically sorts packages so internal dependencies publish first; throws on cycles. |
| `validatePackageForPublish(pkg)` | Verifies semver version, `license`, `main`/`exports`, and existence of built `main`/`types` files on disk. |
| `rewriteFileDepsForPublish(manifest, versions, prefix)` | Rewrites `file:` dependencies and peerDependencies to semver ranges. |
| `buildPublishPlan(options)` | Combines discovery, topological sort, validation, and optional registry version diffing. |
| `executePublishPlan(plan, options)` | Runs `npm publish` in topological order using an isolated temp `.npmrc` (supports DI `runner` for tests). |
| `syncConsumerPackageDependencies(options)` | Produces consumer dependency pins (`registry` or `local-file` mode), scoped `.npmrc`, and optional registry verification. |
| `dispatchPublishCliCommand(argv, context)` | Programmatic entrypoint for testing or embedding the CLI router without spawning subprocesses. |

---

## Reusable GitHub Actions Workflow (`npm-publish.yml`)

Consuming repositories can adopt injectable-registry topological publishing in ~15 lines of YAML via [`../../.github/workflows/npm-publish.yml`](../../.github/workflows/npm-publish.yml):

```yaml
name: Publish Component Packages
on:
  workflow_dispatch:
    inputs:
      registry_url:
        description: Target npm registry URL
        default: https://registry.npmjs.org/
      dry_run:
        type: boolean
        default: true

jobs:
  publish:
    uses: build-once-spa/Build-Once-SPA-Platform/.github/workflows/npm-publish.yml@main
    with:
      registry_url: ${{ inputs.registry_url }}
      scope: '@openclient'
      packages_dir: dist-packages
      prepare_command: npm run packages:prepare
      tag: latest
      access: public
      dry_run: ${{ inputs.dry_run }}
    secrets:
      NPM_AUTH_TOKEN: ${{ secrets.NPM_TOKEN }}
```

---

## Troubleshooting

<details>
<summary><b>Common Publishing & Registry Issues</b></summary>

- **`Declared main entry does not exist`**: Run your package build/prepare step (`npm run build` / `npm run packages:prepare`) before calling `plan` or `publish`.
- **`Circular dependency detected among packages`**: Inspect `internalDependencies` between the reported package names and extract shared types/utilities into a lower-tier package.
- **`Registry lookup failed ... HTTP 401/403`**: Verify `--auth-token-env` matches the exported environment variable name (e.g., `GITHUB_TOKEN` for GitHub Packages) and that the token has `read:packages` / `write:packages` scopes.
- **Testing locally without external registries**: Start Verdaccio (`npx verdaccio --listen 4873`), pass `--registry http://127.0.0.1:4873/`, or run with `--skip-registry-check --dry-run`.

</details>

---

## License

MIT — see [../../LICENSE](../../LICENSE).
