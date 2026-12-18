import type { RolePerspectiveTab } from './layoutDogfoodTypes.ts';

/** Domain-tailored 4-role deep-dive perspectives for the Global Financial PnL & Forecast Time-Series Explorer. */
export const FINANCE_PERSPECTIVES: ReadonlyArray<RolePerspectiveTab> = Object.freeze([
  Object.freeze({
    id: 'designer',
    label: 'Product Designer',
    focusTag: 'Trading Ergonomics · 60fps Clarity',
    headline: 'High-Density Institutional Data Without Visual Clutter or Scroll Jank',
    bullets: [
      '<strong>Calm Multi-Region Hierarchy:</strong> Instant Americas / EMEA / APAC → Asset Class → Desk filtering with tabular-nums alignment so decimal columns never jitter.',
      '<strong>Dual-View Visual Synthesis:</strong> Synchronized Intraday Cumulative PnL and Probabilistic Forecast Calibration curves share one crisp obsidian visual language.',
      '<strong>Zero DOM Bloat Virtualization:</strong> Smooth 60fps scrolling over 50,000 live-tick rows mounts only ~26 DOM row nodes at once, keeping interactions snappy on laptops and tablets.',
      '<strong>Progressive Disclosure by Default:</strong> The 4-control Layout Dogfooding Drawer (Shift+D) and 1-lens Role Switcher keep the trading grid serene and unobstructed.',
    ],
    metrics: [
      { label: 'Mounted DOM Rows', value: '~26 Nodes', delta: 'Out of 50,000 ticks (99.95% DOM reduction)' },
      { label: 'Numeric Alignment', value: 'tabular-nums', delta: 'Zero horizontal digit jitter on sort/filter' },
      { label: 'Containment Gate', value: '0 Leaks', delta: 'Verified at 390px, 768px, 1280px & 0→1' },
    ],
  }),
  Object.freeze({
    id: 'staff',
    label: 'Staff Engineer',
    focusTag: 'Columnar TypedArrays · Real Benchmarks',
    headline: 'kdb+/pandas-Style Columnar TypedArrays + Real Measured Browser Benchmarks',
    bullets: [
      '<strong>Structure-of-Arrays (SoA) Memory Layout:</strong> Packs 50,000 ticks into Float64Array, Float32Array, Int32Array, and Uint8Array buffers for cache-line sequential scans and zero GC churn.',
      '<strong>Zero Fabricated Numbers:</strong> The 1-click live benchmark executes BOTH naive JS object-row loops and columnar TypedArray scans in your browser via performance.now() and checks < 1e-6 numerical parity.',
      '<strong>Forecast Calibration Rigor:</strong> Computes 10-decile reliability bins, Brier Score, Log-Loss, and Expected Calibration Error (ECE) deterministically over filtered slices.',
      '<strong>Build-Once Subpath Portability:</strong> Compiled once with @build-once-spa/vite and mounted at /Build-Once-SPA-Platform/finance/ with live Web Crypto SHA-256 verification.',
    ],
    metrics: [
      { label: 'Columnar Footprint', value: '~1.25 MB', delta: '50K ticks in TypedArrays vs. ~7.2 MB JS objects' },
      { label: 'Numerical Parity', value: '< 1e-6 USD', delta: 'Verified naive vs. columnar equivalence' },
      { label: 'Zero Chart Bloat', value: '0 KB Libs', delta: 'Pure hi-DPI Canvas + strict TypeScript' },
    ],
  }),
  Object.freeze({
    id: 'em-pm',
    label: 'EM / PM',
    focusTag: 'Quant-to-UI Velocity · Auditability',
    headline: 'Ship Research-Grade Forecast & PnL Dashboards in Days Without Backend Tax',
    bullets: [
      '<strong>Instant Stakeholder Verification:</strong> Quant PMs and risk leads inspect regional PnL, desk attribution, and model calibration curves in a single shareable subpath URL.',
      '<strong>Reproducible Ephemeral PR Previews:</strong> Every UI or model-visualization PR publishes an isolated /previews/pr-N/ link for desk sign-off before merging to main.',
      '<strong>Zero-Stub AI Velocity:</strong> Enforced RFC-001..005 gates ensure parallel engineers and coding agents ship tested math, not mock placeholders or fragile CSS.',
      '<strong>Transparent Assumption Discipline:</strong> Every benchmark number is measured live in-session, and all synthetic desk data is clearly labeled clean-room synthetic.',
    ],
    metrics: [
      { label: 'PR Sign-Off Loop', value: 'Parallel URLs', delta: 'Zero shared-staging queue across desks' },
      { label: 'Regression Shield', value: 'Unit + CDP', delta: 'Math parity + live headless Chrome E2E' },
      { label: 'Synthetic Hygiene', value: '100% Clean', delta: 'Deterministic seed · 0 proprietary leakage' },
    ],
  }),
  Object.freeze({
    id: 'cto',
    label: 'CTO',
    focusTag: 'Quant FinOps · Platform Leverage',
    headline: 'Institutional Performance, Zero-Rebuild Compliance & Pennies-Per-Month Hosting',
    bullets: [
      '<strong>Multi-Vertical Single Platform:</strong> One build-once architecture powers regulated Healthcare (/), Defense GovCloud (/defense/), and Quant Finance (/finance/) with shared governance.',
      '<strong>Predictable Edge FinOps:</strong> Private AWS S3 OAC + CloudFront JS 2.0 delivers sub-ms routing and token-gated previews at $0.05–$1.50/mo vs. $30K–$54K/yr Enterprise PaaS.',
      '<strong>Real Engineering Signal:</strong> Pairs columnar data-structure literacy (TypedArrays, virtualization, calibration statistics) with production CI/CD and post-deploy browser verification.',
      '<strong>Auditable Supply Chain:</strong> Every live subpath serves a stamped version.json SHA verified automatically after deploy by @build-once-spa/deploy-cli.',
    ],
    metrics: [
      { label: 'Subpath Rollout', value: '3 Live Apps', delta: '/ · /defense/ · /finance/ on 1 platform' },
      { label: 'Edge Hosting Floor', value: '$0.05–$1.50/mo', delta: 'AWS free-tier floor ($0.00 on GH Pages)' },
      { label: 'RFC Governance', value: '41 Rules v2.16', delta: 'Pinned immutable manifest across org CI' },
    ],
  }),
]);
