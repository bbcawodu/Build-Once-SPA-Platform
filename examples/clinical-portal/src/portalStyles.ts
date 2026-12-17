/** High-contrast clinical & aerospace console styling for the regulated Build-Once portal demo. */
export const CLINICAL_PORTAL_STYLES = `
  * { box-sizing: border-box; }
  body {
    margin: 0;
    background: #08111c;
    color: #eef6ff;
    font: 400 15.5px/1.6 system-ui, -apple-system, 'Segoe UI', sans-serif;
  }
  .wrap { width: min(1080px, 100% - 32px); margin: 0 auto; padding: 1.5rem 0 3rem; display: grid; gap: 1.25rem; }
  .banner {
    background: linear-gradient(130deg, #0d1f33, #112a42);
    border: 1px solid rgba(56, 217, 245, 0.34);
    border-radius: 16px;
    padding: 1.25rem 1.4rem;
    display: flex;
    justify-content: space-between;
    align-items: flex-start;
    flex-wrap: wrap;
    gap: 1rem;
  }
  .kicker {
    font: 700 0.72rem/1 ui-monospace, monospace;
    letter-spacing: 0.12em;
    text-transform: uppercase;
    color: #38d9f5;
    margin-bottom: 0.45rem;
  }
  h1 { margin: 0 0 0.35rem; font-size: clamp(1.45rem, 2.8vw, 2.05rem); line-height: 1.15; }
  .sub { margin: 0; color: #a7c2dc; max-width: 680px; font-size: 0.92rem; }
  .pill {
    display: inline-flex;
    align-items: center;
    gap: 0.4rem;
    padding: 0.32rem 0.7rem;
    border-radius: 999px;
    font: 700 0.74rem ui-monospace, monospace;
    background: rgba(34, 197, 94, 0.14);
    border: 1px solid rgba(34, 197, 94, 0.42);
    color: #86efac;
  }
  .panel {
    background: #0e1a29;
    border: 1px solid rgba(148, 184, 218, 0.2);
    border-radius: 14px;
    padding: 1.1rem 1.2rem;
    display: grid;
    gap: 0.85rem;
  }
  .panel h2 { margin: 0; font-size: 1.05rem; color: #f5b942; }
  .btn-row { display: flex; flex-wrap: wrap; gap: 0.5rem; }
  button {
    padding: 0.5rem 0.88rem;
    border-radius: 10px;
    border: 1px solid rgba(56, 217, 245, 0.34);
    background: #13253a;
    color: #eef6ff;
    font-weight: 700;
    font-size: 0.84rem;
    cursor: pointer;
  }
  button.active, button.primary {
    background: linear-gradient(120deg, #38d9f5, #22c55e);
    color: #06131f;
    border-color: #86efac;
    box-shadow: 0 0 0 2px rgba(56, 217, 245, 0.28);
  }
  .problem-note {
    margin: 0;
    padding: 0.7rem 0.9rem;
    border-radius: 10px;
    background: rgba(56, 217, 245, 0.07);
    border-left: 3px solid #38d9f5;
    color: #c8def2;
    font-size: 0.87rem;
  }
  .diff-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 0.8rem; }
  .diff-card { border-radius: 11px; padding: 0.85rem 1rem; display: grid; gap: 0.45rem; font-size: 0.84rem; }
  .diff-fail { background: rgba(239, 68, 68, 0.08); border: 1px solid rgba(239, 68, 68, 0.42); }
  .diff-pass { background: rgba(34, 197, 94, 0.08); border: 1px solid rgba(34, 197, 94, 0.42); }
  .diff-title { font: 700 0.74rem ui-monospace, monospace; text-transform: uppercase; letter-spacing: 0.08em; }
  .diff-fail .diff-title { color: #fca5a5; }
  .diff-pass .diff-title { color: #86efac; }
  .diff-code { font: 600 0.78rem ui-monospace, monospace; background: rgba(2, 6, 12, 0.72); padding: 0.48rem 0.65rem; border-radius: 7px; word-break: break-all; }
  @media (max-width: 820px) { .diff-grid { grid-template-columns: 1fr; } }
  .kv-grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(220px, 1fr)); gap: 0.75rem; }
  .kv-box {
    background: #091320;
    border: 1px solid rgba(148, 184, 218, 0.16);
    border-radius: 10px;
    padding: 0.72rem 0.85rem;
  }
  .kv-label {
    display: block;
    font: 700 0.68rem ui-monospace, monospace;
    text-transform: uppercase;
    letter-spacing: 0.08em;
    color: #7ea3c4;
    margin-bottom: 0.2rem;
  }
  .kv-val { font: 600 0.84rem ui-monospace, monospace; color: #eef6ff; word-break: break-all; }
  .gate-box {
    background: rgba(245, 185, 66, 0.1);
    border: 1px solid rgba(245, 185, 66, 0.45);
    border-radius: 10px;
    padding: 0.85rem 1rem;
    display: flex;
    justify-content: space-between;
    align-items: center;
    flex-wrap: wrap;
    gap: 0.75rem;
  }
  .case-list { display: grid; gap: 0.55rem; }
  .case-row {
    display: flex;
    justify-content: space-between;
    align-items: center;
    flex-wrap: wrap;
    gap: 0.6rem;
    padding: 0.72rem 0.9rem;
    border-radius: 10px;
    background: #091320;
    border: 1px solid rgba(148, 184, 218, 0.16);
  }
  .case-id { font: 700 0.8rem ui-monospace, monospace; color: #38d9f5; margin-inline-end: 0.6rem; }
  .badge {
    font: 700 0.72rem ui-monospace, monospace;
    padding: 0.2rem 0.55rem;
    border-radius: 999px;
    text-transform: uppercase;
    background: rgba(56, 217, 245, 0.14);
    color: #38d9f5;
  }
  .badge.completed { background: rgba(34, 197, 94, 0.16); color: #86efac; }
  .badge.pending { background: rgba(245, 185, 66, 0.16); color: #fde047; }
  a { color: #38d9f5; }
`;
