<div align="center">

# Contributing to Build-Once SPA Platform

**RFC-001 v2.4 modularity, strict TypeScript, zero-wildcard AWS CDK & clean-checkout verification guidelines**

[<kbd>&nbsp;README&nbsp;</kbd>](./README.md) [<kbd>&nbsp;Codebase Tour&nbsp;</kbd>](./CODEBASE_TOUR.md) [<kbd>&nbsp;Demo&nbsp;</kbd>](./DEMO.md) [<kbd>&nbsp;Security Policy&nbsp;</kbd>](./SECURITY.md) [<kbd>&nbsp;Code of Conduct&nbsp;</kbd>](./CODE_OF_CONDUCT.md)

</div>

---

1. Follow `RFC-001 v2.4` (`<= 150 LOC` soft target / `<= 250 LOC` hard ceiling for non-test source files, one exported class per file, barrel `index.ts` in every source subdirectory, §7.5 semantic readability and JSDoc, zero `: any` / `@ts-*`).
2. Keep `BuildOnceSpaConstruct` and `CodeArtifactRegistryConstruct` free of wildcard IAM actions (`*` / `service:*`) and unguarded public S3 buckets.
3. Verify locally before opening a PR:
   ```bash
   npm run typecheck && npm run lint && npm run build && npm run test:coverage:gate && npm run test:cdk && npm run quality:check
   ```
