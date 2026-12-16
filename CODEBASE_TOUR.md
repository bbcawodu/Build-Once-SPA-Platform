<div align="center">

# Codebase Tour — `build-once-spa-platform`

**10-minute guided map for new engineers: from runtime base-path boot to CloudFront JS 2.0 routing, CI verification, and topological npm publishing.**

[<kbd>&nbsp;Back to README&nbsp;</kbd>](./README.md) [<kbd>&nbsp;Demo Walkthrough&nbsp;</kbd>](./DEMO.md)

</div>

---

## 1. The 60-Second Mental Model

1. **Compile once, resolve mount prefix at runtime:** [`runtime-base-path`](./packages/runtime-base-path/src/index.ts) discovers `/` vs `/previews/pr-142/` vs `file://` dynamically at boot (never frozen at build time).
2. **Route & cache safely at the edge:** [`cdk-spa-preview`](./packages/cdk-spa-preview/src/index.ts) generates CloudFront JS 2.0 viewer-request logic enforcing split caching, preview cookie gating, canary splits, and `404` missing-asset guards.
3. **Verify & publish via Middleware-DI CLIs:** [`deploy-cli`](./packages/deploy-cli/src/index.ts) stamps `version.json`, plans S3/CloudFront deploys, and verifies live previews; [`npm-publisher`](./packages/npm-publisher/src/index.ts) publishes multi-package graphs topologically to any injectable npm registry.

---

## 2. Read These 5 Files in Order

| Step | File | What to Look For |
| :-: | :--- | :--- |
| **1** | [`packages/runtime-base-path/src/resolveBasePath.ts`](./packages/runtime-base-path/src/resolveBasePath.ts) | Deterministic base-path precedence (`override` > global > `<meta>` > URL pattern > `'/'`) & packaged TV `file://` fallback |
| **2** | [`packages/cdk-spa-preview/src/BuildOnceSpaConstruct.ts`](./packages/cdk-spa-preview/src/BuildOnceSpaConstruct.ts) | S3 OAC + CloudFront split cache policies (`immutable` assets vs short-cached HTML) |
| **3** | [`packages/cdk-spa-preview/src/viewerRequest/handlerTemplate.ts`](./packages/cdk-spa-preview/src/viewerRequest/handlerTemplate.ts) | CloudFront JS 2.0 subpath normalization, preview token cookie exchange, canary routing, and `404` static-ext guard |
| **4** | [`packages/deploy-cli/src/router/index.ts`](./packages/deploy-cli/src/router/index.ts) | RFC-001 §6.6 Middleware-DI router (`injectDependencies` -> thin controllers) |
| **5** | [`packages/npm-publisher/src/publishPlanner.ts`](./packages/npm-publisher/src/publishPlanner.ts) | Topological sort + idempotent registry version checks |

---

## 3. Subsystem Deep-Dive Map

| Package / Tool | Entrypoint | Core Logic | Tests |
| :--- | :--- | :--- | :--- |
| **Runtime Base Path** | [`src/index.ts`](./packages/runtime-base-path/src/index.ts) | [`assetUrl.ts`](./packages/runtime-base-path/src/assetUrl.ts), [`webpackPublicPath.ts`](./packages/runtime-base-path/src/webpackPublicPath.ts) | [`__tests__/`](./packages/runtime-base-path/src/__tests__/) |
| **Vite / React / Vue Adapters** | [`vite`](./packages/vite-adapter/src/index.ts) · [`react`](./packages/react-adapter/src/index.ts) · [`vue`](./packages/vue-adapter/src/index.ts) | [`bootstrapScript.ts`](./packages/vite-adapter/src/bootstrapScript.ts), [`RuntimeBasePathProvider.tsx`](./packages/react-adapter/src/RuntimeBasePathProvider.tsx) | [`vite __tests__/`](./packages/vite-adapter/src/__tests__/) |
| **AWS CDK Preview Construct** | [`src/index.ts`](./packages/cdk-spa-preview/src/index.ts) | [`viewerRequest/`](./packages/cdk-spa-preview/src/viewerRequest/index.ts), [`examples/cdk-app/`](./examples/cdk-app/) | [`cdk-spa-preview __tests__/`](./packages/cdk-spa-preview/src/__tests__/) |
| **Deploy & Verify CLI** | [`src/index.ts`](./packages/deploy-cli/src/index.ts) | [`controllers/`](./packages/deploy-cli/src/controllers/index.ts), [`governance/`](./packages/deploy-cli/src/governance/index.ts) (`rfc-score`, `lint`, `coverage-gate`), [`verify/`](./packages/deploy-cli/src/verify/index.ts) | [`deploy-cli __tests__/`](./packages/deploy-cli/src/__tests__/) |
| **NPM Publisher** | [`src/index.ts`](./packages/npm-publisher/src/index.ts) | [`packageGraph.ts`](./packages/npm-publisher/src/packageGraph.ts), [`publishExecutor.ts`](./packages/npm-publisher/src/publishExecutor.ts) | [`npm-publisher __tests__/`](./packages/npm-publisher/src/__tests__/) |
| **Local Edge & Governance Tools** | [`local-edge-server/`](./tools/local-edge-server/server.ts) | [`lint-rfc001.ts`](./tools/lint-rfc001.ts), [`check-coverage-gate.ts`](./tools/check-coverage-gate.ts) | [`tests/integration/`](./tests/integration/) |

---

## 4. Common Engineering Recipes ("Where Do I Edit?")

- **Add a new CLI subcommand:** Add a thin controller in [`packages/deploy-cli/src/controllers/`](./packages/deploy-cli/src/controllers/), register it in [`router/index.ts`](./packages/deploy-cli/src/router/index.ts), and add behavioral specs in [`cliRouter.test.mjs`](./packages/deploy-cli/src/__tests__/cliRouter.test.mjs).
- **Tighten RFC-001 static checks:** Edit [`tools/rfc-readability-checks.ts`](./tools/rfc-readability-checks.ts) or [`tools/lint-rfc001.ts`](./tools/lint-rfc001.ts), then verify with `npm run typecheck && npm run lint`.
- **Test edge routing locally without AWS:** Run `npm run dev:edge` and inspect [`tests/integration/localEdgeInstance.test.mjs`](./tests/integration/localEdgeInstance.test.mjs).
