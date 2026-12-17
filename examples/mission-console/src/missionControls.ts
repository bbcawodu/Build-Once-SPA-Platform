import type { EnclaveBoundaryVerdict } from './enclaveAudit.ts';
import { computeTelemetryAtTime, type EnclaveTargetProfile, type FmvSourceTab } from './missionData.ts';

/** Mutable runtime state shared between the mission console shell and its interactive controllers. */
export interface MissionConsoleState {
  enclave: EnclaveTargetProfile;
  enclaveViewMode: 'sky-high-matrix' | 'single-enclave';
  boundaryVerdicts: Array<EnclaveBoundaryVerdict>;
  previewUnlocked: boolean;
  versionSha: string;
  activeSourceId: FmvSourceTab['id'];
  activeClipLabel: string;
  activeObjectUrl: string | null;
  simTimeSec: number;
  playbackRate: number;
  isPlaying: boolean;
  calcEnclaves: number;
  calcReleasesPerMonth: number;
  markers: Array<{ timeSec: number; note: string }>;
}

/** Updates synchronized telemetry DOM fields and timeline scrubber for the current timestamp. */
export function updateTelemetryDom(rootEl: HTMLElement, timeSec: number): void {
  const m = computeTelemetryAtTime(timeSec);
  const set = (id: string, val: string): void => {
    const el = rootEl.querySelector(id);
    if (el) el.textContent = val;
  };

  set('#t-alt', `${m.altitudeFt.toLocaleString()} ft`);
  set('#t-spd', `${m.airspeedKts} kts`);
  set('#t-att', `${m.pitchDeg}° / ${m.rollDeg}°`);
  set('#t-frame', `#${m.frameNum} (24fps)`);

  const scrub = rootEl.querySelector('#fmv-scrubber') as HTMLInputElement | null;
  if (scrub && Number.isFinite(timeSec)) scrub.value = String(Math.min(120, Math.max(0, timeSec)));
}

/** Wires the interactive enclave ROI sliders to recompute avoided rebuilds and engineering savings. */
export function bindRoiCalculator(rootEl: HTMLElement, state: MissionConsoleState): void {
  const recalc = (): void => {
    const avoided = Math.max(1, state.calcEnclaves - 1) * state.calcReleasesPerMonth * 12;
    const hrs = Math.round(avoided * 1.4);
    const set = (id: string, val: string): void => {
      const el = rootEl.querySelector(id);
      if (el) el.textContent = val;
    };

    set('#calc-enclaves-val', String(state.calcEnclaves));
    set('#calc-releases-val', String(state.calcReleasesPerMonth));
    set('#calc-rebuilds', `${avoided} rebuilds/yr avoided`);

    set('#calc-hours', `${hrs} eng-hrs/yr`);
    set('#calc-dollars', `$${(hrs * 135).toLocaleString()}/yr (@ $135/hr)`);
  };

  rootEl.querySelector('#calc-enclaves')?.addEventListener('input', (e) => {
    state.calcEnclaves = Number((e.target as HTMLInputElement).value) || 4;
    recalc();
  });

  rootEl.querySelector('#calc-releases')?.addEventListener('input', (e) => {
    state.calcReleasesPerMonth = Number((e.target as HTMLInputElement).value) || 8;
    recalc();
  });
}

/** Wires play/pause, frame-stepping, speed rate, markers, JSON debrief export, and local dropzone. */
export function bindFmvTransport(
  rootEl: HTMLElement,
  state: MissionConsoleState,
  video: HTMLVideoElement | null,
  seekTo: (nextSec: number) => void,
  render: () => void,
): void {
  const isLocal = state.activeSourceId === 'local-file';
  const currentSec = (): number => (isLocal && video ? video.currentTime : state.simTimeSec);

  const renderMarkers = (): void => {
    const host = rootEl.querySelector('#marker-list');
    if (!host || state.markers.length === 0) return;

    host.innerHTML = state.markers
      .map((mk, i) => `<button type="button" data-mk-idx="${i}">Marker ${mk.timeSec.toFixed(1)}s</button>`)
      .join('');

    host.querySelectorAll<HTMLButtonElement>('button[data-mk-idx]').forEach((b) => {
      b.addEventListener('click', () => {
        const mk = state.markers[Number(b.dataset['mkIdx'])];
        if (mk) seekTo(mk.timeSec);
      });
    });
  };

  const loadLocalFile = (file: File | undefined): void => {
    if (!file) return;

    if (state.activeObjectUrl) URL.revokeObjectURL(state.activeObjectUrl);
    state.activeObjectUrl = URL.createObjectURL(file);
    state.activeSourceId = 'local-file';

    state.activeClipLabel = `Local File: ${file.name}`;
    state.isPlaying = true;
    render();
  };

  const rateSel = rootEl.querySelector('#fmv-rate') as HTMLSelectElement | null;
  if (rateSel) rateSel.value = String(state.playbackRate);
  rateSel?.addEventListener('change', () => {
    state.playbackRate = Number(rateSel.value) || 1;
    if (video) video.playbackRate = state.playbackRate;
  });

  rootEl.querySelector('#btn-play-toggle')?.addEventListener('click', () => {
    state.isPlaying = !state.isPlaying;
    if (isLocal && video) {
      if (state.isPlaying) void video.play().catch(() => {});
      else video.pause();
    }
    render();
  });

  rootEl.querySelector('#btn-frame-back')?.addEventListener('click', () => {
    state.isPlaying = false;
    if (isLocal && video) video.pause();
    seekTo(currentSec() - 1 / 24);
  });

  rootEl.querySelector('#btn-frame-fwd')?.addEventListener('click', () => {
    state.isPlaying = false;
    if (isLocal && video) video.pause();
    seekTo(currentSec() + 1 / 24);
  });

  rootEl.querySelector('#btn-jump-back')?.addEventListener('click', () => seekTo(currentSec() - 5));
  rootEl.querySelector('#btn-jump-fwd')?.addEventListener('click', () => seekTo(currentSec() + 5));
  rootEl.querySelector('#fmv-scrubber')?.addEventListener('input', (e) => seekTo(Number((e.target as HTMLInputElement).value)));

  rootEl.querySelector('#btn-add-marker')?.addEventListener('click', () => {
    const t = currentSec();
    state.markers.push({ timeSec: t, note: `Frame #${Math.floor(t * 24)}` });
    renderMarkers();
  });

  rootEl.querySelector('#btn-export-markers')?.addEventListener('click', () => {
    const payload = JSON.stringify({ source: state.activeClipLabel, markers: state.markers }, null, 2);
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([payload], { type: 'application/json' }));
    a.download = 'fmv-debrief-markers.json';
    a.click();
  });

  const fileInput = rootEl.querySelector('#fmv-file-input') as HTMLInputElement | null;
  rootEl.querySelector('#btn-local-fmv')?.addEventListener('click', () => fileInput?.click());

  const dz = rootEl.querySelector('#fmv-dropzone');
  dz?.addEventListener('click', () => fileInput?.click());
  dz?.addEventListener('dragover', (e) => e.preventDefault());
  dz?.addEventListener('drop', (e) => {
    e.preventDefault();
    loadLocalFile((e as DragEvent).dataTransfer?.files?.[0]);
  });

  fileInput?.addEventListener('change', () => {
    loadLocalFile(fileInput.files?.[0]);
    fileInput.value = '';
  });

  renderMarkers();
}
