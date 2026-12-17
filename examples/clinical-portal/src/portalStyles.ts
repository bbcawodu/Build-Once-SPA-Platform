/** Linear/Stripe-grade obsidian enterprise stylesheet for the regulated Clinical Portal demo. */
export const CLINICAL_PORTAL_STYLES = `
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
    --accent: #10b981;
    --accent-soft: rgba(16, 185, 129, 0.12);
    --danger: #f43f5e;
    --danger-soft: rgba(244, 63, 94, 0.09);
    --warn: #d4a843;
    --warn-soft: rgba(212, 168, 67, 0.1);
  }
  * { box-sizing: border-box; }
  html { scroll-behavior: smooth; }
  body {
    margin: 0;
    background: var(--bg);
    background-image: radial-gradient(ellipse 80% 42% at 50% -8%, rgba(16, 185, 129, 0.07), transparent 68%);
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
  .banner {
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
  .sub { margin: 0; color: var(--text-muted); max-width: 720px; font-size: 0.96rem; line-height: 1.65; }
  .sub strong { color: var(--text); font-weight: 600; }
  .pill {
    display: inline-flex;
    align-items: center;
    gap: 0.42rem;
    padding: 0.34rem 0.78rem;
    border-radius: 999px;
    font: 600 0.73rem ui-monospace, SFMono-Regular, Menlo, monospace;
    background: var(--accent-soft);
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
  .panel h2 {
    margin: 0;
    font-size: 1.08rem;
    font-weight: 600;
    letter-spacing: -0.015em;
    color: var(--text);
  }
  .btn-row { display: flex; flex-wrap: wrap; gap: 0.5rem; align-items: center; }
  button {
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
  button:hover { background: var(--surface-hover); border-color: rgba(255, 255, 255, 0.24); }
  button:focus-visible, a:focus-visible, input:focus-visible {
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
  .diff-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 0.85rem; }
  .diff-card { border-radius: 12px; padding: 0.95rem 1.05rem; display: grid; gap: 0.45rem; font-size: 0.84rem; color: var(--text-muted); }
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
  .kv-val { font: 500 0.83rem ui-monospace, SFMono-Regular, Menlo, monospace; color: var(--text); word-break: break-all; }
  .gate-box {
    background: var(--warn-soft);
    border: 1px solid rgba(212, 168, 67, 0.3);
    border-radius: 11px;
    padding: 0.85rem 1.05rem;
    display: flex;
    justify-content: space-between;
    align-items: center;
    flex-wrap: wrap;
    gap: 0.75rem;
    font-size: 0.86rem;
  }
  .case-list { display: grid; gap: 0.55rem; }
  .case-row {
    display: flex;
    justify-content: space-between;
    align-items: center;
    flex-wrap: wrap;
    gap: 0.65rem;
    padding: 0.78rem 0.95rem;
    border-radius: 11px;
    background: var(--surface-inset);
    border: 1px solid var(--rim);
  }
  .case-id { font: 600 0.78rem ui-monospace, SFMono-Regular, Menlo, monospace; color: #6ee7b7; margin-inline-end: 0.55rem; }
  .badge {
    font: 600 0.7rem ui-monospace, SFMono-Regular, Menlo, monospace;
    padding: 0.2rem 0.56rem;
    border-radius: 999px;
    text-transform: uppercase;
    background: rgba(255, 255, 255, 0.07);
    color: var(--text-muted);
  }
  .badge.completed { background: var(--accent-soft); color: #6ee7b7; }
  .badge.pending { background: var(--warn-soft); color: #fcd34d; }
  .badge.denied { background: rgba(244, 63, 94, 0.16); color: #fda4af; }
  .subhead-row { display: flex; justify-content: space-between; align-items: center; flex-wrap: wrap; gap: 0.65rem; }
  .subhead-row h3 { margin: 0; font-size: 0.92rem; font-weight: 600; color: var(--text); }
  .hint-txt { margin: 0; font-size: 0.85rem; color: var(--text-muted); }
  .matrix-grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(290px, 1fr)); gap: 0.75rem; }
  .matrix-card {
    background: var(--surface-inset);
    border: 1px solid var(--rim);
    border-radius: 12px;
    padding: 0.9rem 1rem;
    display: grid;
    gap: 0.5rem;
    transition: border-color 180ms ease;
  }
  .matrix-card:hover { border-color: var(--rim-strong); }
  .matrix-top { display: flex; justify-content: space-between; align-items: center; gap: 0.5rem; font-size: 0.88rem; }
  .matrix-meta { font-size: 0.78rem; color: var(--text-muted); }
  .pk-tag {
    background: rgba(255, 255, 255, 0.06);
    color: #cbd5e1;
    padding: 0.14rem 0.42rem;
    border-radius: 5px;
    font: 500 0.73rem ui-monospace, SFMono-Regular, Menlo, monospace;
  }
  .policy-box { background: var(--surface-inset); border: 1px solid var(--rim-strong); border-radius: 12px; padding: 0.95rem 1.05rem; display: grid; gap: 0.65rem; font-size: 0.85rem; }
  .split-tables { display: grid; grid-template-columns: 1fr 1fr; gap: 0.9rem; }
  .partition-col { border-radius: 12px; padding: 0.95rem; display: grid; gap: 0.6rem; align-content: start; }
  .partition-col h3 { margin: 0; font-size: 0.86rem; font-weight: 600; }
  .allow-col { background: rgba(16, 185, 129, 0.05); border: 1px solid rgba(16, 185, 129, 0.24); }
  .block-col { background: rgba(244, 63, 94, 0.05); border: 1px solid rgba(244, 63, 94, 0.24); }
  .blocked-row { border-color: rgba(244, 63, 94, 0.22); background: rgba(24, 12, 17, 0.72); }
  .danger-btn { border-color: rgba(244, 63, 94, 0.42); background: rgba(244, 63, 94, 0.14); color: #fecdd3; }
  .danger-btn:hover { background: rgba(244, 63, 94, 0.24); border-color: rgba(244, 63, 94, 0.6); }
  .audit-panel { background: var(--surface-inset); border: 1px solid var(--rim); border-radius: 12px; padding: 0.95rem 1.05rem; display: grid; gap: 0.6rem; }
  .audit-empty { font-size: 0.83rem; color: var(--text-muted); }
  .audit-row { border-radius: 9px; padding: 0.7rem 0.85rem; display: grid; gap: 0.28rem; font-size: 0.81rem; }
  .audit-allow { background: rgba(16, 185, 129, 0.08); border-inline-start: 2px solid var(--accent); }
  .audit-deny { background: var(--danger-soft); border-inline-start: 2px solid var(--danger); }
  .audit-head { display: flex; flex-wrap: wrap; align-items: center; gap: 0.45rem; }
  .audit-meta { color: var(--text-muted); font-size: 0.77rem; }
  .audit-plain { color: var(--text); font-size: 0.8rem; }
  .cold-start-strip {
    background: var(--surface);
    border: 1px solid var(--rim);
    border-radius: 16px;
    padding: 1.1rem 1.35rem;
    display: grid;
    gap: 0.8rem;
    font-size: 0.84rem;
  }
  .cold-steps { display: grid; grid-template-columns: repeat(auto-fit, minmax(240px, 1fr)); gap: 0.65rem; }
  .cold-step {
    background: var(--surface-inset);
    border: 1px solid var(--rim);
    border-radius: 10px;
    padding: 0.72rem 0.85rem;
    color: var(--text-muted);
    line-height: 1.5;
  }
  .cold-step strong { color: var(--text); }
  code { font-family: ui-monospace, SFMono-Regular, Menlo, monospace; font-size: 0.88em; color: #e2e8f0; }
  input[type="range"] { accent-color: var(--accent); }
  a { color: #6ee7b7; text-decoration-color: rgba(110, 231, 183, 0.35); text-underline-offset: 3px; }
  a:hover { color: #a7f3d0; }
  @media (max-width: 860px) {
    .diff-grid, .split-tables { grid-template-columns: 1fr; }
    .topnav { display: none; }
  }
`;
