import { ENCLAVE_PM_SCORECARD_COPY, type EnclaveBoundaryVerdict } from './enclaveAudit.ts';
import { DEFENSE_COST_ROWS, ENCLAVE_PROFILES, FMV_SOURCE_TABS } from './missionData.ts';
import type { MissionConsoleModel } from './missionRender.ts';

/** Escapes HTML special characters for safe template interpolation. */
export function escapeMissionHtml(raw: string): string {
  return raw.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}

/** Renders the Sky-High 4-Enclave overview grid showing identical SHA-256 parity. */
export function renderSkyHighEnclaveMatrix(vm: MissionConsoleModel): string {
  return `
    <div class="matrix-grid">
      ${ENCLAVE_PROFILES.map((p) => {
        const isCurrent = p.id === vm.enclave.id;
        return `<div class="matrix-card ${isCurrent ? 'matrix-active' : ''}">
          <div class="panel-head">
            <strong>${escapeMissionHtml(p.label)}</strong>
            <span class="badge-chip">${escapeMissionHtml(p.previewGate ? 'Edge 403 Gated' : p.protocol === 'file:' ? 'Offline file://' : 'Same SHA · 200')}</span>
          </div>
          <div class="matrix-meta">Tier: <strong>${escapeMissionHtml(p.classificationTier)}</strong></div>
          <div class="matrix-meta">Mount: <code>${escapeMissionHtml(p.pathname)}</code></div>
          <div class="matrix-meta">Artifact SHA-256: <code>${escapeMissionHtml(vm.networkProof.liveSha256)}</code> (0 rebuilds)</div>
          <button type="button" class="${isCurrent ? 'active' : ''}" data-enclave-id="${escapeMissionHtml(p.id)}">Isolate &amp; Inspect Enclave →</button>
        </div>`;
      }).join('')}
    </div>
  `;
}

function verdictBadgeLabel(kind: EnclaveBoundaryVerdict['verdictKind']): string {
  if (kind === 'authorized') return '✓ PASS · AUTHORIZED ACCESS';
  if (kind === 'airgap-protected') return '✓ PASS · 0 INTERNET LEAKS';

  return '✓ PASS · ATTACK BLOCKED (PROTECTED)';
}

function verdictHttpPill(v: EnclaveBoundaryVerdict): string {
  if (v.verdictKind === 'authorized') return 'HTTP 200';
  if (v.verdictKind === 'attack-blocked') return 'HTTP 403';

  return '0 Egress';
}

/** Renders the plain-English PM scorecard and active enclave security boundary probe verdicts. */
export function renderBoundaryVerdicts(verdicts: ReadonlyArray<EnclaveBoundaryVerdict>, liveSha256?: string): string {
  if (verdicts.length === 0) return '';

  const headline =
    verdicts.length >= 4
      ? ENCLAVE_PM_SCORECARD_COPY.headline
      : `${verdicts.length} of ${verdicts.length} Enclave Security Check${verdicts.length === 1 ? '' : 's'} Passed — 0 Rebuilds · 0 Internet Leaks`;
  const shaSegment = liveSha256 ? ` · SHA-256: <code>${escapeMissionHtml(liveSha256)}</code>` : '';

  return `<div class="audit-stack" id="enclave-audit-results">
    <div class="pm-scorecard" id="enclave-pm-scorecard" role="status" aria-live="polite">
      <div class="pm-scorecard-head">
        <span class="audit-pass-badge">✓ ALL CHECKS PASSED</span>
        <strong>${escapeMissionHtml(headline)}</strong>
      </div>
      <div class="pm-scorecard-plain">
        <strong>What Just Happened (Plain English):</strong> ${escapeMissionHtml(ENCLAVE_PM_SCORECARD_COPY.whatHappened)}
      </div>
      <div class="pm-scorecard-note">${escapeMissionHtml(ENCLAVE_PM_SCORECARD_COPY.badgeNote)}</div>
    </div>
    ${verdicts
      .slice(0, 6)
      .map(
        (v) => `<div class="audit-item ${v.allowed ? 'audit-ok' : 'audit-protected'}">
          <div class="audit-head">
            <span class="${v.allowed ? 'audit-pass-badge' : 'audit-protected-badge'}">${verdictBadgeLabel(v.verdictKind)}</span>
            <span class="http-pill">${verdictHttpPill(v)}</span>
            <strong>${escapeMissionHtml(v.enclaveLabel)}</strong>
          </div>
          <div class="audit-scenario"><strong>Scenario Tested:</strong> ${escapeMissionHtml(v.scenarioPlain)}</div>
          <div class="audit-impact"><strong>What Happened &amp; Why It Matters:</strong> ${escapeMissionHtml(v.businessImpact)}</div>
          <div class="audit-tech"><strong>Technical Proof:</strong> Layer: ${escapeMissionHtml(v.enforcementLayer)} · Rule: <code>${escapeMissionHtml(v.evaluatedRule)}</code>${shaSegment}</div>
        </div>`,
      )
      .join('')}
  </div>`;
}

/** Renders the zero-iframe offline Flight-Test FMV & synchronized telemetry section. */
export function renderFmvConsoleSection(vm: MissionConsoleModel): string {
  const isLocal = vm.activeSourceId === 'local-file';

  return `
    <section class="panel" id="fmv-console" aria-label="Flight-Test FMV Video and Telemetry Console">
      <h2>2. Flight-Test / FMV Video &amp; Synchronized Telemetry Console (Zero Iframe · 100% Offline Capable)</h2>
      <div class="btn-row" role="tablist" aria-label="FMV Sensor Source">
        ${FMV_SOURCE_TABS.map((t) => {
          const on = t.id === vm.activeSourceId;
          return `<button type="button" role="tab" aria-selected="${on}" aria-pressed="${on}" class="${on ? 'active' : ''}" data-fmv-source="${escapeMissionHtml(t.id)}">${escapeMissionHtml(t.label)}</button>`;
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
          <div class="telem-row"><span>SOURCE</span><span id="t-source">${escapeMissionHtml(vm.activeClipLabel)}</span></div>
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
  `;
}

/** Renders the interactive enclave ROI calculator and defense before-vs-after breakdown. */
export function renderRoiSection(vm: MissionConsoleModel): string {
  const avoidedRebuildsYr = Math.max(1, vm.calcEnclaves - 1) * vm.calcReleasesPerMonth * 12;
  const savedHoursYr = Math.round(avoidedRebuildsYr * 1.4);
  const savedDollarsYr = savedHoursYr * 135;

  return `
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
          <div><strong>${escapeMissionHtml(r.painPoint)}</strong></div>
          <div><span class="kv-label">Before</span>${escapeMissionHtml(r.beforeCost)}</div>
          <div><span class="kv-label">With This Architecture</span>${escapeMissionHtml(r.afterSolution)}</div>
          <div><span class="kv-label">Est. Impact</span><span class="save-txt">${escapeMissionHtml(r.annualSavings)}</span></div>
        </div>`,
      ).join('')}
      <div class="kv-box">
        <span class="kv-label">Architect &amp; Source Code</span>
        <span class="kv-val">Built by <a href="https://bbcawodu.github.io/" target="_blank" rel="noopener">Bradley Awodu (Staff Software Engineer) ↗</a> · <a href="https://github.com/build-once-spa/Build-Once-SPA-Platform" target="_blank" rel="noopener">Build-Once-SPA-Platform (MIT) ↗</a> · <a href="https://github.com/openwebclient/openclient-security-plane" target="_blank" rel="noopener">Zero-Trust AWS CDK IAM Stack ↗</a></span>
      </div>
    </section>
  `;
}
