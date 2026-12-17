<div align="center">

# `@build-once-spa/governance`

**CI-agnostic engineering governance CLI & programmatic API: parameterized `.ts`/`.json`/`package.json` config, composable presets, RFC-001 AST linting, coverage floors, executable RFC scoring, PR/publish-safety gates, and vendor-neutral issue-tracker sync.**

[![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg)](../../LICENSE)
[![Node >= 22.18](https://img.shields.io/badge/Node-%3E%3D22.18-brightgreen.svg)](../../.nvmrc)

**Jump to:** [**Quickstart →**](#quickstart) · [**Config & Presets →**](#config--presets) · [**Commands →**](#commands) · [**Tracker Adapter →**](#vendor-neutral-issue-tracker-adapter)

</div>

---

## Problem Solved

Copying 200+ lines of GitHub Actions YAML, inline `node -e` PR checks, and hardcoded repo-specific lint allowlists across every repository creates silent policy drift (`20/21` PRs merging without auto-linked tickets) and high cross-repo maintenance overhead (`~180 eng-hrs/yr` at 30-repo scale).

`@build-once-spa/governance` extracts every CI-agnostic governance invariant into a single strict-TypeScript package with zero SPA/browser/AWS dependencies, usable equally by SPAs, backend services, shared libraries, and RFC repos.

## Quickstart

```bash
npm install -D @build-once-spa/governance
npx build-once-gov --help
```

## Config & Presets

Create `build-once-spa.config.ts` at your repository root (or `.mjs`, `.json`, or `"buildOnceSpa"` inside `package.json`). Resolution precedence: **CLI flags → Env vars → `build-once-spa.config.ts` → `.json` → `package.json#buildOnceSpa` → Defaults**.

```ts
import { defineGovernanceConfig } from '@build-once-spa/governance';

export default defineGovernanceConfig({
  presets: ['rfc-001', 'zero-framework'],
  lint: { allowedCastFiles: ['domUtils.ts'] },
  prPolicy: { conventionalTitle: true, diffSizeBudget: { warnLines: 600 } },
});
```

Built-in composable presets: `rfc-001`, `zero-framework`, `spa-app`, `backend-service`, `docs-only`.

## Commands

- `build-once-gov lint` — Parameterized zero-escape-hatch RFC-001 AST & §7.5 readability linter.
- `build-once-gov coverage-gate` — Node native test coverage floor enforcement (`80/75/80` defaults).
- `build-once-gov rfc-score` — Executable RFC manifest compliance scorer with Markdown & SARIF output.
- `build-once-gov check-quality` — Verifies repository PR template sections.
- `build-once-gov check-pr` — Validates PR body sections, Conventional Commit titles, closing ticket linkage (with `chore:no-ticket`/`hotfix`/`dependencies`/bot exemptions), diff size budgets, and publish-safety rules.
- `build-once-gov sync-parent-issue` — Upserts an idempotent sub-issue progress comment on the parent Epic and auto-closes the parent when `100%` of sub-issues close.
- `build-once-gov audit-ticket-drift` — Scans repositories for unlinked merged PRs, stale open tickets, and completed-but-open Epics.
- `build-once-gov setup-app-secrets` — Cryptographically validates your GitHub App ID + `.pem` private key (searching `~/.config/build-once-spa/keys/` first, then `~/Downloads/`), uploads `GOV_APP_ID` + `GOV_APP_PRIVATE_KEY` across parameterized `--orgs` and `--repos` via `gh secret set` stdin, and supports `--vault` (relocates key out of `~/Downloads/` to `0700`/`0600` vault) or `--cleanup-pem` (deletes local `.pem` after upload).

## Vendor-Neutral Issue Tracker Adapter & Multi-Org GitHub App Auth

`sync-parent-issue`, `audit-ticket-drift`, and remote `check-pr` operate strictly against the `IssueTrackerAdapter` contract. `createGitHubTrackerAdapter` ships out of the box (supporting both `github.com` and GitHub Enterprise Server via `apiBaseUrl`), while Jira, Linear, or GitLab adapters plug into the same engines with zero changes to governance logic.

For multi-org cross-repo Epic rollups and drift audits without `O(N)` personal PAT rotation toil:
- Register **one** GitHub App with least-privilege permissions (`Issues: Read and write`, `Pull requests: Read-only`, zero code-write access) and install it across all target user/org accounts.
- Store `GOV_APP_ID` and `GOV_APP_PRIVATE_KEY` **once per GitHub Organization** (Organization Actions Secrets inherited by all repos).
- `@build-once-spa/governance` signs an RS256 App JWT via Node's built-in `node:crypto` (zero external deps) and dynamically mints + caches a 1-hour installation token per target repository owner (`GET /repos/{owner}/{repo}/installation` → `POST /app/installations/{id}/access_tokens`). Falls back to `SYNC_TOKEN` / `GITHUB_TOKEN` when App credentials are omitted.

---

## Where to Go Next

- [← Platform Monorepo Hub](../../README.md)
- [`@build-once-spa/deploy-cli`](../deploy-cli/package.json) — Deployment, static stamping, and headless browser smoke verification
