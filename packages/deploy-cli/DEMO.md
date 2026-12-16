<div align="center">

# `@build-once-spa/deploy-cli` — Visual Walkthrough & Demo

**PR quality contract enforcement, `version.json` stamping, split-cache S3/CloudFront plans & live HTTP/Chromium post-deploy verification**

[![Package README](https://img.shields.io/badge/Docs-Package%20README-0ea5e9.svg)](./README.md)
[![Platform Demo](https://img.shields.io/badge/Platform-Full%20DEMO.md-6366f1.svg)](../../DEMO.md)
[![Zero Dependencies](https://img.shields.io/badge/Dependencies-0-22c55e.svg)](./README.md#installation)

[<kbd>&nbsp;Package README&nbsp;</kbd>](./README.md) [<kbd>&nbsp;Happy Paths&nbsp;</kbd>](#happy-paths) [<kbd>&nbsp;Sad Paths & Guardrails&nbsp;</kbd>](#sad-paths--guardrails) [<kbd>&nbsp;Interactive Runbook&nbsp;</kbd>](#interactive-local-runbook) [<kbd>&nbsp;Full Platform Demo&nbsp;</kbd>](../../DEMO.md)

</div>

> [!NOTE]
> All CLI outputs below were captured directly from `packages/deploy-cli/bin/cli.mjs` running against the local CloudFront + S3 edge simulator with zero AWS credentials required.

<details>
<summary><b>Table of Contents</b></summary>

- [Walkthrough Coverage](#walkthrough-coverage)
- [Happy Paths](#happy-paths)
- [Sad Paths & Guardrails](#sad-paths--guardrails)
- [Interactive Local Runbook](#interactive-local-runbook)

</details>

---

## Walkthrough Coverage

| Scenario | Command / API | Verified Result |
| :--- | :--- | :--- |
| **PR Quality Contract Pass** | `build-once-spa check-quality --root .` | Validates all 6 required sections in `.github/PULL_REQUEST_TEMPLATE.md` |
| **Split-Cache Deploy Plan** | `build-once-spa plan --mode preview ...` | Emits deterministic `aws s3 sync`/`cp` commands (30m/1yr assets vs 60s/300s HTML) |
| **Live HTTP + Chromium Smoke** | `build-once-spa verify --browser ...` | Verifies bare `302`, `version.json` SHA, deep-link `200 text/html`, and 0 browser errors |
| **Sad Path: SHA Drift Catch** | `build-once-spa verify --expected-sha deadbeef` | Fails fast (`ok: false`) with exact expected vs actual SHA |
| **Sad Path: Weak PR Template** | `checkRepoQualityContract()` | Lists every missing required PR checklist section (`ok: false`) |

---

## Happy Paths

### 1. Zero-Credential Split-Cache Deployment Plan (`plan`)

```bash
npx build-once-spa plan \
  --mode preview --dist examples/react-webpack/dist \
  --bucket my-spa-bucket --pr 142 --site-url https://portal.example.com
```

```json
{
  "mode": "preview",
  "targetUrl": "https://portal.example.com/previews/pr-142/",
  "manifestUrl": "https://portal.example.com/previews/pr-142/version.json",
  "invalidationPaths": ["/previews/pr-142/index.html", "/previews/pr-142/version.json"],
  "steps": [
    { "description": "Sync preview static assets to s3://my-spa-bucket/previews/pr-142/ (30m cache)", "command": "aws" },
    { "description": "Upload preview index.html to s3://my-spa-bucket/previews/pr-142/index.html (60s cache)", "command": "aws" },
    { "description": "Upload preview version.json to s3://my-spa-bucket/previews/pr-142/version.json (60s cache)", "command": "aws" }
  ]
}
```

### 2. Live Multi-Probe Post-Deploy Verification (`verify`)

```json
{
  "ok": true,
  "targetUrl": "http://127.0.0.1:4173/previews/pr-142/",
  "manifest": { "releaseId": "v2.4.0-stable", "commitSha": "1111aaaa2222bbbb", "ref": "main" },
  "checks": [
    { "name": "bare-subpath-redirect", "ok": true, "detail": "302 -> /previews/pr-142/" },
    { "name": "version-manifest", "ok": true, "detail": "Valid manifest (v2.4.0-stable @ 1111aaaa)" },
    { "name": "deep-link-html-rewrite", "ok": true, "detail": "200 text/html with Cache-Control: public, max-age=60, must-revalidate" }
  ]
}
```

---

## Sad Paths & Guardrails

### 1. SHA Drift / Stale Rollout Detected (`ok: false`)

```json
{
  "ok": false,
  "checks": [
    { "name": "version-manifest", "ok": false, "detail": "SHA mismatch: expected prefix \"deadbeef\", got \"1111aaaa2222bbbb\"" }
  ]
}
```

### 2. Incomplete PR Template Blocked (`check-quality`)

```json
{
  "ok": false,
  "missingSections": [
    "PR Checklist",
    "Description",
    "Reviewer Roles",
    "Testing Instructions",
    "Operational Readiness Checklist"
  ]
}
```

### 3. Floating RFC Ref Blocked by Hard-Fail Gate (`rfc-score`, `RFC-001 §10.5 FM-1`)

Pointing a hard-fail CI gate at floating `main` is rejected automatically so upstream RFC edits never break unrelated PRs mid-flight:

```bash
npx build-once-spa rfc-score --root . --ref main
# -> 400 RFC Score Configuration Error: Refusing floating RFC ref "main" for hard-fail compliance gate (RFC-001 §10.5 FM-1).
```

Pin an immutable tag (`--ref v2.6`) for hard-fail gates, or pass `--warn-only` to preview floating `main`:

```bash
npx build-once-spa rfc-score --root . --rfc-repo bbcawodu/engineering-rfcs --ref v2.6 --base origin/main --format markdown
```

---

## Interactive Local Runbook

<details>
<summary><b>Run `deploy-cli` commands and unit/integration suites locally</b></summary>

```bash
# Run package unit tests
npm test --workspace=@build-once-spa/deploy-cli

# Validate PR quality contract on this repo
node packages/deploy-cli/bin/cli.mjs check-quality --root .

# Run live HTTP + headless Chromium integration suite
npm run test:integration
```

</details>
