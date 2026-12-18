import { FMV_SOURCE_TABS } from './missionData.ts';
import { MISSION_ICONS } from './missionInteractions.ts';
import type { MissionConsoleModel } from './missionRender.ts';

function esc(raw: string): string {
  return raw.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}

/** Renders the Cinema-parity zero-iframe Flight-Test FMV player with integrated floating overlay HUD & fullscreen. */
export function renderFmvConsoleSection(vm: MissionConsoleModel): string {
  const isLocal = vm.activeSourceId === 'local-file';
  const isMuted = Boolean(vm.isMuted);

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
          <div id="fmv-viewport" class="viewport" tabindex="0" aria-label="Flight-test FMV cinema player — double-click or press F for fullscreen">
            <canvas id="fmv-canvas" width="640" height="360" class="${isLocal ? 'hidden' : ''}"></canvas>
            <video id="fmv-video" playsinline class="${isLocal ? '' : 'hidden'}"></video>
            <div class="fmv-top-pill">
              <span class="fmv-top-badge"><span class="fmv-live-dot" aria-hidden="true"></span><span>${esc(vm.activeClipLabel)}</span></span>
              <span class="fmv-kbd-hint">Space · ←/→ · ,/. · F</span>
            </div>
            <div class="fmv-hud" role="group" aria-label="Integrated Video Playback Controls">
              <div class="fmv-hud-scrub-row">
                <input id="fmv-scrubber" class="scrubber fmv-hud-scrubber" type="range" min="0" max="120" step="0.0417" value="0" aria-label="Flight-test timeline scrubber" />
                <span id="fmv-timecode" class="fmv-timecode">00:00 / 02:00 · #0</span>
              </div>
              <div class="fmv-hud-controls">
                <div class="fmv-hud-group">
                  <button type="button" class="fmv-hud-btn primary" id="btn-play-toggle" aria-label="${vm.isPlaying ? 'Pause playback (Space)' : 'Play playback (Space)'}" title="${vm.isPlaying ? 'Pause (Space)' : 'Play (Space)'}">${vm.isPlaying ? MISSION_ICONS['pause'] : MISSION_ICONS['play']}</button>
                  <button type="button" class="fmv-hud-btn" id="btn-jump-back" aria-label="Seek back 5 seconds (Left Arrow)" title="-5s (←)">-5s</button>
                  <button type="button" class="fmv-hud-btn" id="btn-jump-fwd" aria-label="Seek forward 5 seconds (Right Arrow)" title="+5s (→)">+5s</button>
                  <button type="button" class="fmv-hud-btn fmv-hud-hide-sm" id="btn-mute-toggle" aria-pressed="${isMuted}" aria-label="${isMuted ? 'Unmute local video (M)' : 'Mute local video (M)'}" title="${isMuted ? 'Unmute (M)' : 'Mute (M)'}">${isMuted ? MISSION_ICONS['volumeOff'] : MISSION_ICONS['volumeOn']}</button>
                </div>
                <div class="fmv-hud-group">
                  <select id="fmv-rate" class="fmv-hud-select" aria-label="Playback speed">
                    <option value="0.25">0.25x</option>
                    <option value="0.5">0.5x</option>
                    <option value="1" selected>1.0x</option>
                    <option value="2">2.0x</option>
                  </select>
                  <button type="button" class="fmv-hud-btn" id="btn-fs" aria-pressed="false" aria-label="Toggle fullscreen (F)" title="Fullscreen (F)">${MISSION_ICONS['fullscreen']}</button>
                </div>
              </div>
            </div>
          </div>
          <div class="fmv-debrief-strip" aria-label="Frame-Step and Anomaly Debrief Tools">
            <div class="btn-row">
              <button type="button" id="btn-frame-back" title="Step back 1 frame (,)">${MISSION_ICONS['skipBack']}<span>-1f</span></button>
              <button type="button" id="btn-frame-fwd" title="Step forward 1 frame (.)"><span>+1f</span>${MISSION_ICONS['skipFwd']}</button>
              <button type="button" class="secondary-cta" id="btn-add-marker" title="Bookmark anomaly frame (B)">${MISSION_ICONS['flag']}<span>Tag Anomaly</span></button>
              <button type="button" id="btn-export-markers" title="Export debrief markers JSON">${MISSION_ICONS['download']}<span>Export JSON</span></button>
            </div>
            <p class="fmv-debrief-hint">Drop any local .mp4/.webm/.mov/.mkv onto the video above (100% offline, zero upload).</p>
          </div>
        </div>
        <div class="telem-card" aria-label="Synchronized Telemetry Readout">
          <div style="color:#d4a843;letter-spacing:0.08em;font-size:0.72rem;">LIVE SYNCHRONIZED TELEMETRY</div>
          <div class="telem-row"><span>SOURCE</span><span id="t-source">${esc(vm.activeClipLabel)}</span></div>
          <div class="telem-row"><span>ALTITUDE</span><span id="t-alt">28,400 ft</span></div>
          <div class="telem-row"><span>AIRSPEED</span><span id="t-spd">412 kts</span></div>
          <div class="telem-row"><span>PITCH / ROLL</span><span id="t-att">+2.4° / 0.0°</span></div>
          <div class="telem-row"><span>FRAME INDEX</span><span id="t-frame">#0 (24fps)</span></div>
          <div class="telem-row"><span>TRANSPORT</span><span>${isLocal ? 'Cinema HUD + &lt;video&gt; (0 iframes)' : 'Cinema HUD + 24fps EO/IR'}</span></div>
          <div style="color:#94a3b8;letter-spacing:0.08em;font-size:0.72rem;margin-top:0.3rem;">ANOMALY / DEBRIEF MARKERS</div>
          <div id="marker-list" class="marker-list" aria-live="polite">
            ${vm.markers.length === 0 ? '<span style="color:#64748b;">Click "Tag Anomaly" or press B during playback to bookmark frames for debrief export.</span>' : ''}
          </div>
        </div>
      </div>
    </section>
  `;
}
