import type { ResolvedDisplayLayout } from './displayMatrixTypes.ts';
import {
  DOGFOOD_DEVICE_PRESETS,
  type DogfoodDrawerState,
  type RolePerspectiveId,
  type RolePerspectiveTab,
} from './layoutDogfoodTypes.ts';

const SLIDERS_ICON =
  '<svg class="ui-ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><line x1="4" y1="21" x2="4" y2="14"/><line x1="4" y1="10" x2="4" y2="3"/><line x1="12" y1="21" x2="12" y2="12"/><line x1="12" y1="8" x2="12" y2="3"/><line x1="20" y1="21" x2="20" y2="16"/><line x1="20" y1="12" x2="20" y2="3"/><line x1="2" y1="14" x2="6" y2="14"/><line x1="10" y1="8" x2="14" y2="8"/><line x1="18" y1="16" x2="22" y2="16"/></svg>';

const CLOSE_ICON =
  '<svg class="ui-ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>';

function escapeText(raw: string): string {
  return raw.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}

/** Renders the subtle monochrome topbar button that toggles the progressively disclosed Layout Dogfooding Drawer (`Shift+D`). */
export function renderDogfoodTriggerButton(isOpen: boolean): string {
  return `<button type="button" class="dogfood-trigger" id="btn-layout-dogfood" aria-expanded="${isOpen}" aria-controls="layout-dogfood-drawer" title="Inspect Display Matrix & Layout Containment (Shift+D)">${SLIDERS_ICON}<span>Inspect Layout</span></button>`;
}

/** Renders the progressively disclosed 4-Control Layout & Device Dogfooding Drawer (hidden until Shift+D or click). */
export function renderLayoutDogfoodDrawer(layout: ResolvedDisplayLayout, state: DogfoodDrawerState): string {
  const sweep = state.sweepResult;
  const sweepClass = sweep ? (sweep.passed ? 'dogfood-sweep-status pass' : 'dogfood-sweep-status fail') : 'dogfood-sweep-status';
  const sweepText = sweep ? sweep.summary : 'Click Run 0->1 Sweep to verify 0 overflows across 320px..1920px.';

  return `
    <aside id="layout-dogfood-drawer" class="dogfood-drawer" role="dialog" aria-label="Layout & Device Dogfooding Inspector" ${state.isOpen ? '' : 'hidden'}>
      <div class="dogfood-head">
        <div class="dogfood-title">${SLIDERS_ICON}<span>4-Control Layout &amp; Device Dogfooding Inspector (Shift+D)</span></div>
        <div class="dogfood-meta">
          <span class="http-pill" data-dogfood-readout="mode">mode=${escapeText(layout.mode)}</span>
          <span class="http-pill" data-dogfood-readout="strict">strict=${String(layout.strictBinding)}</span>
          <span class="http-pill" data-dogfood-readout="width">width=${layout.effectiveWidthPx}px</span>
          <span class="http-pill" data-dogfood-readout="scale">scale=${layout.scale01.toFixed(2)}</span>
          <button type="button" id="btn-close-dogfood" aria-label="Close layout inspector">${CLOSE_ICON}</button>
        </div>
      </div>
      <div class="dogfood-grid">
        <div class="dogfood-card">
          <span class="dogfood-label">1. Strict Binding Flag</span>
          <button type="button" id="btn-dogfood-strict" class="${layout.strictBinding ? 'active' : ''}" aria-pressed="${layout.strictBinding}">
            ${layout.strictBinding ? 'Strict Binding: ON (Auto ResizeObserver)' : 'Strict Binding: OFF (Dogfood Override)'}
          </button>
          <span class="dogfood-meta">Lock snaps back to live container geometry immediately.</span>
        </div>
        <div class="dogfood-card">
          <span class="dogfood-label">2. Real DeviceContext Presets</span>
          <div class="btn-row">
            ${DOGFOOD_DEVICE_PRESETS.map((p) => {
              const on = !layout.strictBinding && state.activePresetId === p.id;
              return `<button type="button" class="${on ? 'active' : ''}" data-dogfood-preset="${escapeText(p.id)}">${escapeText(p.label)}</button>`;
            }).join('')}
          </div>
        </div>
        <div class="dogfood-card">
          <span class="dogfood-label">3. Exact W × H, Rotate &amp; 0→1 Scrub</span>
          <div class="dogfood-dims">
            <label aria-label="Simulated width"><input id="dogfood-width" class="dogfood-num" type="number" min="320" max="1920" step="10" value="${state.simWidth}" /></label>
            <span class="dogfood-meta">×</span>
            <label aria-label="Simulated height"><input id="dogfood-height" class="dogfood-num" type="number" min="360" max="1440" step="10" value="${state.simHeight}" /></label>
            <button type="button" id="btn-dogfood-rotate" title="Swap simulated width and height">⇄ Rotate</button>
          </div>
          <div class="dogfood-scrubber-wrap">
            <input id="dogfood-scale" type="range" min="0" max="1" step="0.01" value="${layout.scale01.toFixed(2)}" aria-label="Continuous 0 to 1 layout scale" />
            <div class="dogfood-notches"><span>320px (0.0)</span><span>640px</span><span>1024px</span><span>1440px</span><span>1920px (1.0)</span></div>
          </div>
        </div>
        <div class="dogfood-card">
          <span class="dogfood-label">4. Automated 0→1 Containment Sweep</span>
          <button type="button" class="primary" id="btn-dogfood-sweep">Run 0→1 Sweep (5 Breakpoints)</button>
          <div id="dogfood-sweep-output" class="${sweepClass}" role="status" aria-live="polite">${escapeText(sweepText)}</div>
        </div>
      </div>
    </aside>`;
}

/** Renders the segmented Role-Perspective Deep Dive Switcher showing 1 calm 4-bullet perspective + hard Cost-Benefit strip at a time. */
export function renderRolePerspectiveSection(
  tabs: ReadonlyArray<RolePerspectiveTab>,
  activeId: RolePerspectiveId,
  sectionTitle: string,
  sectionSubtitle: string,
): string {
  const active = tabs.find((t) => t.id === activeId) ?? tabs[0]!;

  return `
    <section class="panel role-panel" id="role-perspectives" aria-label="Role-Perspective Deep Dive">
      <div class="subhead-row">
        <h2>${escapeText(sectionTitle)}</h2>
        <span class="http-pill">1 Active Lens · Zero Wall-of-Text</span>
      </div>
      <p class="problem-note">${escapeText(sectionSubtitle)}</p>
      <div class="role-tabs" role="tablist" aria-label="Role Perspective Switcher">
        ${tabs.map((tab) => {
          const on = tab.id === active.id;
          return `<button type="button" role="tab" tabindex="${on ? '0' : '-1'}" aria-selected="${on}" class="${on ? 'active' : ''}" data-role-tab="${escapeText(tab.id)}">${escapeText(tab.label)}</button>`;
        }).join('')}
      </div>
      <div class="role-card" role="tabpanel" aria-label="${escapeText(active.label)} Perspective">
        <div class="role-head">
          <h3>${escapeText(active.headline)}</h3>
          <span class="pill">${escapeText(active.focusTag)}</span>
        </div>
        <ul class="role-bullets">
          ${active.bullets.map((line) => `<li>${line}</li>`).join('')}
        </ul>
        <div class="role-metrics-grid">
          ${active.metrics.map((m) => `
            <div class="role-metric">
              <span class="role-metric-label">${escapeText(m.label)}</span>
              <span class="role-metric-val">${escapeText(m.value)}</span>
              <span class="role-metric-delta">${escapeText(m.delta)}</span>
            </div>
          `).join('')}
        </div>
      </div>
    </section>`;
}
