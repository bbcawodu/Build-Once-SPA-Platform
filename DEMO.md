# Visual Walkthrough & Demo Guide

> **A complete walkthrough of every happy path, sad path, and automated guardrail in `Build-Once-SPA-Platform`—illustrated with verified screenshots, HTTP header captures, and CLI outputs from the local CloudFront + S3 edge simulator.**

---

## Why This Demo Is Screenshot-First

During a live architecture walkthrough or technical review, **curated screenshots and verified terminal captures outperform gambling on a live prototype** for four practical reasons:

1. **Zero environmental failure modes:** Live demos stall on Wi-Fi drops, stale browser cookies, port collisions, or VPN splits—burning valuable review time on troubleshooting instead of architecture.
2. **Instant side-by-side happy-path vs. sad-path comparison:** Comparing a root `/` mount, a hard-refreshed `/previews/pr-142/items/99` deep link, an edge-rejected `403`, a `302` cookie bootstrap, a cache-varied Canary rollout, and fail-fast `deploy-cli` errors takes seconds sequentially—whereas clicking through live tabs obscures the underlying HTTP transitions.
3. **Keeps the walkthrough focused on system invariants:** Audiences stay focused on artifact immutability, cache-key isolation, edge security, and failure guardrails rather than watching shell commands type out.
4. **Still 100% reproducible on demand:** Every screenshot, header, and JSON block below was captured directly from this repository's local edge simulator (`tools/local-edge-server/server.mjs`) and `@build-once-spa/deploy-cli`. If you want to execute any flow interactively, the full copy-paste live runbook is at the bottom of this guide.

---

## Coverage Matrix: Happy Paths & Sad Paths

| Demo | Pain Points Addressed *(see [README.md](./README.md))* | Happy Paths Demonstrated | Sad Paths & Guardrails Demonstrated |
| :--- | :--- | :--- | :--- |
| **[Demo 1](#demo-1--runtime-base-path-subpath-deep-links--missing-asset-guardrails)** | `Problem 1`, `Problem 2`, `Problem 3` | Root `/` mount, bare-prefix `302`, hard-refreshed `/previews/pr-142/items/99` deep link (identical `commitSha`), async chunks | Missing static asset returns clean `404` (never `index.html`); open-redirect (`//evil.example`, `///evil.example`) & dot-traversal sanitization |
| **[Demo 2](#demo-2--edge-preview-access-gating--tv-friendly-cookie-bootstrap)** | `Problem 4`, `TV-P3` | One-time `?preview_token` `302` + `HttpOnly; Secure` cookie bootstrap -> unlocked deep link; public `/` & `/releases/*` stay open | Missing token -> edge `403` (`no-store`); wrong token -> edge `403` (`no-store`), zero S3 origin hits |
| **[Demo 3](#demo-3--cache-safe-canary-progressive-rollout-at-root-)** | `Problem 4`, `TV-P4` | Transparent root `/` serving `/releases/v2.5.0-rc1` (`?release=canary`), deterministic IP split, sticky cookie, zero-rebuild rollback | Canary never hijacks `/previews/*` or `/releases/*`; CloudFront `HtmlEntryCachePolicy` prevents stable/canary CDN cache cross-pollution |
| **[Demo 4](#demo-4--ci-agnostic-deploy-plans-live-smoke-verification--quality-gates)** | `Problem 1`, `Problem 2`, `Problem 5` | `check-quality` pass, zero-credential split-cache `plan`, 3-probe/4-probe live `verify` pass, 15-line `workflow_call` | `verify` catches SHA mismatch (`ok: false`); `check-quality` rejects incomplete PR templates; CDK config rejects partial custom-domain params |
| **[Demo 5](#demo-5--packaged-smart-tv-file-legacy-chromium--cdk-assertions)** | `TV-P1`, `TV-P2` | Packaged `file://` relative `./` assets & `#/` redirects, ES2017 legacy bundle (`dist-legacy/`), CloudFormation security assertions | Prevents TV OS root-filesystem `/` crashes, Chromium 53–70 `globalThis` boot crashes, and S3/CloudFront security drift |

---

## Demo 1 — Runtime Base-Path, Subpath Deep Links & Missing-Asset Guardrails

**Pain Points Solved:** `Problem 1` (per-environment rebuild drift), `Problem 2` (shared-staging collisions), and `Problem 3` (broken subpath deep links, bare prefixes, and lazy Webpack chunks).

### Happy Paths

Both screenshots below were captured from the **exact same compiled artifact** (`v2.4.0-stable`, `commitSha: 1111aaaa2222bbbb`) served by the local CloudFront Functions JS 2.0 + S3 simulator:

#### 1A. Production Root Mount (`/`)
![Root production mount rendering at / with resolvedBasePath "/" and async chunk loaded](./docs/demo/assets/01-root-mount.png)

#### 1B. Bare Subpath Normalization (`/previews/pr-142` -> `302 /previews/pr-142/`)
Visiting a bare mount without a trailing slash would otherwise break relative `./` requests against `/previews/`. The CloudFront Function normalizes it immediately at the edge:

```http
HTTP/1.1 302 Found
location: /previews/pr-142/
```

#### 1C. Hard-Refreshed PR Preview Deep Link (`/previews/pr-142/items/99`)
![Hard-refreshed PR preview deep link rendering at /previews/pr-142/items/99 with resolvedBasePath "/previews/pr-142" and webpackPublicPath "/previews/pr-142/"](./docs/demo/assets/02-pr-preview-deep-link.png)

| Diagnostic Field | Screenshot 1A (Root `/`) | Screenshot 1C (PR Preview Deep Link) | What It Proves |
| :--- | :--- | :--- | :--- |
| `pathname` | `"/"` | `"/previews/pr-142/items/99"` | Nested SPA route loaded directly via hard refresh (`200 text/html`), not client navigation |
| `resolvedBasePath` | `"/"` | `"/previews/pr-142"` | Derived dynamically at boot by `resolveBasePath()` — zero compile-time `PUBLIC_URL` |
| `webpackPublicPath` | `"/"` | `"/previews/pr-142/"` | Assigned synchronously **before** `import('./bootstrap')`, so code-split chunks never 404 from `/items/` |
| `version.commitSha` | `"1111aaaa2222bbbb"` | `"1111aaaa2222bbbb"` | **Byte-for-byte identical artifact** verified in PR preview and promoted to production |
| Async chunk banner | `active mount: /` | `active mount: /previews/pr-142` | Proves dynamic JS chunks and `./version.json` resolved under the active prefix |

### Sad Paths & Guardrails

#### 1D. Missing Static Asset Returns Clean `404` (Never Rewritten to `index.html`)
Naive SPA setups rewrite every missing path to `index.html`, turning a missing JS chunk into an opaque `Unexpected token '<'` MIME-type crash. Here, any path with a file extension passes straight through to S3 and returns a clean `404`:

```http
GET /assets/does-not-exist.js HTTP/1.1

HTTP/1.1 404 Not Found
content-type: text/plain; charset=utf-8

404 Not Found in simulated S3 origin
```

#### 1E. Malformed Base-Path & Open-Redirect Sanitization (`normalizeBasePath`)
Protocol-relative URLs (`//evil.example`, `///evil.example`) and dot-traversal inputs are neutralized at boot rather than producing off-origin redirects or broken asset prefixes:

```json
{
  "protocolRelative": "/",
  "tripleSlash": "/",
  "dotTraversal": "/admin",
  "validSubpath": "/previews/pr-142"
}
```

---

## Demo 2 — Edge Preview Access Gating & TV-Friendly Cookie Bootstrap

**Pain Points Solved:** `Problem 4` (unprotected internal PR previews on public CDN domains) and `TV-P3` (physical Smart TVs in QA labs cannot attach custom HTTP headers from a remote-control browser, while leaving raw secrets in URLs leaks tokens in logs and history).

### Sad Paths (Blocked at CloudFront Edge, Zero S3 Origin Hits)

#### 2A. Unauthenticated Request to `/previews/pr-142/`
When `previewAccessControl` is enabled, any unauthenticated request to `/previews/*` is rejected inside the CloudFront Viewer-Request Function with `Cache-Control: no-store` so the CDN never caches the denial:

![Unauthorized request to /previews/pr-142/ blocked at CloudFront edge with 403 plain-text response](./docs/demo/assets/03-preview-gate-403.png)

```http
GET /previews/pr-142/ HTTP/1.1

HTTP/1.1 403 Forbidden
content-type: text/plain; charset=utf-8
cache-control: no-store

Preview access requires an authorized token or allowlisted IP.
```

#### 2B. Invalid or Tampered Preview Token (`?preview_token=wrong-token`)
Submitting a wrong token receives the same immediate edge `403` without setting any cookie or forwarding traffic to S3:

```http
GET /previews/pr-142/?preview_token=wrong-token HTTP/1.1

HTTP/1.1 403 Forbidden
cache-control: no-store

Preview access requires an authorized token or allowlisted IP.
```

### Happy Paths (Authorized Bootstrap & Public Route Isolation)

#### 2C. One-Time `?preview_token` Cookie Bootstrap (`302`, Token Stripped from URL)
Opening a single QA link or QR code on a Smart TV or browser (`/previews/pr-142/items/99?preview_token=qa-secret`) validates the token at the edge, sets a scoped `HttpOnly; Secure; SameSite=Lax` cookie, and immediately redirects (`302`) to the clean deep link:

```http
GET /previews/pr-142/items/99?preview_token=qa-secret HTTP/1.1

HTTP/1.1 302 Found
location: /previews/pr-142/items/99
set-cookie: spa_preview_token=qa-secret; HttpOnly; Secure; SameSite=Lax; Path=/previews; Max-Age=43200
cache-control: no-store
```

#### 2D. Unlocked Deep Link Rendering Cleanly After `302` (While `/` & `/releases/*` Stay Public)
The browser follows the `302` automatically with the new cookie; `/previews/pr-142/items/99`, its async chunks, and its `version.json` manifest authorize cleanly while public production `/` and pinned `/releases/*` routes never require a preview token:

![Unlocked PR preview rendering at /previews/pr-142/items/99 after 302 cookie bootstrap with query token stripped](./docs/demo/assets/03b-preview-unlocked-after-302.png)

---

## Demo 3 — Cache-Safe Canary Progressive Rollout at Root `/`

**Pain Points Solved:** `Problem 4` & `TV-P4` (reducing big-bang release blast radius while making CDN stable/canary cache cross-pollution structurally impossible).

### Happy Paths

#### 3A. Transparent Root Canary Override (`/?release=canary`)
Configuring `canary: { canaryReleasePath: '/releases/v2.5.0-rc1', rolloutPercentage: 10 }` splits root `/` traffic deterministically by viewer IP (FNV-1a) with sticky `spa_release_channel` cookies and deterministic QA overrides (`?release=canary` / `?release=stable`):

![Canary release v2.5.0-rc1 served transparently at root / with cacheKeyVariance diagnostics](./docs/demo/assets/04-canary-override.png)

- **Browser URL stays at root (`/`):** End users and deep links never see `/releases/v2.5.0-rc1` in the address bar.
- **Origin rewrite happens at the edge:** `edgeOriginPrefix` resolves to `"/releases/v2.5.0-rc1"`, serving immutable release `v2.5.0-rc1` (`commitSha: 2222bbbb3333cccc`) side-by-side with `v2.4.0-stable`.
- **Zero-rebuild rollback:** Setting `rolloutPercentage: 0` immediately routes 100% of root traffic back to the stable build without recompiling.

### Sad Paths & Guardrails

#### 3B. Canary Never Hijacks PR Previews or Pinned Releases
Even if a tester appends `?release=canary` to a PR preview URL (or carries a canary cookie from `/`), the CloudFront Function isolates canary routing strictly to root `/` so `/previews/*` and `/releases/*` are never hijacked:

```http
GET /previews/pr-142/version.json?release=canary HTTP/1.1
Cookie: spa_preview_token=qa-secret

HTTP/1.1 200 OK
x-simulated-origin-uri: /previews/pr-142/version.json

{"releaseId":"v2.4.0-stable","channel":"stable","commitSha":"1111aaaa2222bbbb","ref":"main","builtAt":"2026-01-01T00:00:00.000Z"}
```

#### 3C. Structural Prevention of CDN Canary Cache Poisoning
When `canary` is configured on `BuildOnceSpaConstruct`, CDK automatically configures `HtmlEntryCachePolicy` to vary its cache key by both `cookie:spa_release_channel` and `query:release`—verified automatically by `npm run test:cdk` so CloudFront can never cache a canary `index.html` and serve it to stable users.

---

## Demo 4 — CI-Agnostic Deploy Plans, Live Smoke Verification & Quality Gates

**Pain Points Solved:** `Problem 1`, `Problem 2`, and `Problem 5` — packaging the deployment plan, split cache headers, live smoke probes, and PR quality contract into one versioned, unit-tested CLI (`@build-once-spa/deploy-cli`) callable from GitHub Actions (`workflow_call`), GitLab CI, CodeBuild, Jenkins, or a local terminal.

### Happy Paths

#### 4A. Repo PR Quality Contract Passes (`check-quality`)
Validates that `.github/PULL_REQUEST_TEMPLATE.md` contains all 6 required engineering rigor sections (`PR Checklist`, `Overview`, `Description`, `Reviewer Roles`, `Testing Instructions`, `Operational Readiness Checklist`):

```bash
node packages/deploy-cli/bin/cli.mjs check-quality --root .
```
```json
{
  "ok": true,
  "templatePath": ".github/PULL_REQUEST_TEMPLATE.md",
  "missingSections": []
}
```

#### 4B. Zero-Credential Dry-Run Deployment Plan (`plan`)
Outputs the exact split-cache AWS S3 sync/upload commands and targeted CloudFront invalidation paths without requiring AWS credentials:

```bash
node packages/deploy-cli/bin/cli.mjs plan \
  --mode preview --dist examples/react-webpack/dist \
  --bucket my-spa-bucket --pr 142 --site-url https://portal.example.com
```
```json
{
  "mode": "preview",
  "targetUrl": "https://portal.example.com/previews/pr-142/",
  "manifestUrl": "https://portal.example.com/previews/pr-142/version.json",
  "invalidationPaths": [
    "/previews/pr-142/index.html",
    "/previews/pr-142/version.json"
  ],
  "steps": [
    {
      "description": "Sync preview static assets to s3://my-spa-bucket/previews/pr-142/ (30m cache)",
      "command": "aws",
      "args": ["s3", "sync", "examples/react-webpack/dist/", "s3://my-spa-bucket/previews/pr-142/", "--delete", "--exclude", "index.html", "--exclude", "version.json", "--cache-control", "public, max-age=1800"]
    },
    {
      "description": "Upload preview index.html to s3://my-spa-bucket/previews/pr-142/index.html (60s cache)",
      "command": "aws",
      "args": ["s3", "cp", "examples/react-webpack/dist/index.html", "s3://my-spa-bucket/previews/pr-142/index.html", "--cache-control", "public, max-age=60, must-revalidate", "--content-type", "text/html; charset=utf-8"]
    },
    {
      "description": "Upload preview version.json to s3://my-spa-bucket/previews/pr-142/version.json (60s cache)",
      "command": "aws",
      "args": ["s3", "cp", "examples/react-webpack/dist/version.json", "s3://my-spa-bucket/previews/pr-142/version.json", "--cache-control", "public, max-age=60, must-revalidate", "--content-type", "application/json; charset=utf-8"]
    }
  ]
}
```

#### 4C. Automated Post-Deploy Live Smoke Verification Passes (`verify` + Optional `--browser`)
Verifies bare-prefix `302` normalization, `version.json` commit SHA match, deep-link HTML rewrite headers, and (when `--browser` is passed) headless Chromium checks asserting **0 console errors, 0 uncaught exceptions, 0 HTTP >=400 responses, and expected rendered DOM output** (using Playwright if installed, or system Chrome/Chromium via CDP with zero npm dependencies):

```json
{
  "ok": true,
  "targetUrl": "http://127.0.0.1:51116/previews/pr-142/",
  "manifest": {
    "releaseId": "v2.4.0-stable",
    "commitSha": "1111aaaa2222bbbb",
    "ref": "main",
    "builtAt": "2026-01-01T00:00:00.000Z"
  },
  "checks": [
    {
      "name": "bare-subpath-redirect",
      "ok": true,
      "detail": "302 -> /previews/pr-142/"
    },
    {
      "name": "version-manifest",
      "ok": true,
      "detail": "Valid manifest (v2.4.0-stable @ 1111aaaa)"
    },
    {
      "name": "deep-link-html-rewrite",
      "ok": true,
      "detail": "200 text/html with Cache-Control: public, max-age=60, must-revalidate"
    }
  ]
}
```

### Sad Paths (Automated Fail-Fast Catches)

#### 4D. `deploy-cli verify` Catches SHA Drift / Stale Rollout (`ok: false`)
If CloudFront still serves a stale `version.json` or an unintended release SHA, `verify` fails the pipeline immediately with a precise diagnostic instead of letting a bad deploy go unnoticed:

```json
{
  "ok": false,
  "targetUrl": "http://127.0.0.1:51191/previews/pr-142/",
  "manifest": {
    "releaseId": "v2.4.0-stable",
    "commitSha": "1111aaaa2222bbbb",
    "ref": "main",
    "builtAt": "2026-01-01T00:00:00.000Z"
  },
  "checks": [
    {
      "name": "preview-token-bootstrap",
      "ok": true,
      "detail": "302 -> /previews/pr-142/ with session cookie set and token stripped"
    },
    {
      "name": "bare-subpath-redirect",
      "ok": true,
      "detail": "302 -> /previews/pr-142/"
    },
    {
      "name": "version-manifest",
      "ok": false,
      "detail": "SHA mismatch: expected prefix \"deadbeef\", got \"1111aaaa2222bbbb\""
    },
    {
      "name": "deep-link-html-rewrite",
      "ok": true,
      "detail": "200 text/html with Cache-Control: public, max-age=60, must-revalidate"
    }
  ]
}
```

#### 4E. `deploy-cli check-quality` Blocks Weakened or Missing PR Templates (`ok: false`)
When a consuming repository strips out required testing or operational readiness sections (e.g., `## Overview\nQuick fix`), CI blocks the PR and reports every missing section:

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

#### 4F. CDK Stack Configuration Rejects Incomplete Custom Domain Inputs
Passing `domainName` without the matching `hostedZoneId` and `zoneName` fails fast at synth time before any CloudFormation stack change is attempted:

```text
Error: Custom domain requires domainName, hostedZoneId, and zoneName together.
```

---

## Demo 5 — Packaged Smart TV (`file://`), Legacy Chromium & CDK Assertions

**Pain Points Solved:** `TV-P1` (packaged `.wgt`/`.ipk` filesystem crashes), `TV-P2` (legacy Chromium 53–70 boot crashes), and silent CloudFormation security regressions.

### Happy Paths
- **Packaged Smart TV Fallback (`isPackagedAppRuntime`):** Under `file:///opt/usr/home/owner/apps_rw/com.example.tv/index.html` (or `app:`, `widget:`, `capacitor:`), `setWebpackPublicPath()` automatically returns `'./'`, `resolveStaticAssetUrl('/images/logo.svg?v=3')` resolves to `'./images/logo.svg?v=3'`, and `resolveAppRedirectUrl('/watch/123?t=45')` switches to hash navigation (`'#/watch/123?t=45'`).
- **Legacy TV Engine Support (`@build-once-spa/runtime-base-path/legacy`):** Compiles a dedicated ES2017 output (`dist-legacy/`) using `getSafeRuntimeGlobal()` so Chromium 53–70 TV WebViews boot cleanly without assuming `globalThis`.
- **AWS CDK CloudFormation Assertions (`npm run test:cdk`):** Synthesizes `SpaPlatformStack` and asserts `BlockPublicAccess: BLOCK_ALL`, S3 versioning, 14-day `previews/` lifecycle expiration, CloudFront OAC + TLS 1.2+, and Canary cache-key variance.

### Sad Paths Prevented Automatically by CI (`.github/workflows/ci.yml`)
- **TV OS Filesystem Breakage:** Root-relative `/assets/chunk.js` requests under `file://` resolve against the TV's root filesystem and blank-screen the app; unit tests enforce the `./` fallback.
- **Legacy WebView Boot Crash:** Direct references to `globalThis` throw `ReferenceError` on Chromium 53–70 before React, Vue, or telemetry can mount; `tsconfig.legacy.json` + `getSafeRuntimeGlobal()` prevent regressions.
- **Infrastructure Security Drift:** Accidentally removing S3 `BLOCK_ALL`, preview lifecycle cleanup, or Canary cache-key variance fails `npm run test:cdk` before deployment.

---

## Step-by-Step 3-Minute Demo Instructions (Presenter Guide)

Use this timed walkthrough when presenting **`DEMO.md`** directly from GitHub or a Markdown viewer during an architecture review or technical demo:

### `0:00 – 0:30` | Frame the Real-World Problems
1. Open [DEMO.md](./DEMO.md) and anchor on the **Coverage Matrix** table.
2. Summarize the three compounding failure modes in standard Webpack SPAs:
   - Compile-time `PUBLIC_URL` forces per-environment rebuilds (breaking QA-to-production byte parity).
   - Shared `dev`/`stg` buckets cause team collisions and leave device/DRM/CORS bugs hidden behind `localhost`.
   - Smart TV streaming orgs and regulated AWS teams often cannot route pre-release or production apps through third-party SaaS hosting (Vercel/Netlify).

### `0:30 – 1:30` | Walk Demo 1 (Happy + Sad Subpath Paths)
1. Show **Screenshot 1A** (`/`) and **Screenshot 1C** (`/previews/pr-142/items/99`) back-to-back.
2. Point out that `version.commitSha` (`1111aaaa2222bbbb`) is identical across both mounts while `resolvedBasePath` and `webpackPublicPath` adapt dynamically at boot—before `import('./bootstrap')` runs.
3. Highlight the **two sad-path guardrails**: missing static assets (`/assets/does-not-exist.js`) return a real `404` instead of corrupting JS parsing with `index.html`, and open-redirect inputs (`//evil.example`, `///evil.example`) sanitize cleanly to `'/'`.

### `1:30 – 2:15` | Walk Demo 2 & Demo 3 (Edge Security + Canary Cache Isolation)
1. In **Demo 2**, walk the sad -> happy transition: unauthorized or wrong-token requests hit an edge `403` (`no-store`, zero S3 hits); a single `?preview_token` link issues a `302`, sets an `HttpOnly; Secure` cookie, strips the secret from the URL, and renders the unlocked deep link while keeping `/` and `/releases/*` public.
2. In **Demo 3**, show **Screenshot 04** (`/?release=canary`): root `/` stays unchanged in the browser while CloudFront serves `/releases/v2.5.0-rc1`, `HtmlEntryCachePolicy` varies on `spa_release_channel` + `release` so cache poisoning cannot occur, and `/previews/*` is never hijacked.

### `2:15 – 3:00` | Walk Demo 4 & Demo 5 (Automated Fail-Fast Gates)
1. Show the happy-path `deploy-cli` outputs (`check-quality`, zero-credential `plan`, live `verify`) immediately followed by the sad-path catches: `verify` failing on SHA drift (`expected "deadbeef", got "1111aaaa2222bbbb"`), `check-quality` flagging missing PR template sections, and CDK config rejecting incomplete domain inputs.
2. Close on **Demo 5**: packaged `file://` Smart TV fallback, ES2017 legacy bundle, and `aws-cdk-lib/assertions` running together in `.github/workflows/ci.yml`.

---

## Technical FAQ

| Question | Concise Answer |
| :--- | :--- |
| **Why not just use Webpack `publicPath: 'auto'` or relative `./` paths?** | Relative `./` paths break on hard-refreshed nested routes like `/previews/pr-142/items/99` because the browser resolves `./assets/chunk.js` relative to `/previews/pr-142/items/` (`404`). And `publicPath: 'auto'` does not provide React/Vue Router `basename`, does not fix unbundled `public/` assets or full-page redirects, and breaks on older Smart TV WebViews with incomplete `document.currentScript` support. |
| **Why CloudFront Functions instead of Lambda@Edge?** | Viewer-request URI rewrites, bare-prefix `302`s, token cookie bootstrapping, and FNV-1a canary hashing require zero network I/O and execute on every HTML/route hit. CloudFront Functions (JS 2.0) run in sub-millisecond time at every edge POP with zero cold starts at roughly 1/6th the cost of Lambda@Edge. |
| **How are stale `index.html` / deleted-chunk outages prevented during rollouts?** | Hashed assets receive 1-year `immutable` caching while `index.html` and `version.json` receive short `60–300s, must-revalidate` TTLs + targeted CloudFront invalidations, and S3 versioning + immutable `/releases/<tag>/` prefixes keep prior chunks live during propagation windows and make rollbacks instant without rebuilding. |
| **How does one codebase run both on CloudFront HTTPS and inside packaged Tizen `.wgt` / WebOS `.ipk` containers?** | `isPackagedAppRuntime()` detects `file:`, `app:`, `widget:`, and `capacitor:` protocols at boot, switching `publicPath` and `resolveStaticAssetUrl()` to relative `./` paths and redirects to hash routes (`#/route`), while `@build-once-spa/runtime-base-path/legacy` provides an ES2017 bundle without `globalThis` for Chromium 53–70 TVs. |
| **Why build this on AWS CDK instead of using Vercel or Netlify?** | Managed frontend PaaS platforms work well when allowed, but Smart TV streaming teams and regulated clinical/enterprise portals frequently cannot route traffic or pre-release builds through third-party edges due to enterprise CDN/WAF contracts, studio DRM/HIPAA data residency, and legacy TV TLS profiles. This construct delivers the same per-PR preview and immutable rollback workflow natively inside the organization's AWS account. |

---

## Optional Live Runbook (Interactive Local Execution)

To execute every happy and sad path interactively on `localhost` with zero AWS credentials:

```bash
# 1. Start the local CloudFront JS 2.0 + S3 edge simulator with preview gating & canary enabled
node tools/local-edge-server/server.mjs \
  --preview-token qa-secret \
  --canary-path /releases/v2.5.0-rc1 \
  --canary-pct 50
```

In a second terminal, run the happy and sad HTTP probes:

```bash
# Happy paths
curl -I "http://127.0.0.1:4173/"                                                   # 200 root HTML (max-age=300)
curl -I "http://127.0.0.1:4173/previews/pr-142/items/99?preview_token=qa-secret"   # 302 + Set-Cookie (token stripped)
curl -s "http://127.0.0.1:4173/version.json?release=canary"                        # Canary manifest (v2.5.0-rc1)
curl -s "http://127.0.0.1:4173/version.json?release=stable"                        # Stable manifest (v2.4.0-stable)

# Sad paths & guardrails
curl -i "http://127.0.0.1:4173/previews/pr-142/"                                   # 403 no-store (unauthenticated)
curl -i "http://127.0.0.1:4173/previews/pr-142/?preview_token=wrong-token"         # 403 no-store (invalid token)
curl -i "http://127.0.0.1:4173/assets/does-not-exist.js"                           # 404 plain text (never index.html)
```

And run the complete automated verification suite (quality contract, publish readiness check, 27 unit tests, 5 live HTTP + headless Chromium integration tests, and 2 AWS CDK CloudFormation assertion tests):

```bash
npm run quality:check && npm run release:check && npm test && npm run test:cdk
```
