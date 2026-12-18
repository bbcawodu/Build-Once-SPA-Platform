import { FMV_SOURCE_TABS } from './missionData.ts';
import { MISSION_ICONS } from './missionInteractions.ts';
import type { MissionConsoleModel } from './missionRender.ts';

function esc(raw: string): string {
  return raw.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}

/** Renders the zero-iframe offline Flight-Test FMV & synchronized telemetry section with monochrome SVG chrome. */
export function renderFmvConsoleSection(vm: MissionConsoleModel): string {
  const isLocal = vm.activeSourceId === 'local-file';

  return `
    <section class="panel" id="fmv-console" aria-label="Flight-Test FMV Video and Telemetry Console">
      <h2>2. Flight-Test / FMV Video &amp; Synchronized Telemetry Console (Zero Iframe · 100% Offline Capable)</h2>
      <div class="btn-row" role="tablist" aria-label="FMV Sensor Source">
        ${FMV_SOURCE_TABS.map((t) => {
          const on = t.id === vm.activeSourceId;
          return `<button type="button" role="tab" tabindex="${on ? '0' : '-1'}" aria-selected="${on}" class="${on ? 'active' : ''}" data-fmv-source="${esc(t.id)}">${esc(t.label)}</button>`;
        }).join('')}
        <button type="button" class="secondary-cta" id="btn-local-fmv">Browse Local File</button>
        <input id="fmv-file-input" type="file" accept="video/*,.mkv,.mp4,.webm,.mov" style="display:none;" />
      </div>
      <div class="fmv-grid">
        <div class="fmv-stage">
          <div class="viewport">
            <canvas id="fmv-canvas" width="640" height="360" class="${isLocal ? 'hidden' : ''}"></canvas>
            <video id="fmv-video" playsinline controls class="${isLocal ? '' : 'hidden'}"></video>
          </div>
          <input id="fmv-scrubber" class="scrubber" type="range" min="0" max="120" step="0.0417" value="0" aria-label="Flight-test timeline scrubber" />
          <div class="btn-row">
            <button type="button" class="primary" id="btn-play-toggle">${vm.isPlaying ? `${MISSION_ICONS['pause']}<span>Pause</span>` : `${MISSION_ICONS['play']}<span>Play</span>`}</button>
            <button type="button" id="btn-frame-back">${MISSION_ICONS['skipBack']}<span>-1 Frame</span></button>
            <button type="button" id="btn-frame-fwd"><span>+1 Frame</span>${MISSION_ICONS['skipFwd']}</button>
            <button type="button" id="btn-jump-back">-5s</button>
            <button type="button" id="btn-jump-fwd">+5s</button>
            <select id="fmv-rate" aria-label="Playback speed">
              <option value="0.25">0.25x Slow-Mo</option>
              <option value="0.5">0.5x</option>
              <option value="1" selected>1.0x</option>
              <option value="2">2.0x</option>
            </select>
            <button type="button" class="secondary-cta" id="btn-add-marker">Tag Anomaly</button>
            <button type="button" id="btn-export-markers">${MISSION_ICONS['download']}<span>Export JSON</span></button>
          </div>
          <div id="fmv-dropzone" class="dropzone" role="button" tabindex="0">Drag &amp; drop any local flight-test video (.mp4 / .webm / .mov / .mkv) here — plays 100% locally in-browser (zero upload, air-gap safe)</div>
        </div>
        <div class="telem-card" aria-label="Synchronized Telemetry Readout">
          <div style="color:#d4a843;letter-spacing:0.08em;font-size:0.72rem;">LIVE SYNCHRONIZED TELEMETRY</div>
          <div class="telem-row"><span>SOURCE</span><span id="t-source">${esc(vm.activeClipLabel)}</span></div>
          <div class="telem-row"><span>ALTITUDE</span><span id="t-alt">28,400 ft</span></div>
          <div class="telem-row"><span>AIRSPEED</span><span id="t-spd">412 kts</span></div>
          <div class="telem-row"><span>PITCH / ROLL</span><span id="t-att">+2.4° / 0.0°</span></div>
          <div class="telem-row"><span>FRAME INDEX</span><span id="t-frame">#0 (24fps)</span></div>
          <div class="telem-row"><span>TRANSPORT</span><span>${isLocal ? 'Native &lt;video&gt; (0 iframes)' : 'Offline 24fps EO/IR Engine'}</span></div>
          <div style="color:#94a3b8;letter-spacing:0.08em;font-size:0.72rem;margin-top:0.3rem;">ANOMALY / DEBRIEF MARKERS</div>
          <div id="marker-list" class="marker-list" aria-live="polite">
            ${vm.markers.length === 0 ? '<span style="color:#64748b;">Click "Tag Anomaly" during playback to bookmark frames for debrief export.</span>' : ''}
          </div>
        </div>
      </div>
    </section>
  `;
}
