import type { RolePerspectiveTab } from './layoutDogfoodTypes.ts';

/** Domain-tailored 4-role deep-dive perspectives for the Regulated Clinical & HIPAA ABAC Portal. */
export const CLINICAL_PERSPECTIVES: ReadonlyArray<RolePerspectiveTab> = Object.freeze([
  Object.freeze({
    id: 'designer',
    label: 'Product Designer',
    focusTag: 'Cold-Start UX · RFC-005',
    headline: 'Calm, Audit-Ready Clinical Ergonomics Across Desktop, Tablet & Mobile',
    bullets: [
      '<strong>30-Second Guided Walk-In:</strong> Populated synthetic hospital inventory + 1-click 7-probe proof eliminate blank-canvas confusion for clinicians and reviewers.',
      '<strong>Deterministic Container Layout:</strong> Live Display Matrix transitions smoothly between desktop topbar, tablet split, and 390px mobile drawer with 0px horizontal overflow.',
      '<strong>Zero-Noise Progressive Disclosure:</strong> Technical layout dogfooding (Shift+D) and IAM condition JSON stay tucked behind explicit affordances so primary intake workflows stay serene.',
      '<strong>Accessible Keyboard & Focus Discipline:</strong> Roving arrow-key tablists, Escape-to-close drawers with focus restoration, monochrome 1.75px SVG icons, and forced-colors parity.',
    ],
    metrics: [
      { label: 'Time to Value', value: '< 30 sec', delta: 'Cold walk-in to verified 7/7 ABAC proof' },
      { label: 'Containment Floor', value: '0 Leaks', delta: 'Verified across 390px, 768px, 1280px & 0→1' },
      { label: 'Visual Chrome', value: '0 Emojis', delta: 'Monochrome SVG + WCAG AA focus rings' },
    ],
  }),
  Object.freeze({
    id: 'staff',
    label: 'Staff Engineer',
    focusTag: 'Zero-Rebuild SHA · IAM LeadingKeys',
    headline: 'Cryptographic Build-Once Parity Paired with Engine-Level Tenant Isolation',
    bullets: [
      '<strong>Runtime Base-Path Resolution:</strong> One Vite artifact boots under /hospital-north, /clinic-west, or /previews/pr-142 with live Web Crypto SHA-256 verification and 0 rebuilds.',
      '<strong>IAM dynamodb:LeadingKeys Enforcement:</strong> Cross-hospital reads fail at AWS IAM (HTTP 403) before reaching application code—eliminating filter-forgotten tenant leaks.',
      '<strong>Strict TypeScript + RFC-001 Modularity:</strong> Zero any escapes, <= 150 LOC cohesive modules, acyclic DAG checks, and live headless Chrome CDP E2E assertions.',
      '<strong>Cloud-Agnostic Edge Contract:</strong> Identical subpath + preview-gate semantics run locally (dev:edge), on GitHub Pages (stamp-static), and on AWS CloudFront Functions JS 2.0.',
    ],
    metrics: [
      { label: 'CI Rebuilds / Env', value: '1 Build', delta: 'Down from 4–5 per-hospital rebuilds (–80% CI)' },
      { label: 'Cross-Tenant Blast', value: '0% Leak', delta: '7/7 live probes enforced at IAM condition layer' },
      { label: 'RFC-001..005 Gate', value: '100 / 100', delta: 'Deterministic AST + DAG + CDP checks (<5s)' },
    ],
  }),
  Object.freeze({
    id: 'em-pm',
    label: 'EM / PM',
    focusTag: 'Release Velocity · Audit Evidence',
    headline: 'Eliminate Shared Staging Collisions & Manual HIPAA Release Paperwork',
    bullets: [
      '<strong>Parallel Token-Gated PR Previews:</strong> Every clinical PR gets its own /previews/pr-N/ HTTPS URL protected by an HttpOnly preview_token cookie—no more shared staging queues.',
      '<strong>Plain-English Compliance Scorecard:</strong> PMs and clinical compliance leads verify all 7 isolation checks and stamped version.json SHA provenance without reading IAM JSON.',
      '<strong>Closed-Loop Delivery Verification:</strong> Tickets never close on merge alone—post-deploy headless Chromium verifies the live URL serves the exact commit SHA with 0 console errors.',
      '<strong>Predictable Scope & Maintenance:</strong> Shared examples/shared primitives keep UI, accessibility, and governance upgrades synchronized across every portal.',
    ],
    metrics: [
      { label: 'Staging Wait Reclaimed', value: '~55–65 hrs/mo', delta: 'Per 12-eng team via isolated PR previews' },
      { label: 'Canary Rollback MTTR', value: '< 2 min', delta: 'Instant pointer switch to immutable /releases/' },
      { label: 'Audit Prep Overhead', value: '–75% Time', delta: 'Auto-stamped SHA + 7-probe compliance log' },
    ],
  }),
  Object.freeze({
    id: 'cto',
    label: 'CTO',
    focusTag: 'AWS Residency · Unit Economics',
    headline: '100% In-Account HIPAA Residency at $0.05–$1.50/mo Instead of $30K–$54K/yr PaaS',
    bullets: [
      '<strong>Zero Third-Party SaaS Transit:</strong> Private S3 (BLOCK_ALL) + CloudFront OAC + JS 2.0 edge functions keep 100% of TLS, WAF, logs, and clinical assets inside your AWS account.',
      '<strong>Zero NAT Gateways & Zero Per-Seat Tax:</strong> Replaces $30K–$54K/yr Enterprise PaaS + HIPAA BAA add-ons with pennies-per-month serverless edge delivery.',
      '<strong>Deterministic AI Engineering Governance:</strong> RFC-004 hard gates block placeholder stubs, secret leaks, and circular imports across parallel coding agents with zero flaky LLM judges.',
      '<strong>Conservative 3-Year ROI (12-Eng Baseline):</strong> Retains ~$105K–$190K direct cash and reclaims ~5,150+ engineering hours across CI, hosting, staging, and PR governance.',
    ],
    metrics: [
      { label: 'Hosting Cost Floor', value: '$0.05–$1.50/mo', delta: 'vs. $2,500–$4,500/mo Enterprise PaaS + BAA' },
      { label: 'Year-1 Direct Savings', value: '$35K–$63K/yr', delta: '12-eng baseline ($100/hr blended, 5 envs)' },
      { label: 'Data Residency', value: '100% AWS', delta: '0 external SaaS hosts · 14d preview auto-expiry' },
    ],
  }),
]);

/** Domain-tailored 4-role deep-dive perspectives for the Air-Gapped GovCloud & Defense FMV Console. */
export const DEFENSE_PERSPECTIVES: ReadonlyArray<RolePerspectiveTab> = Object.freeze([
  Object.freeze({
    id: 'designer',
    label: 'Product Designer',
    focusTag: 'Tactical Ergonomics · Offline HUD',
    headline: 'Glanceable Tactical Telemetry & Low-Glare Darkroom Video Ergonomics',
    bullets: [
      '<strong>Zero-Iframe Offline EO/IR Console:</strong> Native 24fps Daylight & FLIR thermal sensor canvas + local MP4/WebM inspection with frame-accurate –1/+1 stepping.',
      '<strong>High-Contrast Monochrome Chrome:</strong> Zero distracting emojis; 1.75px crisp SVG transport icons, tabular-nums coordinates, and prefers-reduced-motion respect.',
      '<strong>Multi-Surface Responsive Matrix:</strong> Adapts deterministically from 10-foot operations wall (tv-10ft 48px targets) down to field tablet (768px) and handheld (390px).',
      '<strong>Inline Plain-English Glossary:</strong> Translates NIPR, IL4/5, SCIF, ATO, and EO/IR via native tooltips + collapsible glossary so cross-functional reviewers onboard in seconds.',
    ],
    metrics: [
      { label: 'Sensor Frame Step', value: '±1 Frame', delta: 'Deterministic 24fps canvas & local file seek' },
      { label: 'Hit-Target Floor', value: '40–48 px', delta: 'Desktop 40px · Mobile 44px · 10ft TV 48px' },
      { label: 'External Iframes', value: '0 Embeds', delta: '100% self-contained darkroom/SCIF safe' },
    ],
  }),
  Object.freeze({
    id: 'staff',
    label: 'Staff Engineer',
    focusTag: 'Low-to-High ATO · file:// Parity',
    headline: 'One Cryptographic SHA Promoted From NIPR → GovCloud → SCIF → file:// Rig',
    bullets: [
      '<strong>Zero High-Side Rebuilds:</strong> Runtime base-path detection handles HTTPS subpaths (/govcloud/previews/pr-142/), SCIF mounts, and air-gapped file:// relative ./ resolution cleanly.',
      '<strong>Preserved ATO Hash Chain:</strong> The exact SHA-256 verified on NIPR ships bit-for-bit into GovCloud IL4/5 and SCIF—eliminating re-accreditation drift.',
      '<strong>Zero External Egress & Zero NAT:</strong> No SaaS CDNs, no Google Fonts, no external JS trackers—passes strict air-gap network capture audits out of the box.',
      '<strong>Hardened Client Invariants:</strong> Guarded keyboard shortcuts (ignoring inputs/IME), clean requestAnimationFrame teardown, and automated CDP box-containment E2E gates.',
    ],
    metrics: [
      { label: 'High-Side Rebuilds', value: '0 Rebuilds', delta: '1 immutable SHA across all 4 enclave tiers' },
      { label: 'External Egress', value: '0 Bytes', delta: 'Verified zero third-party network calls' },
      { label: 'Legacy/Offline Boot', value: 'file:// Ready', delta: 'Relative ./ assets + #/ hash routing' },
    ],
  }),
  Object.freeze({
    id: 'em-pm',
    label: 'EM / PM',
    focusTag: 'ATO Velocity · 4-Enclave Audit',
    headline: 'Cut Enclave Promotion Friction & Ship Verifiable Mission Evidence Faster',
    bullets: [
      '<strong>1-Click 4-Enclave Boundary Audit:</strong> Program leads verify NIPR, GovCloud HTTP 403 preview gate, SCIF 0-egress, and offline file:// parity in one plain-English scorecard.',
      '<strong>Reproducible Anomaly Tagging:</strong> Flight-test operators drop frame-accurate timestamped anomaly markers and export structured JSON without backend dependencies.',
      '<strong>Eliminate Rebuild Triage Loops:</strong> Ends "worked on NIPR, broke on IL5" regressions caused by diverging environment-specific bundler flags.',
      '<strong>Interactive Enclave ROI Modeling:</strong> Transparent sliders show exact engineering hours saved per enclave and monthly release cadence.',
    ],
    metrics: [
      { label: 'Enclave Audits', value: '4 / 4 Live', delta: 'NIPR · GovCloud IL4/5 · SCIF · file:// rig' },
      { label: 'Release Rework', value: '–34 hrs/mo', delta: 'Zero per-enclave rebuild drift debugging' },
      { label: 'Export Fidelity', value: 'JSON + SHA', delta: 'Timestamped flight-test anomaly ledger' },
    ],
  }),
  Object.freeze({
    id: 'cto',
    label: 'CTO',
    focusTag: 'GovCloud Economics · Zero Vendor Lock',
    headline: 'Sovereign Cloud-Agnostic Architecture Without SaaS Lock-In or NAT Bloat',
    bullets: [
      '<strong>Zero External PaaS & Zero NAT Gateways:</strong> Runs in AWS GovCloud S3 OAC + CloudFront, Cloudflare Pages, or air-gapped NGINX from one vendor-neutral SpaHostingSpec.',
      '<strong>Automated Supply-Chain Governance:</strong> Pinned engineering-rfcs@v2.16 enforces strict TS, zero wildcard IAM, and zero AI placeholder stubs before code reaches main.',
      '<strong>Predictable Low-Maintenance Stack:</strong> Zero external charting or framework runtime dependencies keeps CVE surface minimal for long-lived defense programs.',
      '<strong>Multi-Surface Reuse:</strong> The exact same runtime-base-path, deploy-cli, and governance packages serve Healthcare, Defense, and Fintech portals identically.',
    ],
    metrics: [
      { label: 'NAT Gateway Spend', value: '$0 / mo', delta: 'Eliminates $64+/mo idle VPC router floor' },
      { label: 'Runtime Deps', value: '1 Micro-Pkg', delta: '@build-once-spa/runtime-base-path only' },
      { label: 'ATO Hash Drift', value: '0%', delta: 'Single signed SHA from dev to SCIF' },
    ],
  }),
]);
