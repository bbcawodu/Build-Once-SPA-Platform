/** Obsidian Cinema-Grade base tokens, topbar, drawer, and responsive surface styles for `/bio/`. */
export const BIO_BASE_STYLES = `
  :root {
    color-scheme: dark;
    --bg: #090a0f; --bg-elevated: #0f121a; --surface: #121621; --surface-inset: #0c0f17;
    --rim: rgba(255, 255, 255, 0.08); --rim-strong: rgba(255, 255, 255, 0.14);
    --rim-specular: inset 0 1px 0 rgba(255, 255, 255, 0.07);
    --text: #f3f5f8; --text-muted: #98a2b3; --text-dim: #737f92;
    --accent: #38bdf8; --accent-soft: rgba(56, 189, 248, 0.14); --accent-rim: rgba(56, 189, 248, 0.45);
    --good: #10b981; --warn: #f59e0b; --bad: #f43f5e;
    --z-sticky: 30; --z-backdrop: 50; --z-drawer: 60; --z-modal: 70;
    font-family: -apple-system, BlinkMacSystemFont, "SF Pro Text", "Segoe UI", Inter, Roboto, sans-serif;
  }
  *, *::before, *::after { box-sizing: border-box; }
  html { scroll-behavior: smooth; }
  body { margin: 0; background: var(--bg); color: var(--text); overflow-x: clip; line-height: 1.5; -webkit-font-smoothing: antialiased; }
  a { color: #7dd3fc; text-decoration: none; }
  a:hover { text-decoration: underline; }
  .skip-link { position: absolute; left: -9999px; top: 8px; z-index: 90; background: var(--accent); color: #05131f; font-weight: 700; padding: 0.55rem 0.9rem; border-radius: 8px; }
  .skip-link:focus { left: 12px; }
  .ui-ico { width: 15px; height: 15px; flex-shrink: 0; display: inline-block; vertical-align: middle; }
  .topbar {
    position: sticky; top: 0; z-index: var(--z-sticky); background: rgba(9, 10, 15, 0.84);
    backdrop-filter: blur(14px); -webkit-backdrop-filter: blur(14px); border-bottom: 1px solid var(--rim);
  }
  .topbar-inner { max-width: 1260px; margin: 0 auto; padding: 0.65rem 1rem; display: flex; align-items: center; justify-content: space-between; gap: 0.75rem; min-width: 0; }
  .brand { display: inline-flex; align-items: center; gap: 0.5rem; font-weight: 700; font-size: 0.9rem; color: var(--text); white-space: nowrap; min-width: 0; overflow: hidden; text-overflow: ellipsis; }
  .brand-mark { width: 28px; height: 28px; border-radius: 8px; background: var(--accent-soft); border: 1px solid var(--accent-rim); color: #7dd3fc; display: inline-flex; align-items: center; justify-content: center; }
  .topnav { display: flex; align-items: center; gap: 0.85rem; flex-wrap: wrap; font-size: 0.8rem; }
  .topnav a { color: var(--text-muted); font-weight: 500; }
  .topnav a:hover { color: var(--text); text-decoration: none; }
  .topbar-actions { display: flex; align-items: center; gap: 0.5rem; flex-shrink: 0; }
  .nav-toggle { display: none; min-width: 40px; min-height: 40px; justify-content: center; padding: 0.4rem; }
  .drawer-backdrop { position: fixed; inset: 0; z-index: var(--z-backdrop); background: rgba(3, 5, 10, 0.72); backdrop-filter: blur(4px); }
  .drawer-backdrop[hidden], .mobile-drawer[hidden] { display: none; }
  .mobile-drawer {
    position: fixed; top: 0; right: 0; bottom: 0; width: min(310px, 88vw); z-index: var(--z-drawer);
    background: var(--bg-elevated); border-left: 1px solid var(--rim-strong); padding: 1rem; display: grid; align-content: start; gap: 0.85rem;
  }
  .drawer-head { display: flex; justify-content: space-between; align-items: center; }
  .drawer-nav { display: grid; gap: 0.45rem; }
  .drawer-nav a { padding: 0.6rem 0.75rem; border-radius: 10px; background: var(--surface); border: 1px solid var(--rim); color: var(--text); font-size: 0.86rem; }
  .wrap { max-width: 1260px; margin: 0 auto; padding: 1.25rem 1rem 2.75rem; display: grid; gap: 1.15rem; min-width: 0; }
  .banner {
    background: linear-gradient(135deg, rgba(18, 24, 38, 0.96), rgba(11, 14, 22, 0.96));
    border: 1px solid var(--rim-strong); box-shadow: var(--rim-specular); border-radius: 18px;
    padding: 1.3rem 1.4rem; display: flex; justify-content: space-between; align-items: flex-start; gap: 1rem; flex-wrap: wrap; min-width: 0;
  }
  .kicker { font: 600 0.7rem ui-monospace, SFMono-Regular, Menlo, monospace; letter-spacing: 0.1em; text-transform: uppercase; color: #7dd3fc; margin-bottom: 0.35rem; }
  h1 { margin: 0 0 0.45rem; font-size: clamp(1.3rem, 2.2vw, 1.85rem); line-height: 1.2; text-wrap: balance; }
  h2 { margin: 0; font-size: 1.05rem; font-weight: 650; }
  .sub { margin: 0; max-width: 78ch; font-size: 0.88rem; color: var(--text-muted); text-wrap: pretty; }
  .panel { background: var(--surface); border: 1px solid var(--rim); box-shadow: var(--rim-specular); border-radius: 16px; padding: 1.15rem 1.25rem; display: grid; gap: 0.88rem; min-width: 0; max-width: 100%; }
  .subhead-row { display: flex; justify-content: space-between; align-items: center; flex-wrap: wrap; gap: 0.55rem; min-width: 0; }
  .problem-note { margin: 0; font-size: 0.84rem; color: var(--text-muted); line-height: 1.5; }
  .pill, .http-pill {
    display: inline-flex; align-items: center; gap: 0.3rem; padding: 0.24rem 0.62rem; border-radius: 999px;
    font: 600 0.72rem ui-monospace, SFMono-Regular, Menlo, monospace; font-variant-numeric: tabular-nums;
    background: rgba(255, 255, 255, 0.04); border: 1px solid var(--rim-strong); color: var(--text-muted); max-width: 100%; white-space: normal; overflow-wrap: anywhere;
  }
  .btn-row { display: flex; flex-wrap: wrap; gap: 0.45rem; min-width: 0; }
  button {
    min-height: 40px; padding: 0.46rem 0.85rem; border-radius: 10px; border: 1px solid var(--rim-strong);
    background: rgba(255, 255, 255, 0.04); color: var(--text); font: 600 0.8rem inherit; cursor: pointer;
    display: inline-flex; align-items: center; gap: 0.42rem; transition: border-color 140ms ease, background 140ms ease;
    max-width: 100%; white-space: normal; text-align: left;
  }
  button:hover { border-color: var(--accent-rim); background: var(--accent-soft); }
  button:focus-visible, a:focus-visible, input:focus-visible { outline: 2px solid var(--accent); outline-offset: 2px; }
  button.primary { background: linear-gradient(135deg, #0284c7, #0ea5e9); border-color: rgba(125, 211, 252, 0.7); color: #04131f; font-weight: 700; }
  button.primary:hover { background: linear-gradient(135deg, #0ea5e9, #38bdf8); }
  button.active { background: var(--accent-soft); border-color: var(--accent); color: #e0f2fe; }
  @media (max-width: 920px) { .topnav { display: none; } .nav-toggle { display: inline-flex; } }
  @media (max-width: 680px) { .topbar-actions .pill { display: none; } }
  [data-layout-mode="mobile-compact"] .topbar-actions .pill { display: none; }
  [data-layout-mode="mobile-compact"] .brand span:last-child { overflow: hidden; text-overflow: ellipsis; }
  @media (prefers-reduced-motion: reduce) { html { scroll-behavior: auto; } *, *::before, *::after { transition-duration: 0.01ms !important; } }
`;
