<div align="center">

[<kbd>&nbsp;Package Walkthrough (`DEMO.md`)&nbsp;</kbd>](./DEMO.md) [<kbd>&nbsp;AWS Architecture&nbsp;</kbd>](#provisioned-aws-architecture) [<kbd>&nbsp;Usage Guide&nbsp;</kbd>](#standalone-usage-guide) [<kbd>&nbsp;Props Reference&nbsp;</kbd>](#configuration-reference-buildoncespaconstructprops) [<kbd>&nbsp;Platform Root&nbsp;</kbd>](../../README.md)

# `@build-once-spa/cdk-spa-preview`

**Part of the [Build-Once SPA Platform](../../README.md) — AWS CDK v2 L3 construct (`BuildOnceSpaConstruct`) & CloudFront Functions JS 2.0 subpath SPA router**

[![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg)](../../LICENSE)
[![AWS CDK v2](https://img.shields.io/badge/AWS%20CDK-%5E2.150.0-FF9900.svg?logo=amazonaws&logoColor=white)](https://docs.aws.amazon.com/cdk/v2/guide/home.html)
[![TypeScript Strict](https://img.shields.io/badge/TypeScript-Strict-3178C6.svg?logo=typescript&logoColor=white)](https://www.typescriptlang.org/)

</div>

> [!IMPORTANT]
> Provisions 100% inside your AWS account: private versioned S3 (`BLOCK_ALL`, SSE-S3, `enforceSSL`), CloudFront OAC, split cache policies, edge preview gating, cache-safe canary splitting, and 14-day preview lifecycle expiration.

<details>
<summary><b>Table of Contents</b></summary>

- [Real-World Problems This Package Solves](#real-world-problems-this-package-solves)
- [Provisioned AWS Architecture](#provisioned-aws-architecture)
- [Installation](#installation)
- [Standalone Usage Guide](#standalone-usage-guide)
- [Configuration Reference (`BuildOnceSpaConstructProps`)](#configuration-reference-buildoncespaconstructprops)

</details>

---

## Real-World Problems This Package Solves

1. **Global CloudFront 404 Rewrites Break Subpath Previews:** Generic S3/CloudFront SPA templates map every `404` to `/index.html`, loading production instead of `/previews/pr-142/index.html` on deep links, and fail on bare prefix URLs (`/previews/pr-142`).
2. **Public Exposure & Cost Sprawl of Ephemeral PR Previews:** Uploading previews to S3 without edge access control leaks pre-release features publicly, while forgetting to expire old PR folders accumulates S3 storage costs indefinitely.
3. **CDN Cache Poisoning & Canary Cross-Pollination:** Uniform TTLs either serve stale `index.html` pointing at deleted JS chunks or under-cache hashed bundles; naive percentage canary splits without cache-key variance serve canary HTML to stable users.
4. **SaaS Hosting Restrictions:** Keeps 100% of storage, TLS, WAF/CDN routing, and IAM deployment inside your own AWS account (private `BLOCK_ALL` S3 + CloudFront OAC + ACM + Route 53).

---

## Provisioned AWS Architecture

```mermaid
flowchart TD
    Viewer["Browser / Smart TV / Console Viewer"] --> CF["CloudFront Distribution (HTTP/2+3, OAC, Optional ACM + Route 53)"]
    CF --> Fn["Viewer-Request Function (JS 2.0): Preview Gate + Canary Split + Subpath Rewrite"]
    Fn --> Assets["Default Behavior: ImmutableAssetCachePolicy (1-yr hashed assets)"]
    Fn --> Html["HTML/Manifest Behaviors (index.html, */index.html, version.json): HtmlEntryCachePolicy (short TTL + canary key variance)"]
    Assets --> S3["Private Versioned S3 Bucket (BLOCK_ALL, SSE-S3, enforceSSL, 14-day previews/ lifecycle)"]
    Html --> S3
```

---

## Installation

```bash
npm install @build-once-spa/cdk-spa-preview aws-cdk-lib constructs
```

---

## Standalone Usage Guide

### 1. Minimal AWS CDK v2 Stack

```ts
import * as cdk from 'aws-cdk-lib';
import { Construct } from 'constructs';
import { BuildOnceSpaConstruct } from '@build-once-spa/cdk-spa-preview';

export class PortalHostingStack extends cdk.Stack {
  constructor(scope: Construct, id: string, props?: cdk.StackProps) {
    super(scope, id, props);

    const spa = new BuildOnceSpaConstruct(this, 'SpaHosting', {
      appName: 'my-portal',
      environment: 'stg',
    });

    // Public properties available for downstream IAM grants or alarms:
    // spa.bucket, spa.distribution, spa.viewerRequestFunction, spa.siteUrl
    void spa;
  }
}
```

### 2. Enterprise Setup: Custom Domain, Preview Access Gate & Progressive Canary Rollout

```ts
import * as cdk from 'aws-cdk-lib';
import * as cloudfront from 'aws-cdk-lib/aws-cloudfront';
import { BuildOnceSpaConstruct } from '@build-once-spa/cdk-spa-preview';

new BuildOnceSpaConstruct(this, 'EnterpriseSpa', {
  appName: 'media-portal',
  environment: 'prd',
  previewPrefix: 'previews',
  releasePrefix: 'releases',
  previewRetentionDays: 14,
  noncurrentVersionExpirationDays: 90,
  priceClass: cloudfront.PriceClass.PRICE_CLASS_ALL,
  domain: {
    domainName: 'portal.example.com',
    hostedZoneId: 'Z1234567890ABC',
    zoneName: 'example.com',
    // certificateArn: 'arn:aws:acm:us-east-1:...', // optional; auto-provisions DNS-validated cert if omitted
  },
  previewAccessControl: {
    allowedTokens: ['qa-lab-secret-token'],
    allowedIps: ['203.0.113.10'],
    headerName: 'x-preview-token',
    cookieName: 'spa_preview_token',
    queryParamName: 'preview_token', // TV-friendly one-time query -> sets HttpOnly cookie + 302 strips token
  },
  canary: {
    canaryReleasePath: '/releases/v2.5.0-rc1',
    rolloutPercentage: 10, // 0-100 deterministic FNV-1a viewer-IP split
    cookieName: 'spa_release_channel',
    queryParamName: 'release', // QA deterministic override: ?release=canary or ?release=stable
  },
});
```

### 3. Standalone CloudFront Function Code Generation (Without Full Construct)

If your organization manages CloudFront distributions via Terraform, CloudFormation, or an existing CDK distribution, import only `createViewerRequestFunctionCode()` to generate the exact JS 2.0 function source:

```ts
import { createViewerRequestFunctionCode } from '@build-once-spa/cdk-spa-preview';

const functionJs2Code = createViewerRequestFunctionCode({
  subpathRoots: ['previews', 'releases'],
  previewPrefix: 'previews',
  previewAccessControl: { allowedTokens: ['qa-secret'] },
  canary: { canaryReleasePath: '/releases/v2.5.0-rc1', rolloutPercentage: 25 },
});
```

### 4. Verify CloudFormation Output Locally Before Deploying

```bash
# Synthesize CloudFormation template (no AWS credentials needed)
npx cdk synth

# Run aws-cdk-lib/assertions against your stack (see ../../examples/cdk-app)
npm run test:cdk
```

---

## Configuration Reference (`BuildOnceSpaConstructProps`)

| Prop | Type | Default | Description |
| :--- | :--- | :--- | :--- |
| `appName` *(required)* | `string` | — | Logical app name used in CloudFront comments and policy names. |
| `environment` *(required)* | `string` | — | Environment identifier (`dev`, `stg`, `prd`). Production defaults to `RemovalPolicy.RETAIN`; non-prod defaults to `DESTROY`. |
| `previewPrefix` | `string` | `'previews'` | S3/URL root for ephemeral PR previews (`/previews/pr-<N>/`). |
| `releasePrefix` | `string` | `'releases'` | S3/URL root for immutable versioned releases (`/releases/<tag>/`). |
| `previewRetentionDays` | `number` | `14` | S3 Lifecycle expiration (days) for objects under `previewPrefix/`. |
| `noncurrentVersionExpirationDays` | `number` | `90` | S3 Lifecycle expiration (days) for noncurrent object versions. |
| `removalPolicy` | `cdk.RemovalPolicy` | `RETAIN` (prod) / `DESTROY` (non-prod) | Bucket deletion policy on stack teardown. |
| `domain` | `CustomDomainConfig` | `undefined` | Optional Route 53 A/AAAA alias + ACM TLS certificate configuration. |
| `priceClass` | `cloudfront.PriceClass` | `PRICE_CLASS_100` | CloudFront edge price class. |
| `previewAccessControl` | `PreviewAccessControlConfig` | `undefined` | Enables edge gating (`403` + `no-store`) on `previewPrefix/*` via tokens, IPs, header, cookie, or `?preview_token` bootstrap. |
| `canary` | `CanaryRoutingConfig` | `undefined` | Enables deterministic `0–100%` root `/` canary routing + automatic HTML cache-key variance. |

### CloudFormation Outputs Exported

- **`SpaBucketName`**: Private S3 artifact bucket name (pass to `@build-once-spa/deploy-cli` `--bucket`).
- **`SpaDistributionId`**: CloudFront distribution ID (pass to `@build-once-spa/deploy-cli` `--distribution-id`).
- **`SpaSiteUrl`**: Live HTTPS origin URL (pass to `@build-once-spa/deploy-cli` `--site-url`).

See the complete runnable CDK app and assertion suite in [`../../examples/cdk-app`](../../examples/cdk-app).

---

## License

MIT — see [../../LICENSE](../../LICENSE).
