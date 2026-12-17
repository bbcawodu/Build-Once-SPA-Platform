import { CLINICAL_BASE_STYLES } from './portalBaseStyles.ts';

/** Linear/Stripe-grade obsidian enterprise stylesheet for the regulated Clinical Portal demo. */
export const CLINICAL_PORTAL_STYLES = `${CLINICAL_BASE_STYLES}
  .kv-grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(220px, 1fr)); gap: 0.72rem; }
  .kv-box { background: var(--surface-inset); border: 1px solid var(--rim); border-radius: 11px; padding: 0.75rem 0.9rem; }
  .kv-label {
    display: block; font: 600 0.68rem ui-monospace, SFMono-Regular, Menlo, monospace;
    text-transform: uppercase; letter-spacing: 0.09em; color: var(--text-dim); margin-bottom: 0.24rem;
  }
  .kv-val { font: 500 0.83rem ui-monospace, SFMono-Regular, Menlo, monospace; color: var(--text); word-break: break-all; }
  .gate-box {
    background: var(--warn-soft); border: 1px solid rgba(212, 168, 67, 0.3); border-radius: 11px;
    padding: 0.82rem 1rem; display: flex; justify-content: space-between; align-items: center; flex-wrap: wrap; gap: 0.75rem; font-size: 0.85rem;
  }
  .case-list { display: grid; gap: 0.52rem; }
  .case-row {
    display: flex; justify-content: space-between; align-items: center; flex-wrap: wrap; gap: 0.65rem;
    padding: 0.75rem 0.92rem; border-radius: 11px; background: var(--surface-inset); border: 1px solid var(--rim);
  }
  .case-id { font: 600 0.78rem ui-monospace, SFMono-Regular, Menlo, monospace; color: #6ee7b7; margin-inline-end: 0.55rem; }
  .badge {
    font: 600 0.7rem ui-monospace, SFMono-Regular, Menlo, monospace; padding: 0.2rem 0.56rem;
    border-radius: 999px; text-transform: uppercase; background: rgba(255, 255, 255, 0.07); color: var(--text-muted);
  }
  .badge.completed { background: var(--accent-soft); color: #6ee7b7; }
  .badge.pending { background: var(--warn-soft); color: #fcd34d; }
  .badge.denied { background: rgba(244, 63, 94, 0.16); color: #fda4af; }
  .subhead-row { display: flex; justify-content: space-between; align-items: center; flex-wrap: wrap; gap: 0.65rem; }
  .subhead-row h3 { margin: 0; font-size: 0.92rem; font-weight: 600; color: var(--text); }
  .hint-txt { margin: 0; font-size: 0.85rem; color: var(--text-muted); }
  .matrix-grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(290px, 1fr)); gap: 0.72rem; }
  .matrix-card {
    background: var(--surface-inset); border: 1px solid var(--rim); border-radius: 12px;
    padding: 0.88rem 0.98rem; display: grid; gap: 0.48rem; transition: border-color 180ms ease;
  }
  .matrix-card:hover { border-color: var(--rim-strong); }
  .matrix-top { display: flex; justify-content: space-between; align-items: center; gap: 0.5rem; font-size: 0.88rem; }
  .matrix-meta { font-size: 0.78rem; color: var(--text-muted); }
  .pk-tag {
    background: rgba(255, 255, 255, 0.06); color: #cbd5e1; padding: 0.14rem 0.42rem; border-radius: 5px;
    font: 500 0.73rem ui-monospace, SFMono-Regular, Menlo, monospace;
  }
  .policy-box { background: var(--surface-inset); border: 1px solid var(--rim-strong); border-radius: 12px; padding: 0.92rem 1rem; display: grid; gap: 0.62rem; font-size: 0.85rem; }
  .split-tables { display: grid; grid-template-columns: 1fr 1fr; gap: 0.85rem; }
  .partition-col { border-radius: 12px; padding: 0.92rem; display: grid; gap: 0.58rem; align-content: start; }
  .partition-col h3 { margin: 0; font-size: 0.86rem; font-weight: 600; }
  .allow-col { background: rgba(16, 185, 129, 0.05); border: 1px solid rgba(16, 185, 129, 0.24); }
  .block-col { background: rgba(244, 63, 94, 0.05); border: 1px solid rgba(244, 63, 94, 0.24); }
  .blocked-row { border-color: rgba(244, 63, 94, 0.22); background: rgba(24, 12, 17, 0.72); }
  .danger-btn { border-color: rgba(244, 63, 94, 0.42); background: rgba(244, 63, 94, 0.14); color: #fecdd3; }
  .danger-btn:hover { background: rgba(244, 63, 94, 0.24); border-color: rgba(244, 63, 94, 0.6); }
  .audit-panel { background: var(--surface-inset); border: 1px solid var(--rim); border-radius: 12px; padding: 0.92rem 1rem; display: grid; gap: 0.58rem; }
  .audit-empty { font-size: 0.83rem; color: var(--text-muted); }
  .audit-row { border-radius: 9px; padding: 0.68rem 0.82rem; display: grid; gap: 0.26rem; font-size: 0.81rem; }
  .audit-allow { background: rgba(16, 185, 129, 0.08); border-inline-start: 2px solid var(--accent); }
  .audit-deny { background: var(--danger-soft); border-inline-start: 2px solid var(--danger); }
  .audit-head { display: flex; flex-wrap: wrap; align-items: center; gap: 0.45rem; }
  .audit-meta { color: var(--text-muted); font-size: 0.77rem; }
  .audit-plain { color: var(--text); font-size: 0.8rem; }
  .cold-start-strip { background: var(--surface); border: 1px solid var(--rim); border-radius: 14px; padding: 0.85rem 1.15rem; display: grid; gap: 0.65rem; font-size: 0.83rem; }
  .cold-steps { display: grid; grid-template-columns: repeat(auto-fit, minmax(235px, 1fr)); gap: 0.6rem; }
  .cold-step { background: var(--surface-inset); border: 1px solid var(--rim); border-radius: 10px; padding: 0.65rem 0.8rem; color: var(--text-muted); line-height: 1.48; }
  .cold-step strong { color: var(--text); }
  code { font-family: ui-monospace, SFMono-Regular, Menlo, monospace; font-size: 0.88em; color: #e2e8f0; }
  input[type="range"] { accent-color: var(--accent); }
  a { color: #6ee7b7; text-decoration-color: rgba(110, 231, 183, 0.35); text-underline-offset: 3px; }
  a:hover { color: #a7f3d0; }
  @media (max-width: 860px) { .diff-grid, .split-tables { grid-template-columns: 1fr; } .topnav { display: none; } }
`;
