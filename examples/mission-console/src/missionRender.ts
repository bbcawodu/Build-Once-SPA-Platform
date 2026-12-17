import {
  DEFENSE_COST_ROWS,
  ENCLAVE_PROFILES,
  FMV_DEMO_PRESETS,
  type EnclaveTargetProfile,
} from './missionData.ts';
import { MISSION_CONSOLE_STYLES } from './missionStyles.ts';

/** Snapshot of active enclave, SHA provenance, and telemetry state for the mission console. */
export interface MissionConsoleModel {
  enclave: EnclaveTargetProfile;
  resolvedBasePath: string;
  assetUrl: string;
  versionSha: string;
  previewUnlocked: boolean;
  activeClipLabel: string;
  markers: ReadonlyArray<{ timeSec: number; note: string }>;
}

function escapeHtml(raw: string): string {
  return raw.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}

/** Synthesizes deterministic flight-test telemetry values synchronized to video playback time. */
export function computeTelemetryAtTime(timeSec: number): {
  altitudeFt: number;
  airspeedKts: number;
  pitchDeg: string;
  rollDeg: string;
  frameNum: number;
} {
  const t = Math.max(0, Number(timeSec) || 0);

  return {
    altitudeFt: Math.round(28400 + Math.sin(t * 0.35) * 420 + t * 8),
    airspeedKts: Math.round(412 + Math.cos(t * 0.5) * 14),
    pitchDeg: (2.4 + Math.sin(t * 0.6) * 1.8).toFixed(1),
    rollDeg: (Math.sin(t * 0.4) * 11.5).toFixed(1),
    frameNum: Math.floor(t * 24),
  };
}

/** Pure HTML renderer for the Air-Gapped GovCloud Build-Once & Flight-Test FMV Console. */
export function renderMissionConsoleHtml(vm: MissionConsoleModel): string {
  const gated = vm.enclave.previewGate && !vm.previewUnlocked;

  return `
    <style>${MISSION_CONSOLE_STYLES}</style>
    <main class="wrap">
      <header class="hero">
        <div>
          <div class="kicker">AWS GovCloud · Air-Gapped Build-Once SPA · Flight-Test FMV Console</div>
          <h1>Zero-Rebuild Enclave Delivery &amp; Offline FMV Telemetry Console</h1>
          <p class="sub">Built to eliminate multi-enclave rebuild waste, idle AWS GovCloud infrastructure, and leaky video review tools. One SHA-256 verified artifact promotes unchanged from NIPR Dev → GovCloud → Air-Gapped SCIF → Offline <code>file://</code> Lab Test-Stand.</p>
        </div>
        <span class="status-pill">● 0 External PaaS · 0 NAT Gateways</span>
      </header>

      <section class="panel" aria-label="Air-Gapped Low-to-High Enclave Switcher">
        <h2>1. Air-Gapped Low-to-High Enclave Promotion (Zero Rebuild)</h2>
        <div class="btn-row">
          ${ENCLAVE_PROFILES.map(
            (p) => `<button type="button" class="${p.id === vm.enclave.id ? 'active' : ''}" data-enclave-id="${escapeHtml(p.id)}">${escapeHtml(p.label)}</button>`,
          ).join('')}
        </div>
        ${
          gated
            ? `<div class="gate-banner">
                <div><strong>HTTP 403 GovCloud Preview Gate:</strong> Internal preview <code>${escapeHtml(vm.enclave.pathname)}</code> requires signed <code>?preview_token</code> cookie bootstrap before exposing console UI.</div>
                <button type="button" class="primary" id="btn-unlock-gov">Simulate ?preview_token (302 HttpOnly Cookie)</button>
              </div>`
            : ''
        }
        <div class="kv-grid">
          <div class="kv-box"><span class="kv-label">Simulated Runtime Base Path</span><span class="kv-val">${escapeHtml(vm.resolvedBasePath || '(relative ./ offline)')}</span></div>
          <div class="kv-box"><span class="kv-label">Immutable Artifact SHA (version.json)</span><span class="kv-val">${escapeHtml(vm.versionSha)}</span></div>
          <div class="kv-box"><span class="kv-label">Resolved Asset URI</span><span class="kv-val">${escapeHtml(vm.assetUrl)}</span></div>
          <div class="kv-box"><span class="kv-label">Enclave Security Posture</span><span class="kv-val">${escapeHtml(vm.enclave.classificationTier)} — ${escapeHtml(vm.enclave.edgeArchitecture)}</span></div>
        </div>
      </section>

      <section class="panel" aria-label="Flight-Test FMV Video and Telemetry Console">
        <h2>2. Flight-Test / FMV Video &amp; Synchronized Telemetry Console (Zero Iframe · Offline Local File Ready)</h2>
        <div class="btn-row">
          ${FMV_DEMO_PRESETS.map(
            (p) => `<button type="button" data-fmv-preset="${escapeHtml(p.id)}">${escapeHtml(p.label)}</button>`,
          ).join('')}
          <button type="button" class="primary" id="btn-local-fmv">📂 Open Local Test Footage (.mp4/.webm/.mkv)</button>
          <input id="fmv-file-input" type="file" accept="video/*,.mkv,.mp4,.webm,.mov" style="display:none;" />
        </div>
        <div class="fmv-grid">
          <div style="display:grid;gap:0.6rem;">
            <div class="viewport">
              <video id="fmv-video" playsinline controls></video>
              <div id="fmv-hud" class="hud-overlay">FMV READY · 00:00.00 · FRAME #0</div>
            </div>
            <div class="btn-row">
              <button type="button" id="btn-frame-back">⏮ -1 Frame</button>
              <button type="button" id="btn-frame-fwd">+1 Frame ⏭</button>
              <button type="button" id="btn-jump-back">-5s</button>
              <button type="button" id="btn-jump-fwd">+5s</button>
              <select id="fmv-rate" aria-label="Playback speed">
                <option value="0.25">0.25x Slow-Mo</option>
                <option value="0.5">0.5x</option>
                <option value="1" selected>1.0x</option>
                <option value="2">2.0x</option>
              </select>
              <button type="button" class="primary" id="btn-add-marker">🚩 Tag Anomaly Marker</button>
            </div>
            <div id="fmv-dropzone" class="dropzone">Drop local flight-test / test-stand video here — 100% local in-browser playback (zero upload, works air-gapped)</div>
          </div>

          <div class="telem-card" aria-label="Synchronized Telemetry Readout">
            <div style="color:#f5b942;">LIVE SYNCHRONIZED TELEMETRY</div>
            <div class="telem-row"><span>SOURCE</span><span id="t-source">${escapeHtml(vm.activeClipLabel)}</span></div>
            <div class="telem-row"><span>ALTITUDE</span><span id="t-alt">28,400 ft</span></div>
            <div class="telem-row"><span>AIRSPEED</span><span id="t-spd">412 kts</span></div>
            <div class="telem-row"><span>PITCH / ROLL</span><span id="t-att">+2.4° / 0.0°</span></div>
            <div class="telem-row"><span>FRAME INDEX</span><span id="t-frame">#0 (24fps)</span></div>
            <div class="telem-row"><span>ENGINE</span><span>Native &lt;video&gt; (0 iframes)</span></div>
            <div style="color:#38d9f5;margin-top:0.3rem;">ANOMALY MARKERS</div>
            <div id="marker-list" class="marker-list">
              ${vm.markers.length === 0 ? '<span style="color:#7ea3c4;">Click "Tag Anomaly Marker" during playback to bookmark timestamps.</span>' : ''}
            </div>
          </div>
        </div>
      </section>

      <section class="panel" aria-label="Defense Before vs After Cost Breakdown">
        <h2>3. Before vs. After Cost, Schedule &amp; ATO Compliance Breakdown</h2>
        ${DEFENSE_COST_ROWS.map(
          (r) => `<div class="cost-row">
            <div><strong>${escapeHtml(r.painPoint)}</strong></div>
            <div><span class="kv-label">Before</span>${escapeHtml(r.beforeCost)}</div>
            <div><span class="kv-label">With This Architecture</span>${escapeHtml(r.afterSolution)}</div>
            <div><span class="kv-label">Est. Impact</span><span class="save-txt">${escapeHtml(r.annualSavings)}</span></div>
          </div>`,
        ).join('')}
        <div class="kv-box">
          <span class="kv-label">Architect &amp; Source Code</span>
          <span class="kv-val">Built by <a href="https://bbcawodu.github.io/" target="_blank" rel="noopener">Bradley Awodu (Staff Software Engineer) ↗</a> · <a href="https://github.com/build-once-spa/Build-Once-SPA-Platform" target="_blank" rel="noopener">Build-Once-SPA-Platform (MIT) ↗</a> · <a href="https://github.com/openwebclient/openclient-security-plane" target="_blank" rel="noopener">Zero-Trust AWS CDK IAM Stack ↗</a></span>
        </div>
      </section>
    </main>
  `;
}
