/** High-contrast aerospace & GovCloud telemetry console stylesheet. */
export const MISSION_CONSOLE_STYLES = `
  * { box-sizing: border-box; }
  body {
    margin: 0;
    background: #050a11;
    color: #e8f1fb;
    font: 400 15px/1.6 system-ui, -apple-system, 'Segoe UI', sans-serif;
  }
  .wrap { width: min(1140px, 100% - 32px); margin: 0 auto; padding: 1.4rem 0 3rem; display: grid; gap: 1.25rem; }
  .hero {
    background: linear-gradient(135deg, #0b1624, #10243a);
    border: 1px solid rgba(56, 217, 245, 0.36);
    border-radius: 16px;
    padding: 1.35rem 1.5rem;
    display: flex;
    justify-content: space-between;
    align-items: flex-start;
    flex-wrap: wrap;
    gap: 1rem;
  }
  .kicker {
    font: 700 0.72rem/1 ui-monospace, monospace;
    letter-spacing: 0.14em;
    text-transform: uppercase;
    color: #38d9f5;
    margin-bottom: 0.45rem;
  }
  h1 { margin: 0 0 0.4rem; font-size: clamp(1.45rem, 2.8vw, 2.05rem); line-height: 1.15; }
  .sub { margin: 0; color: #9db8d4; max-width: 740px; font-size: 0.91rem; }
  .status-pill {
    padding: 0.36rem 0.78rem;
    border-radius: 999px;
    font: 700 0.73rem ui-monospace, monospace;
    background: rgba(34, 197, 94, 0.14);
    border: 1px solid rgba(34, 197, 94, 0.46);
    color: #86efac;
  }
  .panel {
    background: #0b1421;
    border: 1px solid rgba(148, 184, 218, 0.22);
    border-radius: 14px;
    padding: 1.15rem 1.3rem;
    display: grid;
    gap: 0.9rem;
  }
  .panel-head { display: flex; justify-content: space-between; align-items: center; flex-wrap: wrap; gap: 0.6rem; }
  .panel h2 { margin: 0; font-size: 1.06rem; color: #f5b942; }
  .problem-note {
    margin: 0;
    padding: 0.7rem 0.9rem;
    border-radius: 10px;
    background: rgba(56, 217, 245, 0.07);
    border-left: 3px solid #38d9f5;
    color: #c8def2;
    font-size: 0.87rem;
  }
  .btn-row { display: flex; flex-wrap: wrap; gap: 0.5rem; align-items: center; }
  button, select {
    padding: 0.48rem 0.88rem;
    border-radius: 9px;
    border: 1px solid rgba(56, 217, 245, 0.34);
    background: #122236;
    color: #dbeafe;
    font-weight: 700;
    font-size: 0.82rem;
    cursor: pointer;
    transition: background 120ms ease, border-color 120ms ease, transform 80ms ease;
  }
  button:hover { border-color: #38d9f5; background: #19314d; }
  button.active, button.primary {
    background: linear-gradient(120deg, #38d9f5, #22c55e);
    color: #04121d;
    border-color: #86efac;
    box-shadow: 0 0 0 2px rgba(56, 217, 245, 0.28);
  }
  button.secondary-cta { background: #1c2c42; border-color: rgba(245, 185, 66, 0.6); color: #fde68a; }
  .diff-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 0.8rem; }
  .diff-card {
    border-radius: 11px;
    padding: 0.85rem 1rem;
    display: grid;
    gap: 0.45rem;
    font-size: 0.84rem;
  }
  .diff-fail { background: rgba(239, 68, 68, 0.08); border: 1px solid rgba(239, 68, 68, 0.42); }
  .diff-pass { background: rgba(34, 197, 94, 0.08); border: 1px solid rgba(34, 197, 94, 0.42); }
  .diff-title { font: 700 0.74rem ui-monospace, monospace; text-transform: uppercase; letter-spacing: 0.08em; }
  .diff-fail .diff-title { color: #fca5a5; }
  .diff-pass .diff-title { color: #86efac; }
  .diff-code {
    font: 600 0.78rem ui-monospace, monospace;
    background: rgba(2, 6, 12, 0.72);
    padding: 0.48rem 0.65rem;
    border-radius: 7px;
    word-break: break-all;
  }
  .kv-grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(220px, 1fr)); gap: 0.7rem; }
  .kv-box {
    background: #070e18;
    border: 1px solid rgba(148, 184, 218, 0.16);
    border-radius: 10px;
    padding: 0.68rem 0.82rem;
  }
  .kv-label {
    display: block;
    font: 700 0.67rem ui-monospace, monospace;
    text-transform: uppercase;
    letter-spacing: 0.08em;
    color: #7ea3c4;
    margin-bottom: 0.2rem;
  }
  .kv-val { font: 600 0.81rem ui-monospace, monospace; color: #eef6ff; word-break: break-all; }
  .fmv-grid { display: grid; grid-template-columns: 1.45fr 0.85fr; gap: 1rem; align-items: start; }
  .viewport {
    position: relative;
    background: #02050a;
    border: 1px solid rgba(56, 217, 245, 0.4);
    border-radius: 12px;
    overflow: hidden;
    aspect-ratio: 16 / 9;
  }
  canvas#fmv-canvas, video#fmv-video { width: 100%; height: 100%; display: block; background: #000; object-fit: contain; }
  .hidden { display: none !important; }
  .scrubber { width: 100%; accent-color: #38d9f5; cursor: pointer; }
  .dropzone {
    border: 1.5px dashed rgba(245, 185, 66, 0.55);
    border-radius: 10px;
    padding: 0.72rem 0.9rem;
    background: rgba(245, 185, 66, 0.07);
    font-size: 0.82rem;
    color: #fde68a;
    cursor: pointer;
    text-align: center;
  }
  .telem-card {
    background: #070e18;
    border: 1px solid rgba(148, 184, 218, 0.2);
    border-radius: 12px;
    padding: 0.9rem;
    display: grid;
    gap: 0.52rem;
    font: 600 0.8rem ui-monospace, monospace;
  }
  .telem-row { display: flex; justify-content: space-between; gap: 0.6rem; border-bottom: 1px dashed rgba(148, 184, 218, 0.16); padding-bottom: 0.3rem; }
  .marker-list { display: flex; flex-wrap: wrap; gap: 0.4rem; }
  .calc-box {
    background: #07111e;
    border: 1px solid rgba(56, 217, 245, 0.3);
    border-radius: 12px;
    padding: 0.95rem 1.05rem;
    display: grid;
    gap: 0.8rem;
  }
  .calc-inputs { display: grid; grid-template-columns: repeat(auto-fit, minmax(190px, 1fr)); gap: 0.8rem; }
  .calc-inputs label { display: grid; gap: 0.28rem; font-size: 0.8rem; color: #9db8d4; }
  .cost-row {
    background: #070e18;
    border: 1px solid rgba(148, 184, 218, 0.18);
    border-radius: 10px;
    padding: 0.82rem 0.95rem;
    display: grid;
    grid-template-columns: 1.2fr 1fr 1fr 0.95fr;
    gap: 0.75rem;
    font-size: 0.84rem;
  }
  .save-txt { color: #86efac; font-weight: 700; }
  .gate-banner {
    background: rgba(245, 185, 66, 0.12);
    border: 1px solid rgba(245, 185, 66, 0.48);
    border-radius: 10px;
    padding: 0.75rem 0.95rem;
    display: flex;
    justify-content: space-between;
    align-items: center;
    flex-wrap: wrap;
    gap: 0.65rem;
  }
  .matrix-grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(245px, 1fr)); gap: 0.7rem; }
  .matrix-card { background: #070e18; border: 1px solid rgba(148, 184, 218, 0.22); border-radius: 10px; padding: 0.78rem 0.88rem; display: grid; gap: 0.42rem; font-size: 0.82rem; }
  .matrix-active { border-color: #38d9f5; box-shadow: 0 0 0 1px rgba(56, 217, 245, 0.35); }
  .matrix-meta { font-size: 0.77rem; color: #9ec0de; word-break: break-all; }
  .badge-chip { font: 700 0.69rem ui-monospace, monospace; padding: 0.16rem 0.48rem; border-radius: 999px; background: rgba(56, 217, 245, 0.14); color: #7dd3fc; }
  .audit-stack { display: grid; gap: 0.45rem; }
  .audit-item { border-radius: 8px; padding: 0.62rem 0.8rem; font-size: 0.8rem; display: grid; gap: 0.2rem; }
  .audit-ok { background: rgba(34, 197, 94, 0.09); border-left: 3px solid #22c55e; }
  .audit-block { background: rgba(245, 185, 66, 0.11); border-left: 3px solid #f5b942; }
  .cold-start-strip { background: #0d1d31; border: 1px solid rgba(56, 217, 245, 0.42); border-inline-start: 4px solid #38d9f5; border-radius: 12px; padding: 0.85rem 1rem; display: grid; gap: 0.6rem; font-size: 0.82rem; }
  .cold-steps { display: grid; grid-template-columns: repeat(auto-fit, minmax(230px, 1fr)); gap: 0.55rem; }
  .cold-step { background: rgba(5, 11, 20, 0.68); border: 1px solid rgba(148, 184, 218, 0.2); border-radius: 8px; padding: 0.55rem 0.7rem; color: #c8def2; }
  abbr[title] { text-decoration: underline dotted #38d9f5; text-underline-offset: 3px; cursor: help; }
  .glossary-panel { background: #0a1524; border: 1px solid rgba(148, 184, 218, 0.28); border-radius: 12px; padding: 0.72rem 0.95rem; font-size: 0.82rem; }
  .glossary-summary { list-style: none; cursor: pointer; display: flex; justify-content: space-between; align-items: center; flex-wrap: wrap; gap: 0.5rem; color: #dbeafe; }
  .glossary-summary::-webkit-details-marker { display: none; }
  .glossary-grid { margin-top: 0.75rem; display: grid; grid-template-columns: repeat(auto-fit, minmax(290px, 1fr)); gap: 0.55rem; }
  .glossary-card { background: #060d17; border: 1px solid rgba(148, 184, 218, 0.18); border-radius: 9px; padding: 0.6rem 0.75rem; display: grid; gap: 0.22rem; }
  .glossary-term { color: #38d9f5; font-size: 0.81rem; }
  .glossary-formal { color: #e2e8f0; font-weight: 600; }
  .glossary-plain { color: #9db8d4; font-size: 0.78rem; line-height: 1.45; }
  a { color: #38d9f5; }
  @media (max-width: 860px) { .fmv-grid, .cost-row, .diff-grid { grid-template-columns: 1fr; } }
`;
