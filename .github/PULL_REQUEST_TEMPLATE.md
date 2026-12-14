## Summary

<!-- Explain WHAT changed, WHY it changed, and any architectural trade-offs. -->

## Linked Issue / Ticket

- Closes #

## Live Preview Verification (Deployed Environment)

- **Preview URL:** `https://<preview-domain>/previews/pr-<number>/`
- **Build Manifest (`version.json`):** Verified commit SHA matches this PR head.
- [ ] Verified deep-link hard refresh (e.g., `/previews/pr-<number>/items/99`) loads without 404 or broken asset paths.
- [ ] Verified lazy-loaded async chunks fetch from the active subpath mount (`__webpack_public_path__`).
- [ ] Verified static assets and redirects resolve cleanly with zero console errors.

## Reproducible Testing Steps

1. Open the live preview URL above (not just `localhost`).
2. Step-by-step verification path:
   - ...
3. Expected vs. observed result:
   - ...

## Reviewer Roles

- **Major Reviewer(s):** Architecture, correctness, security, edge cases, and test fidelity.
- **Minor Reviewer(s):** Readability, docs, naming, and domain awareness.
