/** Linear/Stripe-grade obsidian enterprise stylesheet for the GovCloud & Flight-Test FMV console. */
export const MISSION_CONSOLE_STYLES = `
  :root {
    --bg: #090a0f;
    --surface: #11131a;
    --surface-inset: #0c0e14;
    --surface-hover: #171a24;
    --rim: rgba(255, 255, 255, 0.08);
    --rim-strong: rgba(255, 255, 255, 0.16);
    --text: #f8fafc;
    --text-muted: #94a3b8;
    --text-dim: #64748b;
    --accent: #d4a843;
    --accent-soft: rgba(212, 168, 67, 0.12);
    --ok: #10b981;
    --ok-soft: rgba(16, 185, 129, 0.1);
    --danger: #f43f5e;
    --danger-soft: rgba(244, 63, 94, 0.09);
  }
  * { box-sizing: border-box; }
  html { scroll-behavior: smooth; }
  body {
    margin: 0;
    background: var(--bg);
    background-image: radial-gradient(ellipse 80% 42% at 50% -8%, rgba(212, 168, 67, 0.07), transparent 68%);
    color: var(--text);
    font: 400 15px/1.6 -apple-system, BlinkMacSystemFont, 'Inter', 'Segoe UI', sans-serif;
    -webkit-font-smoothing: antialiased;
  }
  .topbar {
    position: sticky;
    top: 0;
    z-index: 40;
    background: rgba(9, 10, 15, 0.8);
    backdrop-filter: blur(18px);
    -webkit-backdrop-filter: blur(18px);
    border-bottom: 1px solid var(--rim);
  }
  .topbar-inner {
    width: min(1140px, 100% - 32px);
    margin: 0 auto;
    height: 60px;
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 1rem;
  }
  .brand {
    display: inline-flex;
    align-items: center;
    gap: 0.65rem;
    font-weight: 600;
    font-size: 0.92rem;
    letter-spacing: -0.01em;
    color: var(--text);
    text-decoration: none;
  }
  .brand-mark {
    width: 28px;
    height: 28px;
    border-radius: 8px;
    display: grid;
    place-items: center;
    background: var(--surface);
    border: 1px solid var(--rim-strong);
    color: var(--accent);
  }
  .topnav { display: flex; align-items: center; gap: 0.25rem; flex-wrap: wrap; }
  .topnav a {
    color: var(--text-muted);
    text-decoration: none;
    font-size: 0.82rem;
    font-weight: 500;
    padding: 0.36rem 0.72rem;
    border-radius: 8px;
    transition: color 180ms ease, background 180ms ease;
  }
  .topnav a:hover { color: var(--text); background: rgba(255, 255, 255, 0.05); }
  .wrap { width: min(1140px, 100% - 32px); margin: 0 auto; padding: 2.25rem 0 4rem; display: grid; gap: 1.5rem; }
  .hero {
    padding: 0 0 1.6rem;
    border-bottom: 1px solid var(--rim);
    display: flex;
    justify-content: space-between;
    align-items: flex-end;
    flex-wrap: wrap;
    gap: 1.25rem;
  }
  .kicker {
    display: inline-flex;
    align-items: center;
    gap: 0.45rem;
    font: 600 0.72rem/1 ui-monospace, SFMono-Regular, Menlo, monospace;
    letter-spacing: 0.14em;
    text-transform: uppercase;
    color: var(--accent);
    margin-bottom: 0.7rem;
  }
  h1 {
    margin: 0 0 0.55rem;
    font-size: clamp(1.75rem, 3.2vw, 2.45rem);
    font-weight: 700;
    letter-spacing: -0.03em;
    line-height: 1.12;
  }
  .sub { margin: 0; color: var(--text-muted); max-width: 740px; font-size: 0.95rem; line-height: 1.65; }
  .sub strong { color: var(--text); font-weight: 600; }
  .status-pill {
    display: inline-flex;
    align-items: center;
    gap: 0.4rem;
    padding: 0.34rem 0.78rem;
    border-radius: 999px;
    font: 600 0.72rem ui-monospace, SFMono-Regular, Menlo, monospace;
    background: var(--ok-soft);
    border: 1px solid rgba(16, 185, 129, 0.28);
    color: #6ee7b7;
    text-decoration: none;
    white-space: nowrap;
  }
  .panel {
    background: var(--surface);
    border: 1px solid var(--rim);
    border-radius: 16px;
    padding: 1.35rem 1.45rem;
    display: grid;
    gap: 1rem;
  }
  .panel-head { display: flex; justify-content: space-between; align-items: center; flex-wrap: wrap; gap: 0.65rem; }
  .panel h2 {
    margin: 0;
    font-size: 1.08rem;
    font-weight: 600;
    letter-spacing: -0.015em;
    color: var(--text);
  }
  .problem-note {
    margin: 0;
    padding: 0.78rem 1rem;
    border-radius: 10px;
    background: var(--surface-inset);
    border: 1px solid var(--rim);
    border-inline-start: 2px solid var(--accent);
    color: var(--text-muted);
    font-size: 0.86rem;
  }
  .problem-note strong { color: var(--text); }
  .btn-row { display: flex; flex-wrap: wrap; gap: 0.5rem; align-items: center; }
  button, select {
    padding: 0.5rem 0.92rem;
    border-radius: 9px;
    border: 1px solid var(--rim-strong);
    background: rgba(255, 255, 255, 0.035);
    color: var(--text);
    font-weight: 500;
    font-size: 0.83rem;
    cursor: pointer;
    transition: background 180ms ease, border-color 180ms ease, transform 180ms cubic-bezier(0.22, 1, 0.36, 1);
  }
  button:hover, select:hover { border-color: rgba(255, 255, 255, 0.24); background: var(--surface-hover); }
  button:focus-visible, select:focus-visible, a:focus-visible, input:focus-visible {
    outline: 2px solid var(--accent);
    outline-offset: 2px;
  }
  button.active, button.primary {
    background: #f8fafc;
    color: #090a0f;
    border-color: #f8fafc;
    font-weight: 600;
  }
  button.active:hover, button.primary:hover { background: #e2e8f0; border-color: #e2e8f0; }
  button.secondary-cta {
    background: var(--accent-soft);
    border-color: rgba(212, 168, 67, 0.35);
    color: #f5d07a;
  }
  button.secondary-cta:hover { background: rgba(212, 168, 67, 0.2); border-color: rgba(212, 168, 67, 0.5); }
  .diff-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 0.85rem; }
  .diff-card {
    border-radius: 12px;
    padding: 0.95rem 1.05rem;
    display: grid;
    gap: 0.45rem;
    font-size: 0.84rem;
    color: var(--text-muted);
  }
  .diff-fail { background: var(--danger-soft); border: 1px solid rgba(244, 63, 94, 0.25); }
  .diff-pass { background: rgba(16, 185, 129, 0.07); border: 1px solid rgba(16, 185, 129, 0.25); }
  .diff-title { font: 600 0.72rem ui-monospace, SFMono-Regular, Menlo, monospace; text-transform: uppercase; letter-spacing: 0.09em; }
  .diff-fail .diff-title { color: #fda4af; }
  .diff-pass .diff-title { color: #6ee7b7; }
  .diff-code {
    font: 500 0.77rem ui-monospace, SFMono-Regular, Menlo, monospace;
    background: rgba(9, 10, 15, 0.85);
    border: 1px solid var(--rim);
    color: var(--text);
    padding: 0.52rem 0.72rem;
    border-radius: 8px;
    word-break: break-all;
  }
  .kv-grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(220px, 1fr)); gap: 0.75rem; }
  .kv-box {
    background: var(--surface-inset);
    border: 1px solid var(--rim);
    border-radius: 11px;
    padding: 0.78rem 0.92rem;
  }
  .kv-label {
    display: block;
    font: 600 0.68rem ui-monospace, SFMono-Regular, Menlo, monospace;
    text-transform: uppercase;
    letter-spacing: 0.09em;
    color: var(--text-dim);
    margin-bottom: 0.26rem;
  }
  .kv-val { font: 500 0.82rem ui-monospace, SFMono-Regular, Menlo, monospace; color: var(--text); word-break: break-all; }
  .fmv-grid { display: grid; grid-template-columns: 1.45fr 0.85fr; gap: 1rem; align-items: start; }
  .viewport {
    position: relative;
    background: #020408;
    border: 1px solid var(--rim-strong);
    border-radius: 12px;
    overflow: hidden;
    aspect-ratio: 16 / 9;
  }
  canvas#fmv-canvas, video#fmv-video { width: 100%; height: 100%; display: block; background: #000; object-fit: contain; }
  .hidden { display: none !important; }
  .scrubber { width: 100%; accent-color: var(--accent); cursor: pointer; }
  .dropzone {
    border: 1px dashed rgba(212, 168, 67, 0.35);
    border-radius: 10px;
    padding: 0.78rem 0.95rem;
    background: rgba(212, 168, 67, 0.05);
    font-size: 0.82rem;
    color: #f5d07a;
    cursor: pointer;
    text-align: center;
  }
  .telem-card {
    background: var(--surface-inset);
    border: 1px solid var(--rim);
    border-radius: 12px;
    padding: 1rem;
    display: grid;
    gap: 0.55rem;
    font: 500 0.8rem ui-monospace, SFMono-Regular, Menlo, monospace;
  }
  .telem-row { display: flex; justify-content: space-between; gap: 0.6rem; border-bottom: 1px solid var(--rim); padding-bottom: 0.35rem; color: var(--text-muted); }
  .telem-row span:last-child { color: var(--text); }
  .marker-list { display: flex; flex-wrap: wrap; gap: 0.4rem; }
  .calc-box {
    background: var(--surface-inset);
    border: 1px solid var(--rim);
    border-radius: 12px;
    padding: 1rem 1.1rem;
    display: grid;
    gap: 0.85rem;
  }
  .calc-inputs { display: grid; grid-template-columns: repeat(auto-fit, minmax(190px, 1fr)); gap: 0.85rem; }
  .calc-inputs label { display: grid; gap: 0.3rem; font-size: 0.81rem; color: var(--text-muted); }
  .calc-inputs input[type="range"] { accent-color: var(--accent); }
  .cost-row {
    background: var(--surface-inset);
    border: 1px solid var(--rim);
    border-radius: 11px;
    padding: 0.88rem 1rem;
    display: grid;
    grid-template-columns: 1.2fr 1fr 1fr 0.95fr;
    gap: 0.8rem;
    font-size: 0.84rem;
    color: var(--text-muted);
  }
  .cost-row strong { color: var(--text); }
  .save-txt { color: #6ee7b7; font-weight: 600; }
  .gate-banner {
    background: var(--accent-soft);
    border: 1px solid rgba(212, 168, 67, 0.32);
    border-radius: 11px;
    padding: 0.82rem 1rem;
    display: flex;
    justify-content: space-between;
    align-items: center;
    flex-wrap: wrap;
    gap: 0.65rem;
    font-size: 0.85rem;
  }
  .matrix-grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(245px, 1fr)); gap: 0.75rem; }
  .matrix-card {
    background: var(--surface-inset);
    border: 1px solid var(--rim);
    border-radius: 12px;
    padding: 0.88rem 0.98rem;
    display: grid;
    gap: 0.48rem;
    font-size: 0.82rem;
    transition: border-color 180ms ease;
  }
  .matrix-card:hover { border-color: var(--rim-strong); }
  .matrix-active { border-color: rgba(212, 168, 67, 0.5); }
  .matrix-meta { font-size: 0.77rem; color: var(--text-muted); word-break: break-all; }
  .badge-chip {
    font: 600 0.69rem ui-monospace, SFMono-Regular, Menlo, monospace;
    padding: 0.18rem 0.54rem;
    border-radius: 999px;
    background: rgba(255, 255, 255, 0.06);
    border: 1px solid var(--rim);
    color: var(--text-muted);
  }
  .audit-stack { display: grid; gap: 0.5rem; }
  .audit-item { border-radius: 9px; padding: 0.68rem 0.85rem; font-size: 0.8rem; display: grid; gap: 0.22rem; }
  .audit-ok { background: rgba(16, 185, 129, 0.08); border-inline-start: 2px solid var(--ok); }
  .audit-block { background: var(--accent-soft); border-inline-start: 2px solid var(--accent); }
  .cold-start-strip {
    background: var(--surface);
    border: 1px solid var(--rim);
    border-radius: 16px;
    padding: 1.1rem 1.35rem;
    display: grid;
    gap: 0.8rem;
    font-size: 0.83rem;
  }
  .cold-steps { display: grid; grid-template-columns: repeat(auto-fit, minmax(235px, 1fr)); gap: 0.65rem; }
  .cold-step {
    background: var(--surface-inset);
    border: 1px solid var(--rim);
    border-radius: 10px;
    padding: 0.72rem 0.85rem;
    color: var(--text-muted);
    line-height: 1.5;
  }
  .cold-step strong { color: var(--text); }
  abbr[title] { text-decoration: underline dotted rgba(212, 168, 67, 0.65); text-underline-offset: 3px; cursor: help; color: var(--text); }
  .glossary-panel { background: var(--surface); border: 1px solid var(--rim); border-radius: 14px; padding: 0.85rem 1.15rem; font-size: 0.83rem; }
  .glossary-summary { list-style: none; cursor: pointer; display: flex; justify-content: space-between; align-items: center; flex-wrap: wrap; gap: 0.5rem; color: var(--text); }
  .glossary-summary::-webkit-details-marker { display: none; }
  .glossary-grid { margin-top: 0.85rem; display: grid; grid-template-columns: repeat(auto-fit, minmax(290px, 1fr)); gap: 0.6rem; }
  .glossary-card { background: var(--surface-inset); border: 1px solid var(--rim); border-radius: 10px; padding: 0.68rem 0.82rem; display: grid; gap: 0.24rem; }
  .glossary-term { color: #f5d07a; font-size: 0.81rem; }
  .glossary-formal { color: var(--text); font-weight: 500; }
  .glossary-plain { color: var(--text-muted); font-size: 0.78rem; line-height: 1.48; }
  code { font-family: ui-monospace, SFMono-Regular, Menlo, monospace; font-size: 0.88em; color: #e2e8f0; }
  a { color: #f5d07a; text-decoration-color: rgba(245, 208, 122, 0.35); text-underline-offset: 3px; }
  a:hover { color: #fde68a; }
  @media (max-width: 860px) {
    .fmv-grid, .cost-row, .diff-grid { grid-template-columns: 1fr; }
    .topnav { display: none; }
  }
`;
