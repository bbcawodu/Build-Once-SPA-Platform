import { MISSION_BASE_STYLES } from './missionBaseStyles.ts';

/** Linear/Stripe-grade obsidian enterprise stylesheet for the GovCloud & Flight-Test FMV console. */
export const MISSION_CONSOLE_STYLES = `${MISSION_BASE_STYLES}
  .kv-grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(220px, 1fr)); gap: 0.72rem; }
  .kv-box { background: var(--surface-inset); border: 1px solid var(--rim); border-radius: 11px; padding: 0.75rem 0.9rem; }
  .kv-label {
    display: block; font: 600 0.68rem ui-monospace, SFMono-Regular, Menlo, monospace;
    text-transform: uppercase; letter-spacing: 0.09em; color: var(--text-dim); margin-bottom: 0.24rem;
  }
  .kv-val { font: 500 0.82rem ui-monospace, SFMono-Regular, Menlo, monospace; color: var(--text); word-break: break-all; }
  .fmv-grid { display: grid; grid-template-columns: 1.45fr 0.85fr; gap: 1rem; align-items: start; }
  .viewport { position: relative; background: #020408; border: 1px solid var(--rim-strong); border-radius: 12px; overflow: hidden; aspect-ratio: 16 / 9; }
  canvas#fmv-canvas, video#fmv-video { width: 100%; height: 100%; display: block; background: #000; object-fit: contain; }
  .hidden { display: none !important; }
  .scrubber { width: 100%; accent-color: var(--accent); cursor: pointer; }
  .dropzone {
    border: 1px dashed rgba(212, 168, 67, 0.35); border-radius: 10px; padding: 0.75rem 0.92rem;
    background: rgba(212, 168, 67, 0.05); font-size: 0.82rem; color: #f5d07a; cursor: pointer; text-align: center;
  }
  .telem-card {
    background: var(--surface-inset); border: 1px solid var(--rim); border-radius: 12px;
    padding: 0.95rem; display: grid; gap: 0.52rem; font: 500 0.8rem ui-monospace, SFMono-Regular, Menlo, monospace;
  }
  .telem-row { display: flex; justify-content: space-between; gap: 0.6rem; border-bottom: 1px solid var(--rim); padding-bottom: 0.32rem; color: var(--text-muted); }
  .telem-row span:last-child { color: var(--text); }
  .marker-list { display: flex; flex-wrap: wrap; gap: 0.4rem; }
  .calc-box { background: var(--surface-inset); border: 1px solid var(--rim); border-radius: 12px; padding: 0.95rem 1.05rem; display: grid; gap: 0.8rem; }
  .calc-inputs { display: grid; grid-template-columns: repeat(auto-fit, minmax(190px, 1fr)); gap: 0.8rem; }
  .calc-inputs label { display: grid; gap: 0.28rem; font-size: 0.81rem; color: var(--text-muted); }
  .calc-inputs input[type="range"] { accent-color: var(--accent); }
  .cost-row {
    background: var(--surface-inset); border: 1px solid var(--rim); border-radius: 11px; padding: 0.84rem 0.98rem;
    display: grid; grid-template-columns: 1.2fr 1fr 1fr 0.95fr; gap: 0.78rem; font-size: 0.84rem; color: var(--text-muted);
  }
  .cost-row strong { color: var(--text); }
  .save-txt { color: #6ee7b7; font-weight: 600; }
  .gate-banner {
    background: var(--accent-soft); border: 1px solid rgba(212, 168, 67, 0.32); border-radius: 11px;
    padding: 0.78rem 0.98rem; display: flex; justify-content: space-between; align-items: center; flex-wrap: wrap; gap: 0.65rem; font-size: 0.85rem;
  }
  .gate-banner.pass-banner { background: rgba(16, 185, 129, 0.1); border-color: rgba(16, 185, 129, 0.35); color: #d1fae5; }
  .matrix-grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(245px, 1fr)); gap: 0.72rem; }
  .matrix-card {
    background: var(--surface-inset); border: 1px solid var(--rim); border-radius: 12px;
    padding: 0.85rem 0.95rem; display: grid; gap: 0.46rem; font-size: 0.82rem; transition: border-color 180ms ease;
  }
  .matrix-card:hover { border-color: var(--rim-strong); }
  .matrix-active { border-color: rgba(212, 168, 67, 0.5); }
  .matrix-meta { font-size: 0.77rem; color: var(--text-muted); word-break: break-all; }
  .badge-chip {
    font: 600 0.69rem ui-monospace, SFMono-Regular, Menlo, monospace; padding: 0.18rem 0.54rem;
    border-radius: 999px; background: rgba(255, 255, 255, 0.06); border: 1px solid var(--rim); color: var(--text-muted);
  }
  .audit-stack { display: grid; gap: 0.58rem; }
  .pm-scorecard {
    background: rgba(16, 185, 129, 0.09); border: 1px solid rgba(16, 185, 129, 0.35); border-radius: 12px;
    padding: 0.92rem 1.05rem; display: grid; gap: 0.5rem;
  }
  .pm-scorecard-head { display: flex; flex-wrap: wrap; align-items: center; gap: 0.55rem; color: #6ee7b7; font-size: 0.94rem; }
  .pm-scorecard-plain {
    background: rgba(9, 10, 15, 0.65); border: 1px solid var(--rim); border-radius: 9px;
    padding: 0.65rem 0.85rem; color: var(--text); font-size: 0.84rem; line-height: 1.52;
  }
  .pm-scorecard-note { font-size: 0.78rem; color: #a7f3d0; }
  .audit-pass-badge, .audit-protected-badge {
    font: 600 0.69rem ui-monospace, SFMono-Regular, Menlo, monospace; padding: 0.2rem 0.56rem;
    border-radius: 999px; text-transform: uppercase;
  }
  .audit-pass-badge { background: var(--ok-soft); border: 1px solid rgba(16, 185, 129, 0.35); color: #6ee7b7; }
  .audit-protected-badge { background: rgba(20, 184, 166, 0.16); border: 1px solid rgba(20, 184, 166, 0.35); color: #5eead4; }
  .http-pill {
    font: 600 0.68rem ui-monospace, SFMono-Regular, Menlo, monospace; padding: 0.18rem 0.48rem;
    border-radius: 6px; background: rgba(255, 255, 255, 0.06); border: 1px solid var(--rim); color: var(--text-muted);
  }
  .audit-item { border-radius: 10px; padding: 0.78rem 0.92rem; font-size: 0.82rem; display: grid; gap: 0.32rem; border: 1px solid var(--rim); }
  .audit-ok { background: rgba(16, 185, 129, 0.07); border-inline-start: 3px solid var(--ok); }
  .audit-protected { background: rgba(20, 184, 166, 0.07); border-inline-start: 3px solid #14b8a6; }
  .audit-head { display: flex; flex-wrap: wrap; align-items: center; gap: 0.45rem; }
  .audit-scenario { color: var(--text); font-size: 0.83rem; }
  .audit-impact { color: #cbd5e1; font-size: 0.81rem; line-height: 1.48; }
  .audit-tech { color: var(--text-dim); font-size: 0.75rem; border-top: 1px solid var(--rim); padding-top: 0.32rem; margin-top: 0.1rem; word-break: break-word; }
  .cold-start-strip { background: var(--surface); border: 1px solid var(--rim); border-radius: 14px; padding: 0.85rem 1.15rem; display: grid; gap: 0.65rem; font-size: 0.83rem; }
  .cold-steps { display: grid; grid-template-columns: repeat(auto-fit, minmax(235px, 1fr)); gap: 0.6rem; }
  .cold-step { background: var(--surface-inset); border: 1px solid var(--rim); border-radius: 10px; padding: 0.65rem 0.8rem; color: var(--text-muted); line-height: 1.48; }
  .cold-step strong { color: var(--text); }
  abbr[title] { text-decoration: underline dotted rgba(212, 168, 67, 0.65); text-underline-offset: 3px; cursor: help; color: var(--text); }
  .glossary-panel { background: var(--surface); border: 1px solid var(--rim); border-radius: 14px; padding: 0.82rem 1.1rem; font-size: 0.83rem; }
  .glossary-summary { list-style: none; cursor: pointer; display: flex; justify-content: space-between; align-items: center; flex-wrap: wrap; gap: 0.5rem; color: var(--text); }
  .glossary-summary::-webkit-details-marker { display: none; }
  .glossary-grid { margin-top: 0.82rem; display: grid; grid-template-columns: repeat(auto-fit, minmax(290px, 1fr)); gap: 0.58rem; }
  .glossary-card { background: var(--surface-inset); border: 1px solid var(--rim); border-radius: 10px; padding: 0.65rem 0.8rem; display: grid; gap: 0.22rem; }
  .glossary-term { color: #f5d07a; font-size: 0.81rem; }
  .glossary-formal { color: var(--text); font-weight: 500; }
  .glossary-plain { color: var(--text-muted); font-size: 0.78rem; line-height: 1.46; }
  code { font-family: ui-monospace, SFMono-Regular, Menlo, monospace; font-size: 0.88em; color: #e2e8f0; }
  a { color: #f5d07a; text-decoration-color: rgba(245, 208, 122, 0.35); text-underline-offset: 3px; }
  a:hover { color: #fde68a; }
  @media (max-width: 860px) { .fmv-grid, .cost-row, .diff-grid { grid-template-columns: 1fr; } .topnav { display: none; } }
`;
