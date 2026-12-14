# Visual Walkthrough & Interview Demo Guide

> **How this platform eliminates real-world SPA deployment pain points—illustrated with verified screenshots, HTTP header captures, and CLI outputs from the local CloudFront + S3 edge simulator.**

---

## Why This Demo Is Screenshot-First

During a 45-minute architecture review or Staff/Principal engineering interview, **curated screenshots and verified terminal captures beat gambling on a live prototype** for four practical reasons:

1. **Zero environmental failure modes:** Live demos fail on Wi-Fi hiccups, stale browser cookies, port collisions, or VPN splits—burning 5–10 minutes of high-value technical discussion on debugging instead of architecture.
2. **Instant side-by-side comparison:** Comparing a root `/` mount, a hard-refreshed `/previews/pr-142/items/99` deep link, an edge-rejected `403`, a `302` cookie bootstrap, and a cache-varied Canary rollout takes seconds when laid out sequentially—whereas clicking through live tabs hides the HTTP state transitions.
3. **Keeps the conversation at Staff/Principal altitude:** Reviewers spend their attention on invariants (artifact immutability, cache-key variance, edge security, legacy Smart TV constraints) rather than watching terminal commands execute.
4. **Still 100% reproducible on demand:** Every screenshot and command block below was captured directly from this repository's local edge simulator (`tools/local-edge-server/server.mjs`) and `@build-once-spa/deploy-cli`. If a reviewer asks to see it execute live, the exact optional 2-command drill-down is at the bottom of this document.

---

## At a Glance: Pain Points Eliminated

| Demo | Pain Point Eliminated *(from [README.md](./README.md))* | Visual / Captured Proof |
| :--- | :--- | :--- |
| **[Demo 1](#demo-1--one-immutable-bundle-at--and-deep-linked-under-previewspr-142items99)** | Per-environment `PUBLIC_URL` rebuilds (`Problem 1`), shared staging collisions (`Problem 2`), and broken subpath deep links / lazy chunks (`Problem 3`) | Side-by-side root `/` vs. hard-refreshed `/previews/pr-142/items/99` serving the **exact same `commitSha`** |
| **[Demo 2](#demo-2--edge-preview-access-gating--tv-friendly-cookie-bootstrap)** | Publicly exposed pre-release previews (`Problem 4`) & physical Smart TV auth friction (`TV-P3`) | Edge `403` (`no-store`) -> `?preview_token` `302` + `HttpOnly` cookie -> unlocked preview with token stripped |
| **[Demo 3](#demo-3--cache-safe-canary-rollout-at-root-)** | Big-bang release blast radius & CDN canary cache poisoning (`Problem 4`, `TV-P4`) | Transparent `/` serving immutable `/releases/v2.5.0-rc1` with explicit CloudFront HTML cache-key variance |
| **[Demo 4](#demo-4--ci-agnostic-deploy-plans-live-smoke-verification--quality-gates)** | Copy-pasted CI scripts, unverified deploys & opaque edge routing (`Problem 5`) | Real `deploy-cli` outputs (`check-quality`, `plan`, `verify`) + 15-line `workflow_call` caller |
| **[Demo 5](#demo-5--packaged-smart-tv-file-legacy-chromium--cdk-assertions)** | Packaged `.wgt`/`.ipk` `file://` crashes (`TV-P1`), Chromium 53–70 boot crashes (`TV-P2`), & silent AWS misconfigurations | Automated unit, local-edge HTTP, and `aws-cdk-lib/assertions` CloudFormation test suite |

---

## Demo 1 — One Immutable Bundle at `/` and Deep-Linked Under `/previews/pr-142/items/99`

**Pain Points Solved:** `Problem 1` (rebuild drift between QA and prod), `Problem 2` (shared-staging collisions), and `Problem 3` (subpath deep links and async Webpack chunks breaking on hard refresh).

### What breaks in a standard React/Vue Webpack SPA
- `PUBLIC_URL` is frozen at compile time, forcing separate builds for `dev`, `stg`, `prd`, and partner subpaths.
- Hard-refreshing `/previews/pr-142/items/99` either hits a global CloudFront `404 -> /index.html` rule (loading the **production** app instead of PR #142) or resolves relative `./assets/chunk.js` requests against `/previews/pr-142/items/` (`404`).

### How this platform fixes it (Visual Proof)

Both screenshots below were captured from the **exact same compiled artifact** (`v2.4.0-stable`, `commitSha: 1111aaaa2222bbbb`) served by the local CloudFront Functions JS 2.0 + S3 simulator:

#### 1A. Production Root Mount (`/`)
![Root production mount rendering at / with resolvedBasePath "/" and async chunk loaded](./docs/demo/assets/01-root-mount.png)

#### 1B. Hard-Refreshed PR Preview Deep Link (`/previews/pr-142/items/99`)
![Hard-refreshed PR preview deep link rendering at /previews/pr-142/items/99 with resolvedBasePath "/previews/pr-142" and webpackPublicPath "/previews/pr-142/"](./docs/demo/assets/02-pr-preview-deep-link.png)

### What to point out in the screenshots

| Diagnostic Field | Screenshot 1A (Root `/`) | Screenshot 1B (PR Preview Deep Link) | Why It Matters |
| :--- | :--- | :--- | :--- |
| `pathname` | `"/"` | `"/previews/pr-142/items/99"` | Nested SPA route loaded directly via hard refresh (`200 text/html`), not client navigation |
| `resolvedBasePath` | `"/"` | `"/previews/pr-142"` | Derived dynamically at boot by `resolveBasePath()` — zero compile-time `PUBLIC_URL` |
| `webpackPublicPath` | `"/"` | `"/previews/pr-142/"` | Assigned synchronously **before** `import('./bootstrap')`, so code-split chunks never 404 from `/items/` |
| `version.commitSha` | `"1111aaaa2222bbbb"` | `"1111aaaa2222bbbb"` | **Byte-for-byte identical artifact** verified in PR preview and promoted to production |
| Async chunk banner | `active mount: /` | `active mount: /previews/pr-142` | Proves dynamic JS chunks and `./version.json` resolved under the active prefix |

---

## Demo 2 — Edge Preview Access Gating & TV-Friendly Cookie Bootstrap

**Pain Points Solved:** `Problem 4` (unprotected internal PR previews on public CDN domains) and `TV-P3` (physical Smart TVs in QA labs cannot attach custom HTTP headers from a remote-control browser, while leaving secrets in URLs leaks tokens in logs/history).

### Step 2A. Unauthorized Request Rejected at CloudFront Edge (`403`, Zero Origin Hits)

When `previewAccessControl` is enabled, any unauthenticated request to `/previews/*` is blocked immediately inside the CloudFront Viewer-Request Function—S3 is never touched, and `Cache-Control: no-store` prevents the CDN from caching the denial:

![Unauthorized request to /previews/pr-142/ blocked at CloudFront edge with 403 plain-text response](./docs/demo/assets/03-preview-gate-403.png)

```http
HTTP/1.1 403 Forbidden
content-type: text/plain; charset=utf-8
cache-control: no-store

Preview access requires an authorized token or allowlisted IP.
```

### Step 2B. One-Time `?preview_token` Query Bootstrap (`302` + `HttpOnly` Cookie, Token Stripped)

A QA engineer opens a single bookmark/QR URL on a physical Smart TV or browser (`/previews/pr-142/items/99?preview_token=qa-secret`). The CloudFront Function validates the token, sets a scoped `HttpOnly; Secure; SameSite=Lax` cookie, and immediately redirects (`302`) to the clean deep link so the secret never lingers in the address bar or client telemetry:

```http
HTTP/1.1 302 Found
location: /previews/pr-142/items/99
set-cookie: spa_preview_token=qa-secret; HttpOnly; Secure; SameSite=Lax; Path=/previews; Max-Age=43200
cache-control: no-store
```

### Step 2C. Unlocked Deep Link Rendering Cleanly After the `302` Redirect

Chrome follows the `302` with the new cookie automatically; `/previews/pr-142/items/99`, its async chunks, and its `version.json` manifest all authorize cleanly via the `HttpOnly` cookie while public `/` and `/releases/*` traffic remain completely unaffected:

![Unlocked PR preview rendering at /previews/pr-142/items/99 after 302 cookie bootstrap with query token stripped](./docs/demo/assets/03b-preview-unlocked-after-302.png)

---

## Demo 3 — Cache-Safe Canary Rollout at Root `/`

**Pain Points Solved:** `Problem 4` & `TV-P4` (reducing big-bang release blast radius on Smart TVs and enterprise portals without allowing CloudFront to cache a canary `index.html` and serve it to stable users).

### How it works under the hood
- Inside `BuildOnceSpaConstruct`, configuring `canary: { canaryReleasePath: '/releases/v2.5.0-rc1', rolloutPercentage: 10 }` splits root `/` traffic deterministically by viewer IP (FNV-1a) with sticky `spa_release_channel` cookies and deterministic QA overrides (`?release=canary` / `?release=stable`).
- **Critical cache-safety invariant:** When `canary` is configured, `BuildOnceSpaConstruct` automatically updates CloudFront's `HtmlEntryCachePolicy` to include `cookie:spa_release_channel` and `query:release` in the CDN cache key—making stable/canary cache cross-pollution structurally impossible.

### Visual Proof (`/?release=canary`)

![Canary release v2.5.0-rc1 served transparently at root / with cacheKeyVariance diagnostics](./docs/demo/assets/04-canary-override.png)

### What to point out in the screenshot
- **Browser URL stays at root (`/`):** Users and deep links never see `/releases/v2.5.0-rc1` in their address bar.
- **Origin rewrite happens at the edge:** `edgeOriginPrefix` resolves to `"/releases/v2.5.0-rc1"`, serving immutable release `v2.5.0-rc1` (`commitSha: 2222bbbb3333cccc`) side-by-side with `v2.4.0-stable`.
- **Instant rollback:** Setting `rolloutPercentage: 0` reverts 100% of root traffic back to the stable build with zero rebuilds.

---

## Demo 4 — CI-Agnostic Deploy Plans, Live Smoke Verification & Quality Gates

**Pain Points Solved:** `Problem 1`, `Problem 2`, and `Problem 5` — eliminating copy-pasted YAML deployment scripts across repos by packaging the deployment contract, split cache headers, smoke probes, and PR quality checks into a single versioned, unit-tested CLI (`@build-once-spa/deploy-cli`).

### 4A. Repo PR Quality Contract (`check-quality`)
Verifies that consuming repositories maintain a structured PR template enforcing deployed-environment test evidence (not just "tested on localhost"):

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

### 4B. Zero-Credential Dry-Run Deployment Plan (`plan`)
Produces the exact split-cache AWS S3 sync/upload commands and targeted CloudFront invalidation paths before touching AWS:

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

### 4C. Automated Post-Deploy Live Smoke Verification (`verify`)
Runs automatically after every PR preview or production deploy (and works identically against the local edge simulator) to verify the bare-prefix `302`, the deployed `version.json` commit SHA, and deep-link HTML rewrite headers:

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

### 4D. 15-Line Adoption for Consuming Repos (`workflow_call`)
Any React or Vue repository adopts the entire build-once, preview, smoke-verify, and promotion pipeline by calling `.github/workflows/spa-preview-release.yml` (or invoking `@build-once-spa/deploy-cli` directly in GitLab CI / AWS CodeBuild / Jenkins).

---

## Demo 5 — Packaged Smart TV (`file://`), Legacy Chromium & CDK Assertions

**Pain Points Solved:** `TV-P1` (packaged `.wgt`/`.ipk` filesystem crashes), `TV-P2` (legacy Chromium 53–70 boot crashes), and CloudFormation security drift.

Rather than relying on manual checklists, these edge invariants are verified automatically on every commit in GitHub Actions (`.github/workflows/ci.yml`):

- **Packaged-App & Legacy TV Unit Tests (`npm run test:unit`):**
  - Verifies `file:`, `app:`, `widget:`, and `capacitor:` protocols automatically switch `publicPath` and `resolveStaticAssetUrl()` to relative `./` paths and switch `resolveAppRedirectUrl()` to hash routes (`#/route`).
  - Verifies WHATWG open-redirect sanitization rejects `//evil.example` and `///evil.example`.
  - Verifies `@build-once-spa/runtime-base-path/legacy` builds clean ES2017 output (`dist-legacy/`) using `getSafeRuntimeGlobal()` without assuming `globalThis`.
- **Live Local-Edge HTTP Integration Tests (`npm run test:integration`):**
  - Boots `tools/local-edge-server/server.mjs` and tests real HTTP responses for root mounts, bare-prefix `302`s, nested deep links, `403` preview gating, `?preview_token` cookie bootstrap, canary overrides, and live `verifyLiveDeployment()` probes.
- **AWS CDK CloudFormation Assertions (`npm run test:cdk`):**
  - Synthesizes `SpaPlatformStack` and asserts with `aws-cdk-lib/assertions` that S3 `BlockPublicAccess` is `BLOCK_ALL`, bucket versioning is enabled, the 14-day `previews/` lifecycle rule exists, CloudFront OAC is wired with TLS 1.2+, and Canary cache-key variance (`spa_release_channel` cookie + `release` query param) is present on `HtmlEntryCachePolicy` when canary mode is enabled.

---

## 3-Minute Interview Demo Script (Presenter Playbook)

Use this timed walkthrough when screen-sharing **`DEMO.md`** directly in GitHub or your Markdown viewer during a Staff / Principal system design or past-project deep dive:

### `0:00 – 0:30` | Frame the Real-World Pain (No Buzzwords)
> *"In standard Webpack React/Vue SPAs, `PUBLIC_URL` gets baked at compile time. That creates three compounding problems at Smart TV and enterprise scale: first, you rebuild between QA and prod so the exact certified bytes never ship unchanged; second, engineers collide on shared `dev`/`stg` buckets because they don't have cheap per-PR HTTPS URLs for real-device DRM/CORS testing; and third, you can't just use Vercel or Netlify when you're inside studio DRM, HIPAA, or enterprise AWS/WAF boundaries."*

### `0:30 – 1:30` | Show Demo 1 Screenshots (1A & 1B Side-by-Side)
> *"Here is the exact same compiled bundle—same `commitSha: 1111aaaa2222bbbb`—running at root `/` and hard-refreshed on a nested PR preview deep link `/previews/pr-142/items/99`. Notice two moving pieces working together: on the edge, a sub-millisecond CloudFront JS 2.0 Function rewrites extensionless subpath routes to `/previews/pr-142/index.html` instead of root `/index.html` and redirects bare `/previews/pr-142` with a `302`. In the browser, `resolveBasePath()` runs synchronously before `import('./bootstrap')` to set `__webpack_public_path__` and router `basename`, so lazy chunks and static assets load cleanly from `/previews/pr-142/`."*

### `1:30 – 2:15` | Show Demo 2 & Demo 3 Screenshots (Security + Canary Cache Safety)
> *"When teams roll this themselves on S3/CloudFront, two production bugs always bite them. First, internal previews leak publicly—or require headers that physical Smart TVs can't send. Here you see the edge `403` with `no-store`, followed by a one-time `?preview_token` bookmark that sets a scoped `HttpOnly; Secure` cookie and `302`s to strip the secret from the URL. Second, naive edge canary routing poisons CDN cache. When canary mode is enabled in our CDK construct, it deterministically splits root traffic to `/releases/v2.5.0-rc1` AND automatically adds the `spa_release_channel` cookie and `release` query param to CloudFront's HTML cache policy so stable and canary HTML can never cross-pollute."*

### `2:15 – 3:00` | Show Demo 4 & Demo 5 (Platform Leverage & Verification)
> *"To make this adoptable across multiple repos without copy-pasting CI YAML, I extracted the deployment plan, split `Cache-Control` discipline, PR quality check, and live SHA smoke probe into `@build-once-spa/deploy-cli` behind a 15-line reusable workflow. And because CloudFront Functions are normally deploy-and-pray, we execute the exact same JS 2.0 function locally in Node with automated HTTP integration tests and `aws-cdk-lib/assertions` CloudFormation checks before anything touches AWS."*

---

## Likely Staff / Principal Follow-Up Questions & Crisp Answers

| Interviewer Question | Concise Technical Answer |
| :--- | :--- |
| **"Why not just set Webpack `publicPath: 'auto'` or relative `./` paths?"** | Relative `./` paths break as soon as a user hard-refreshes a nested route like `/previews/pr-142/items/99`—the browser resolves `./assets/chunk.js` relative to `/previews/pr-142/items/` (`404`). And `publicPath: 'auto'` does not give React/Vue Router its `basename`, does not fix unbundled `public/` assets or redirects, and breaks on older Smart TV WebViews (`document.currentScript` gaps). |
| **"Why CloudFront Functions instead of Lambda@Edge?"** | Viewer-request URI rewrites, bare-prefix `302`s, token cookie bootstrapping, and FNV-1a canary hashing need zero network I/O and run on every HTML/route hit. CloudFront Functions (JS 2.0) execute in sub-millisecond time at every edge location at ~1/6th the cost of Lambda@Edge with zero cold starts. |
| **"How do you prevent stale `index.html` from fetching deleted JS chunks during a release?"** | Two layers: (1) hashed assets get 1-year `immutable` caching while `index.html` and `version.json` get short `60–300s, must-revalidate` TTLs + targeted CloudFront invalidations; (2) S3 versioning + immutable `/releases/<tag>/` prefixes keep previous chunks live during propagation windows and make rollbacks instant without rebuilding. |
| **"How does one codebase work both on CloudFront HTTPS and inside packaged Tizen `.wgt` / WebOS `.ipk` apps?"** | `isPackagedAppRuntime()` detects `file:`, `app:`, `widget:`, and `capacitor:` protocols at boot, switching `publicPath` and `resolveStaticAssetUrl()` to relative `./` paths and switching redirects to hash routes (`#/route`), while `@build-once-spa/runtime-base-path/legacy` ships an ES2017 bundle without `globalThis` for Chromium 53–70 TVs. |
| **"Why build this on AWS CDK instead of using Vercel or Netlify?"** | Managed frontend PaaS tools are great when allowed, but Smart TV streaming orgs and regulated clinical/enterprise portals often cannot route traffic or pre-release assets through a third-party edge due to enterprise CDN/WAF contracts, studio DRM/HIPAA data residency, and legacy TV TLS profiles. This construct delivers the same per-PR preview and immutable rollback workflow inside the org's own AWS account. |

---

## Optional Live Drill-Down (Only If an Interviewer Asks)

If an interviewer explicitly asks to see the code run live, two zero-AWS-credential commands cover the entire stack:

```bash
# 1. Start the local CloudFront JS 2.0 + S3 edge simulator with preview gating & canary enabled
node tools/local-edge-server/server.mjs \
  --preview-token qa-secret \
  --canary-path /releases/v2.5.0-rc1 \
  --canary-pct 50

# 2. Run the full verification suite (22 unit + 4 live HTTP integration + 2 CDK CloudFormation tests)
npm test && npm run test:cdk
```

Then open in a browser:
- `http://127.0.0.1:4173/` (root mount)
- `http://127.0.0.1:4173/previews/pr-142/` (`403` edge gate)
- `http://127.0.0.1:4173/previews/pr-142/items/99?preview_token=qa-secret` (`302` cookie bootstrap -> unlocked deep link)
- `http://127.0.0.1:4173/?release=canary` (transparent root canary)
