<div align="center">

# Cloudflare R2 + Workers + Terraform Reference Adapter (`RFC-002`)

**Cloud-agnostic parity reference proving one Build-Once SPA artifact deploys identically onto Cloudflare R2 + Workers via Terraform HCL with zero AWS lock-in.**

[![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg)](../../LICENSE)
[![RFC-002 Parity](https://img.shields.io/badge/RFC--002-Multi--Cloud%20Parity-0ea5e9.svg)](https://github.com/bbcawodu/engineering-rfcs/blob/main/rfcs/rfc-002/README.md)

**Jump to:** &nbsp; [**🏠 Platform Hub →**](../../README.md) &nbsp;·&nbsp; [**🧱 AWS CDK Reference →**](../cdk-app/README.md) &nbsp;·&nbsp; [**⚡ Worker Router →**](./worker/edgeRouter.ts) &nbsp;·&nbsp; [**📦 Terraform HCL →**](./main.tf)

</div>

---

## Problem Solved & Multi-Cloud Parity Matrix

Teams adopting `Build-Once-SPA-Platform` outside AWS need identical subpath normalization, `403` preview gating, `X-Robots-Tag: noindex`, and RFC 8246 split caching without rewriting their frontend bundle.

| `SpaHostingSpec` Capability | AWS CDK Adapter (`@build-once-spa/cdk-spa-preview`) | Cloudflare + Terraform Adapter (`examples/cloudflare-terraform/`) |
| :--- | :--- | :--- |
| **Private Object Store** | S3 `BLOCK_ALL` + CloudFront OAC | Private Cloudflare R2 Bucket (`SPA_BUCKET` binding) |
| **Edge Subpath & Preview Gate** | CloudFront JS 2.0 Viewer-Request Function | Cloudflare Worker (`worker/edgeRouter.ts`) |
| **Split Cache Headers (`RFC 8246`)** | CloudFront Cache Policies (`1y immutable` vs `60s`) | Worker `Cache-Control` response headers |
| **Preview SEO Isolation** | Response Headers Policy (`X-Robots-Tag: noindex`) | Worker `X-Robots-Tag: noindex, nofollow` on `/previews/*` |
| **Zero-Egress / Cost Floor** | `~$0.05–$1.50/mo` (AWS account-resident / HIPAA BAA) | `$0–$5/mo` (Cloudflare R2 `$0` egress + Workers Free/Paid) |

> **Where to Choose AWS CDK vs. Cloudflare Terraform:** Use **AWS CDK** when HIPAA BAA, GovCloud IL4/5, or existing AWS IAM/KMS residency is required; use **Cloudflare R2 + Workers** for global `$0`-egress static delivery outside AWS.

---

## Where to Go Next

- **Navigation:** [**🏠 Platform Hub →**](../../README.md) &nbsp;·&nbsp; [**🧪 Parity Integration Test →**](../../tests/integration/cloudflareEdgeParity.test.ts)
