## PR Checklist

> **Architecture / Contract Gate:** New packages, public API additions, edge routing changes, or schema/CDK contract changes must go through a design / TDD review before implementation.
> **Branching Policy:** Use clean branch workflows — non-urgent or extensive multi-package changes should target an integration branch before release promotion.

- [ ] **Overview Added** (concise one-line summary of what this PR does)
- [ ] **Issue / Ticket Linked**
- [ ] **Description Write-up Completed** (decisions, investigations, rejected approaches, and system impact)
- [ ] **Testing Instructions Added** (reproducible against the deployed ephemeral preview URL, not just `localhost`)
- [ ] **Testing Instructions Synced to Issue / Ticket** (QA source of truth updated)
- [ ] **Unit Tests Added / Updated**
- [ ] **Integration / Edge / CDK Assertion Tests Added / Updated**
- [ ] **Requires Lower-Env (STG / Preprod) Verification?** *(check if Yes, explain below)*
- [ ] **Requires Target Device / Downstream Consumer Repo Verification?** *(e.g., physical Smart TV WebView, packaged `file://` container, or consuming app)*

## Release Checklist *(Releases & Device-Specific Changes Only)*

- [ ] **Target device / legacy WebView changes verified on hardware or matching engine** *(e.g., Chromium 53–70 / ES2017 legacy bundle, packaged `file://` runtime, low-memory / DRM constraints)*
- [ ] **Local edge parity & CDK synthesis verified after any env, path, or cache-policy change** (`npm run dev:edge`, `npm test`, `npm run test:cdk`)

## Linked Issue / Ticket

- Closes #

## Overview

<!-- One-line description of what this PR does. -->

## Description

<!--
Longer engineering write-up covering:
1. What this PR changes and WHY.
2. Investigations performed and what was learned (including approaches that did NOT work and why they were rejected).
3. High-level overview of any changes to how the system operates (runtime boot, edge routing, caching, security gating, CI/CD, or AWS resources) and the reasoning behind them.
-->

## Reviewer Roles

- **Major Reviewer (Domain Expert):** `@handle` — Verify Testing Instructions (both happy and sad paths) against the deployed preview environment AND perform a deep architecture/code review.
- **Minor Reviewer:** `@handle` — Perform a code review (readability, maintainability, naming, documentation, and domain awareness).

## Testing Instructions

**Deployed Ephemeral Preview URL:** `https://<preview-domain>/previews/pr-<number>/`
**Build Provenance Manifest:** `https://<preview-domain>/previews/pr-<number>/version.json` *(confirm `commitSha` matches PR head)*

### Happy Paths to Verify
1. Open the deployed preview URL above (not just `localhost`).
2. Step-by-step verification path:
   - ...
3. Expected vs. observed behavior:
   - ...

### Sad Paths / Edge Cases to Verify
1. Invalid input, missing asset, unauthorized preview access, or fallback path:
   - ...
2. Expected error handling / guardrail behavior:
   - ...

## Operational Readiness Checklist

> Run against the deployed ephemeral preview URL (or local edge simulator `npm run dev:edge` for pre-cloud verification):

- [ ] **Root & Deep-Link Parity:** Hard-refreshing `/` and `/items/99` returns `200 text/html` with short revalidated cache (`max-age=300`) and zero browser console errors.
- [ ] **Bare Subpath Normalization:** Visiting `/previews/pr-<number>` (no trailing slash) returns `302 -> /previews/pr-<number>/`.
- [ ] **Subpath Deep Link & Async Chunks:** Hard-refreshing `/previews/pr-<number>/items/99` resolves `resolveBasePath()` and `__webpack_public_path__` cleanly; lazy async chunks and static assets load from `/previews/pr-<number>/` with zero `404`s.
- [ ] **Missing Static Asset Guardrail:** Requesting a nonexistent file (`/previews/pr-<number>/assets/does-not-exist.js`) returns a clean `404` (never rewrites to `index.html`).
- [ ] **Provenance Verification (`version.json`):** `deploy-cli verify --url <preview-url> --expected-sha <head-sha>` passes all checks (and fails cleanly on a mismatched SHA).
- [ ] **Preview Access Gating *(if enabled)*:** Unauthenticated `/previews/*` requests return `403` with `Cache-Control: no-store`; valid `?preview_token` sets `HttpOnly; Secure; SameSite=Lax` cookie and `302`s with the token stripped; public `/` and `/releases/*` stay unaffected.
- [ ] **Canary Cache-Key Isolation *(if enabled)*:** `?release=canary` and `?release=stable` deterministically switch manifests at `/` without hijacking `/previews/*`, and CloudFront `HtmlEntryCachePolicy` varies on `spa_release_channel` cookie and `release` query param.
- [ ] **Packaged Smart TV & Legacy Engine Safety *(if `runtime-base-path` changed)*:** `file://` relative `./` asset fallback and `#/` hash redirects pass, and `dist-legacy/` ES2017 build compiles without assuming `globalThis`.
- [ ] **Automated Quality & Verification Gates:** `npm run quality:check`, `npm run build`, `npm run typecheck`, `npm test`, and `npm run test:cdk` all pass with zero failures.
- [ ] **AI-Assisted Review & Verification (`RFC-004`):** Any AI-assisted code was reviewed line-by-line by the PR author, verified post-edit, and contains zero leaked secrets, fabricated claims, or placeholder stubs.
