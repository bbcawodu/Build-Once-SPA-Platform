<div align="center">

# Security Policy

**Build-Once SPA Platform — Private S3 OAC, CloudFront preview gating, npm OIDC provenance & vulnerability reporting**

[<kbd>&nbsp;README&nbsp;</kbd>](./README.md) [<kbd>&nbsp;Codebase Tour&nbsp;</kbd>](./CODEBASE_TOUR.md) [<kbd>&nbsp;Demo&nbsp;</kbd>](./DEMO.md) [<kbd>&nbsp;Contributing&nbsp;</kbd>](./CONTRIBUTING.md) [<kbd>&nbsp;Code of Conduct&nbsp;</kbd>](./CODE_OF_CONDUCT.md)

</div>

---

## Threat Model & Reporting
- Never commit secrets, `.env` files, `.npmrc` auth tokens, or static AWS credentials.
- Report open-redirect, preview-gating, S3 OAC, or supply-chain issues with a clear reproduction against the local CloudFront + S3 edge simulator (`npm run dev:edge`) or synthesized CDK template (`npm run test:cdk`).
- Published `@build-once-spa/*` packages use secret-free `${ENV_VAR}` `.npmrc` templates and GitHub Actions OIDC trusted publishing / provenance.
