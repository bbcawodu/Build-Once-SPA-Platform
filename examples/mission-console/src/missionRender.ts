import type { EnclaveBoundaryVerdict } from './enclaveAudit.ts';
import type { MissionNetworkProof } from './liveNetworkProof.ts';
import {
  DEFENSE_COST_ROWS,
  ENCLAVE_PROFILES,
  FMV_SOURCE_TABS,
  type EnclaveTargetProfile,
  type FmvSourceTab,
} from './missionData.ts';
import { renderMissionGlossaryHtml } from './missionGlossary.ts';
import { MISSION_CONSOLE_STYLES } from './missionStyles.ts';

/** Snapshot of active enclave, Sky-High/Single view, SHA provenance, FMV tab, live fetch proof, and ROI state. */
export interface MissionConsoleModel {
  enclave: EnclaveTargetProfile;
  enclaveViewMode: 'sky-high-matrix' | 'single-enclave';
  boundaryVerdicts: ReadonlyArray<EnclaveBoundaryVerdict>;
  resolvedBasePath: string;
  browserPathname: string;
  assetUrl: string;
  versionSha: string;
  networkProof: MissionNetworkProof;
  previewUnlocked: boolean;
  activeSourceId: FmvSourceTab['id'];
  activeClipLabel: string;
  isPlaying: boolean;
  markers: ReadonlyArray<{ timeSec: number; note: string }>;
  calcEnclaves: number;
  calcReleasesPerMonth: number;
}

function escapeHtml(raw: string): string {
  return raw.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}

function renderSkyHighEnclaveMatrix(vm: MissionConsoleModel): string {
  return `
    <div class="matrix-grid">
      ${ENCLAVE_PROFILES.map((p) => {
        const isCurrent = p.id === vm.enclave.id;
        return `<div class="matrix-card ${isCurrent ? 'matrix-active' : ''}">
          <div class="panel-head">
            <strong>${escapeHtml(p.label)}</strong>
            <span class="badge-chip">${escapeHtml(p.previewGate ? 'Edge 403 Gated' : p.protocol === 'file:' ? 'Offline file://' : 'Same SHA · 200')}</span>
          </div>
          <div class="matrix-meta">Tier: <strong>${escapeHtml(p.classificationTier)}</strong></div>
          <div class="matrix-meta">Mount: <code>${escapeHtml(p.pathname)}</code></div>
          <div class="matrix-meta">Artifact SHA-256: <code>${escapeHtml(vm.networkProof.liveSha256)}</code> (0 rebuilds)</div>
          <button type="button" class="${isCurrent ? 'active' : ''}" data-enclave-id="${escapeHtml(p.id)}">Isolate &amp; Inspect Enclave →</button>
        </div>`;
      }).join('')}
    </div>
  `;
}

function renderBoundaryVerdicts(verdicts: ReadonlyArray<EnclaveBoundaryVerdict>): string {
  if (verdicts.length === 0) return '';

  return `<div class="audit-stack" id="enclave-audit-results">
    ${verdicts
      .slice(0, 6)
      .map(
        (v) => `<div class="audit-item ${v.allowed ? 'audit-ok' : 'audit-block'}">
          <strong>${v.allowed ? 'ALLOW' : 'DENY'} ${escapeHtml(v.httpStatus)} · ${escapeHtml(v.enclaveLabel)}</strong> — ${escapeHtml(v.probeName)}
          <div class="matrix-meta"><strong>Layer:</strong> ${escapeHtml(v.enforcementLayer)} · <strong>Rule:</strong> <code>${escapeHtml(v.evaluatedRule)}</code></div>
        </div>`,
      )
      .join('')}
  </div>`;
}

/** Pure HTML renderer for the Air-Gapped GovCloud Build-Once & Flight-Test FMV Console. */
export function renderMissionConsoleHtml(vm: MissionConsoleModel): string {
  const gated = vm.enclave.previewGate && !vm.previewUnlocked;
  const isLocal = vm.activeSourceId === 'local-file';
  const isSkyHigh = vm.enclaveViewMode === 'sky-high-matrix';
  const avoidedRebuildsYr = Math.max(1, vm.calcEnclaves - 1) * vm.calcReleasesPerMonth * 12;
  const savedHoursYr = Math.round(avoidedRebuildsYr * 1.4);
  const savedDollarsYr = savedHoursYr * 135;

  return `
    <style>${MISSION_CONSOLE_STYLES}</style>
    <nav class="topbar" aria-label="Primary Console Navigation">
      <div class="topbar-inner">
        <a class="brand" href="#top">
          <span class="brand-mark" aria-hidden="true">
            <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"><polygon points="12 2 2 7 12 12 22 7 12 2"/><polyline points="2 17 12 22 22 17"/><polyline points="2 12 12 17 22 12"/></svg>
          </span>
          <span>GovCloud Enclave &amp; FMV</span>
        </a>
        <div class="topnav">
          <a href="#enclave-promotion">Enclaves</a>
          <a href="#fmv-console">Flight-Test FMV</a>
          <a href="#enclave-roi">ROI Model</a>
          <a href="https://build-once-spa.github.io/Build-Once-SPA-Platform/">Clinical Portal ↗</a>
          <a href="https://bbcawodu.github.io/">Portfolio ↗</a>
        </div>
        <span class="status-pill">● 0 External PaaS · 0 <abbr title="Fixed-cost VPC network routers (~$32+/mo each) avoided by serverless S3/CloudFront">NAT Gateways</abbr></span>
      </div>
    </nav>
    <main class="wrap" id="top">
      <header class="hero">
        <div>
          <div class="kicker">AWS GovCloud · Air-Gapped Build-Once SPA · Flight-Test Full-Motion Video (FMV) Console</div>
          <h1>Zero-Rebuild Enclave Delivery &amp; Offline Flight-Test Video Console</h1>
          <p class="sub">Start from the <strong>Sky-High 4-Enclave Overview</strong> to watch one cryptographically verified (<abbr title="Secure Hash Algorithm 256-bit — unique tamper-evident file fingerprint">SHA-256</abbr>) web bundle run unchanged across <abbr title="Non-classified Internet Protocol Router Network — unclassified dev network">NIPR</abbr> Dev, <abbr title="AWS GovCloud Impact Level 4/5 — isolated US government cloud for controlled data">GovCloud IL4/5</abbr> previews, air-gapped <abbr title="Sensitive Compartmented Information Facility — physically disconnected classified network">SCIF</abbr> networks, and offline <code>file://</code> lab rigs — paired with an offline <abbr title="Electro-Optical daylight & Infrared thermal camera feeds">EO/IR</abbr> flight-test video &amp; telemetry console. Hover dotted terms or open the glossary below for plain-English definitions.</p>
        </div>
        <button type="button" class="primary" id="btn-cold-start-audit">${vm.boundaryVerdicts.length > 0 ? `Re-Run 4-Enclave Audit (${vm.boundaryVerdicts.length} Logged)` : 'Run 4-Enclave Audit Now'}</button>
      </header>

      <section class="cold-start-strip" aria-label="30-Second Guided Walk-In Proof">
        <div class="panel-head">
          <strong>30-Second Guided Proof (Dev · Program Lead · Flight-Test Operator)</strong>
          <span class="badge-chip">0 Rebuilds · 0 External Egress</span>
        </div>
        ${
          vm.boundaryVerdicts.length > 0
            ? `<div class="gate-banner" id="cold-start-audit-banner" role="status" aria-live="polite">
                <div><strong>✓ Enclave Boundary Audit Complete: ${vm.boundaryVerdicts.length} security verdicts logged (0 rebuilds, 0 external egress).</strong></div>
                <a href="#enclave-audit-results" class="status-pill">Jump to Audit Verdicts ↓</a>
              </div>`
            : ''
        }
        <div class="cold-steps">
          <div class="cold-step"><strong>1. View All 4 Enclaves:</strong> Compare unclassified <abbr title="Unclassified dev network">NIPR</abbr>, <abbr title="AWS GovCloud Impact Level 4/5">GovCloud IL4/5</abbr>, air-gapped <abbr title="Disconnected classified network">SCIF</abbr> &amp; local <code>file://</code> sharing one live <code>SHA-256</code> file fingerprint with 0 rebuilds.</div>
          <div class="cold-step"><strong>2. Probe Security Boundaries:</strong> Click <strong>Isolate &amp; Inspect Enclave →</strong> or <strong>▶ Run 4-Enclave Audit</strong> to verify HTTP 403 preview locks &amp; zero outbound network calls (0-egress).</div>
          <div class="cold-step"><strong>3. Test Offline Flight-Test Video (<abbr title="Full-Motion Video">FMV</abbr>):</strong> Switch Daylight / <abbr title="Forward-Looking Infrared thermal sensor">FLIR</abbr> Thermal / Local Video, step frames (<code>-1/+1</code>), tag anomalies &amp; export JSON offline.</div>
        </div>
      </section>

      ${renderMissionGlossaryHtml()}

      <section class="panel" id="enclave-promotion" aria-label="Air-Gapped Low-to-High Enclave Promotion">
        <div class="panel-head">
          <h2>1. Air-Gapped Low-to-High Enclave Promotion (Sky-High Overview → Isolated Probe)</h2>
          <div class="btn-row" role="tablist" aria-label="Enclave View Mode">
            <button type="button" role="tab" aria-selected="${isSkyHigh}" class="${isSkyHigh ? 'active' : ''}" data-enclave-view="sky-high-matrix">Sky-High All-Enclave Matrix (4)</button>
            <button type="button" role="tab" aria-selected="${!isSkyHigh}" class="${!isSkyHigh ? 'active' : ''}" data-enclave-view="single-enclave">Single-Enclave Boundary Inspector</button>
          </div>
        </div>
        <p class="problem-note"><strong>Why this matters:</strong> Standard web apps hardcode <code>/assets/</code> at compile time, forcing 4 separate CI rebuilds and invalidating ATO hashes on the high side. Use the Sky-High Matrix to inspect all 4 enclaves at once, or click any enclave below to verify live <code>fetch()</code> + Web Crypto <code>SHA-256</code> parity and test boundary enforcement.</p>
        <div class="btn-row">
          <button type="button" class="primary" id="btn-audit-all-enclaves">▶ Verify All 4 Enclave Boundaries (Zero-Rebuild Audit)</button>
          <button type="button" class="secondary-cta" id="btn-promote-next">Promote Same SHA to Next Enclave →</button>
          <button type="button" id="btn-probe-enclave-boundary">Probe Active Enclave Security Boundary</button>
        </div>
        ${isSkyHigh ? renderSkyHighEnclaveMatrix(vm) : ''}
        <div class="btn-row" role="tablist" aria-label="Enclave Promotion Stages">
          ${ENCLAVE_PROFILES.map((p) => {
            const on = p.id === vm.enclave.id;
            return `<button type="button" role="tab" aria-selected="${on}" class="${on ? 'active' : ''}" data-enclave-id="${escapeHtml(p.id)}">${escapeHtml(p.label)}</button>`;
          }).join('')}
        </div>
        ${
          gated
            ? `<div class="gate-banner">
                <div><strong>HTTP 403 GovCloud Preview Gate:</strong> Internal preview <code>${escapeHtml(vm.enclave.pathname)}</code> requires a signed <code>?preview_token</code> HttpOnly cookie before serving UI assets.</div>
                <button type="button" class="primary" id="btn-unlock-gov">Simulate ?preview_token (302 HttpOnly Cookie)</button>
              </div>`
            : ''
        }
        ${renderBoundaryVerdicts(vm.boundaryVerdicts)}
        <div class="diff-grid">
          <div class="diff-card diff-fail">
            <span class="diff-title">✕ Live Browser Probe: Standard Hardcoded SPA</span>
            <div class="diff-code">fetch("${escapeHtml(vm.networkProof.brokenUrl)}") → ${escapeHtml(vm.networkProof.brokenHttpStatus)}</div>
            <div>${escapeHtml(vm.enclave.standardSpaFailure)}</div>
          </div>
          <div class="diff-card diff-pass">
            <span class="diff-title">✓ Live Browser Probe: Build-Once-SPA (0 Rebuilds · Same SHA)</span>
            <div class="diff-code">fetch(resolvedBundle) → ${escapeHtml(vm.networkProof.liveHttpStatus)} · ${(vm.networkProof.liveBytes / 1024).toFixed(1)} KB · SHA-256: ${escapeHtml(vm.networkProof.liveSha256)}</div>
            <div>${escapeHtml(vm.enclave.buildOnceProof)} · Live URL: <code>${escapeHtml(vm.browserPathname)}</code></div>
          </div>
        </div>
        <div class="kv-grid">
          <div class="kv-box"><span class="kv-label">Live Browser Address Bar Path</span><span class="kv-val">${escapeHtml(vm.browserPathname)}</span></div>
          <div class="kv-box"><span class="kv-label">Resolved Runtime Base Path</span><span class="kv-val">${escapeHtml(vm.resolvedBasePath || '(relative ./ offline)')}</span></div>
          <div class="kv-box"><span class="kv-label">Stamped Commit (version.json)</span><span class="kv-val">${escapeHtml(vm.versionSha)}</span></div>
          <div class="kv-box"><span class="kv-label">Enclave Security Posture</span><span class="kv-val">${escapeHtml(vm.enclave.classificationTier)}</span></div>
        </div>
      </section>

      <section class="panel" id="fmv-console" aria-label="Flight-Test FMV Video and Telemetry Console">
        <h2>2. Flight-Test / FMV Video &amp; Synchronized Telemetry Console (Zero Iframe · 100% Offline Capable)</h2>
        <div class="btn-row" role="tablist" aria-label="FMV Sensor Source">
          ${FMV_SOURCE_TABS.map((t) => {
            const on = t.id === vm.activeSourceId;
            return `<button type="button" role="tab" aria-selected="${on}" aria-pressed="${on}" class="${on ? 'active' : ''}" data-fmv-source="${escapeHtml(t.id)}">${escapeHtml(t.label)}</button>`;
          }).join('')}
          <button type="button" class="secondary-cta" id="btn-local-fmv">Browse Local File</button>
          <input id="fmv-file-input" type="file" accept="video/*,.mkv,.mp4,.webm,.mov" style="display:none;" />
        </div>
        <div class="fmv-grid">
          <div style="display:grid;gap:0.55rem;">
            <div class="viewport">
              <canvas id="fmv-canvas" width="640" height="360" class="${isLocal ? 'hidden' : ''}"></canvas>
              <video id="fmv-video" playsinline controls class="${isLocal ? '' : 'hidden'}"></video>
            </div>
            <input id="fmv-scrubber" class="scrubber" type="range" min="0" max="120" step="0.0417" value="0" aria-label="Flight-test timeline scrubber" />
            <div class="btn-row">
              <button type="button" class="primary" id="btn-play-toggle">${vm.isPlaying ? '⏸ Pause' : '▶ Play'}</button>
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
              <button type="button" class="secondary-cta" id="btn-add-marker">Tag Anomaly</button>
              <button type="button" id="btn-export-markers">⬇ Export JSON</button>
            </div>
            <div id="fmv-dropzone" class="dropzone">Drag &amp; drop any local flight-test video (.mp4 / .webm / .mov / .mkv) here — plays 100% locally in-browser (zero upload, air-gap safe)</div>
          </div>

          <div class="telem-card" aria-label="Synchronized Telemetry Readout">
            <div style="color:#d4a843;letter-spacing:0.08em;font-size:0.72rem;">LIVE SYNCHRONIZED TELEMETRY</div>
            <div class="telem-row"><span>SOURCE</span><span id="t-source">${escapeHtml(vm.activeClipLabel)}</span></div>
            <div class="telem-row"><span>ALTITUDE</span><span id="t-alt">28,400 ft</span></div>
            <div class="telem-row"><span>AIRSPEED</span><span id="t-spd">412 kts</span></div>
            <div class="telem-row"><span>PITCH / ROLL</span><span id="t-att">+2.4° / 0.0°</span></div>
            <div class="telem-row"><span>FRAME INDEX</span><span id="t-frame">#0 (24fps)</span></div>
            <div class="telem-row"><span>TRANSPORT</span><span>${isLocal ? 'Native <video> (0 iframes)' : 'Offline 24fps EO/IR Engine'}</span></div>
            <div style="color:#94a3b8;letter-spacing:0.08em;font-size:0.72rem;margin-top:0.3rem;">ANOMALY / DEBRIEF MARKERS</div>
            <div id="marker-list" class="marker-list">
              ${vm.markers.length === 0 ? '<span style="color:#64748b;">Click "Tag Anomaly" during playback to bookmark frames for debrief export.</span>' : ''}
            </div>
          </div>
        </div>
      </section>

      <section class="panel" id="enclave-roi" aria-label="Defense Before vs After Cost Breakdown">
        <h2>3. Interactive Enclave ROI Calculator &amp; Cost Breakdown</h2>
        <div class="calc-box">
          <div class="calc-inputs">
            <label>Target Enclaves (NIPR / GovCloud / SCIF / Rigs): <strong id="calc-enclaves-val">${vm.calcEnclaves}</strong>
              <input id="calc-enclaves" type="range" min="2" max="8" value="${vm.calcEnclaves}" />
            </label>
            <label>Releases / Month: <strong id="calc-releases-val">${vm.calcReleasesPerMonth}</strong>
              <input id="calc-releases" type="range" min="2" max="24" value="${vm.calcReleasesPerMonth}" />
            </label>
          </div>
          <div class="kv-grid">
            <div class="kv-box"><span class="kv-label">Eliminated Enclave Rebuilds / Yr</span><span class="kv-val save-txt" id="calc-rebuilds">${avoidedRebuildsYr} rebuilds/yr avoided</span></div>
            <div class="kv-box"><span class="kv-label">Reclaimed Eng + ATO Review Time</span><span class="kv-val save-txt" id="calc-hours">${savedHoursYr} eng-hrs/yr</span></div>
            <div class="kv-box"><span class="kv-label">Est. Annual Engineering Savings</span><span class="kv-val save-txt" id="calc-dollars">$${savedDollarsYr.toLocaleString()}/yr (@ $135/hr)</span></div>
          </div>
        </div>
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
