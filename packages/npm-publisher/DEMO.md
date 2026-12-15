<div align="center">

# `@build-once-spa/npm-publisher` — Visual Walkthrough & Demo

**Injectable-registry `.npmrc` rendering, topological multi-package planning, idempotent publishing & consumer dependency sync**

[![Package README](https://img.shields.io/badge/Docs-Package%20README-0ea5e9.svg)](./README.md)
[![Platform Demo](https://img.shields.io/badge/Platform-Full%20DEMO.md-6366f1.svg)](../../DEMO.md)
[![Zero Dependencies](https://img.shields.io/badge/Dependencies-0-22c55e.svg)](./README.md#installation)

[<kbd>&nbsp;Package README&nbsp;</kbd>](./README.md) [<kbd>&nbsp;Happy Paths&nbsp;</kbd>](#happy-paths) [<kbd>&nbsp;Sad Paths & Guardrails&nbsp;</kbd>](#sad-paths--guardrails) [<kbd>&nbsp;Interactive Runbook&nbsp;</kbd>](#interactive-local-runbook) [<kbd>&nbsp;Full Platform Demo&nbsp;</kbd>](../../DEMO.md)

</div>

> [!IMPORTANT]
> Every capture below runs against an injected registry URL (`NPM_REGISTRY_URL` / `--registry`) without writing raw tokens to disk—demonstrating npmjs, GitHub Packages, Verdaccio, Artifactory, and AWS CodeArtifact portability.

<details>
<summary><b>Table of Contents</b></summary>

- [Walkthrough Coverage](#walkthrough-coverage)
- [Happy Paths](#happy-paths)
- [Sad Paths & Guardrails](#sad-paths--guardrails)
- [Interactive Local Runbook](#interactive-local-runbook)

</details>

---

## Walkthrough Coverage

| Scenario | Command / API | Verified Behavior |
| :--- | :--- | :--- |
| **Secret-Free Scoped `.npmrc`** | `build-once-spa-publish render-npmrc` | Emits `@scope:registry=...` + `${ENV_VAR}` token placeholder |
| **Topological Multi-Package Plan** | `build-once-spa-publish plan` | Publishes internal dependencies strictly before dependents (Kahn's algorithm) |
| **Idempotent Re-Runs (`skip-existing`)** | `buildPublishPlan()` + `executePublishPlan()` | Skips already-published `name@version` entries cleanly on CI retry |
| **Consumer Dependency Sync** | `syncConsumerPackageDependencies()` | Generates semver pins + `.npmrc` (or offline `file:` specs) and flags missing versions |
| **Sad Path: Cycle & Missing Build Catch** | `topologicalSortPackages()`, `validatePackageForPublish()` | Fails fast on circular dependencies, bad semver, or missing `dist/` files |

---

## Happy Paths

### 1. Secret-Free Scoped `.npmrc` Generation (`render-npmrc`)

```bash
npx build-once-spa-publish render-npmrc \
  --registry https://npm.pkg.github.com/ \
  --scope @openclient \
  --auth-token-env GITHUB_TOKEN
```

```ini
@openclient:registry=https://npm.pkg.github.com/
//npm.pkg.github.com/:_authToken=${GITHUB_TOKEN}
always-auth=true
```

### 2. Topological Multi-Package Publish Plan (`plan`)

Running against all 7 packages in this monorepo orders `@build-once-spa/runtime-base-path` strictly before its dependents (`react`, `vue`, `vite`):

```bash
node packages/npm-publisher/bin/cli.mjs plan \
  --packages-dir packages \
  --scope @build-once-spa \
  --skip-registry-check
```

```json
{
  "ok": true,
  "registry": {
    "registryUrl": "https://registry.npmjs.org/",
    "scope": "@build-once-spa",
    "authTokenEnv": "NPM_TOKEN",
    "access": "public",
    "tag": "latest",
    "provenance": false
  },
  "counts": { "total": 7, "publish": 7, "skipExisting": 0, "invalid": 0 },
  "entries": [
    { "name": "@build-once-spa/cdk-spa-preview", "version": "0.1.0", "action": "publish", "internalDependencies": [] },
    { "name": "@build-once-spa/deploy-cli", "version": "0.1.0", "action": "publish", "internalDependencies": [] },
    { "name": "@build-once-spa/npm-publisher", "version": "0.1.0", "action": "publish", "internalDependencies": [] },
    { "name": "@build-once-spa/runtime-base-path", "version": "0.1.0", "action": "publish", "internalDependencies": [] },
    { "name": "@build-once-spa/react", "version": "0.1.0", "action": "publish", "internalDependencies": ["@build-once-spa/runtime-base-path"] },
    { "name": "@build-once-spa/vite", "version": "0.1.0", "action": "publish", "internalDependencies": ["@build-once-spa/runtime-base-path"] },
    { "name": "@build-once-spa/vue", "version": "0.1.0", "action": "publish", "internalDependencies": ["@build-once-spa/runtime-base-path"] }
  ]
}
```

### 3. Consumer App Dependency Sync (`syncConsumerPackageDependencies`)

```json
{
  "ok": true,
  "registryUrl": "https://npm.pkg.github.com/",
  "scope": "@openclient",
  "dependencies": {
    "@openclient/sbc-core": "^0.1.0",
    "@openclient/sbc-components": "^0.1.0"
  },
  "missingOnRegistry": []
}
```

---

## Sad Paths & Guardrails

### 1. Circular Dependency Detection

```text
Error: Circular dependency detected among packages: @org/pkg-a, @org/pkg-b
```

### 2. Unbuilt Package & Unsupported Registry Protocol Rejection

- If `dist/index.js` or `dist/index.d.ts` has not been compiled yet, `plan` sets `ok: false` and marks the entry `action: "invalid"` with `Declared main entry does not exist: ./dist/index.js`.
- Passing a non-HTTP(S) registry URL (e.g. `file:///tmp/reg`) throws `TypeError: Unsupported npm registry protocol: file:`.
- If a downstream consumer requests a version not yet published to the injected registry (`verifyOnRegistry: true`), `syncConsumerPackageDependencies()` returns `ok: false` with `missingOnRegistry: ["@openclient/sbc-core@9.9.9"]`.

---

## Interactive Local Runbook

<details>
<summary><b>Run `@build-once-spa/npm-publisher` CLI & unit tests locally</b></summary>

```bash
# Run package unit tests (topological sort, cycles, .npmrc, idempotent skip, consumer sync)
npm test --workspace=@build-once-spa/npm-publisher

# Plan all 7 platform packages offline
node packages/npm-publisher/bin/cli.mjs plan \
  --packages-dir packages --scope @build-once-spa --skip-registry-check

# Render a GitHub Packages .npmrc to stdout
node packages/npm-publisher/bin/cli.mjs render-npmrc \
  --registry https://npm.pkg.github.com/ --scope @build-once-spa --auth-token-env GITHUB_TOKEN
```

</details>
