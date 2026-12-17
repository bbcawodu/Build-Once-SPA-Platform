/** High-contrast aerospace & GovCloud telemetry console stylesheet. */
export const MISSION_CONSOLE_STYLES = `
  * { box-sizing: border-box; }
  body {
    margin: 0;
    background: #060b12;
    color: #e8f1fb;
    font: 400 15px/1.6 system-ui, -apple-system, 'Segoe UI', sans-serif;
  }
  .wrap { width: min(1120px, 100% - 32px); margin: 0 auto; padding: 1.4rem 0 3rem; display: grid; gap: 1.2rem; }
  .hero {
    background: linear-gradient(135deg, #0b1624, #10243a);
    border: 1px solid rgba(56, 217, 245, 0.36);
    border-radius: 16px;
    padding: 1.3rem 1.45rem;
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
  h1 { margin: 0 0 0.35rem; font-size: clamp(1.45rem, 2.8vw, 2.05rem); line-height: 1.15; }
  .sub { margin: 0; color: #9db8d4; max-width: 720px; font-size: 0.91rem; }
  .status-pill {
    padding: 0.34rem 0.72rem;
    border-radius: 999px;
    font: 700 0.73rem ui-monospace, monospace;
    background: rgba(34, 197, 94, 0.14);
    border: 1px solid rgba(34, 197, 94, 0.44);
    color: #86efac;
  }
  .panel {
    background: #0b1421;
    border: 1px solid rgba(148, 184, 218, 0.2);
    border-radius: 14px;
    padding: 1.1rem 1.25rem;
    display: grid;
    gap: 0.85rem;
  }
  .panel h2 { margin: 0; font-size: 1.04rem; color: #f5b942; }
  .btn-row { display: flex; flex-wrap: wrap; gap: 0.48rem; align-items: center; }
  button, select {
    padding: 0.46rem 0.84rem;
    border-radius: 9px;
    border: 1px solid rgba(56, 217, 245, 0.34);
    background: #122236;
    color: #e8f1fb;
    font-weight: 700;
    font-size: 0.82rem;
    cursor: pointer;
  }
  button.active, button.primary {
    background: linear-gradient(120deg, #38d9f5, #22c55e);
    color: #06131f;
    border-color: transparent;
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
  .kv-val { font: 600 0.82rem ui-monospace, monospace; color: #eef6ff; word-break: break-all; }
  .fmv-grid { display: grid; grid-template-columns: 1.45fr 0.85fr; gap: 1rem; align-items: start; }
  .viewport {
    position: relative;
    background: #02050a;
    border: 1px solid rgba(56, 217, 245, 0.35);
    border-radius: 12px;
    overflow: hidden;
  }
  video { width: 100%; max-height: 360px; display: block; background: #000; }
  .hud-overlay {
    position: absolute;
    inset-block-start: 10px;
    inset-inline-start: 10px;
    background: rgba(6, 11, 18, 0.8);
    border: 1px solid rgba(56, 217, 245, 0.42);
    border-radius: 8px;
    padding: 0.35rem 0.62rem;
    font: 600 0.73rem ui-monospace, monospace;
    color: #38d9f5;
    pointer-events: none;
  }
  .dropzone {
    border: 1.5px dashed rgba(245, 185, 66, 0.55);
    border-radius: 10px;
    padding: 0.75rem 0.9rem;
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
    gap: 0.55rem;
    font: 600 0.8rem ui-monospace, monospace;
  }
  .telem-row { display: flex; justify-content: space-between; border-bottom: 1px dashed rgba(148, 184, 218, 0.16); padding-bottom: 0.32rem; }
  .marker-list { display: flex; flex-wrap: wrap; gap: 0.4rem; }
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
  a { color: #38d9f5; }
  @media (max-width: 860px) { .fmv-grid, .cost-row { grid-template-columns: 1fr; } }
`;
