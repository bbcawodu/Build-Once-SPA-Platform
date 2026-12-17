import { resolveBasePath, resolveStaticAssetUrl } from '@build-once-spa/runtime-base-path';
import { ENCLAVE_PROFILES, FMV_DEMO_PRESETS } from "./missionData.js";
import { computeTelemetryAtTime, renderMissionConsoleHtml } from "./missionRender.js";
function bindTelemetrySync(rootEl, video) {
    const hud = rootEl.querySelector('#fmv-hud');
    const altEl = rootEl.querySelector('#t-alt');
    const spdEl = rootEl.querySelector('#t-spd');
    const attEl = rootEl.querySelector('#t-att');
    const frameEl = rootEl.querySelector('#t-frame');
    const sync = () => {
        const t = video.currentTime || 0;
        const m = computeTelemetryAtTime(t);
        if (hud)
            hud.textContent = `FMV LIVE · ${t.toFixed(2)}s · FRAME #${m.frameNum} · ${m.altitudeFt}ft`;
        if (altEl)
            altEl.textContent = `${m.altitudeFt.toLocaleString()} ft`;
        if (spdEl)
            spdEl.textContent = `${m.airspeedKts} kts`;
        if (attEl)
            attEl.textContent = `${m.pitchDeg}° / ${m.rollDeg}°`;
        if (frameEl)
            frameEl.textContent = `#${m.frameNum} (24fps)`;
    };
    video.addEventListener('timeupdate', sync);
    video.addEventListener('seeked', sync);
    return sync;
}
function bindTransportControls(rootEl, video, markers, syncTelemetry) {
    const markerHost = rootEl.querySelector('#marker-list');
    const renderMarkers = () => {
        if (!markerHost || markers.length === 0)
            return;
        markerHost.innerHTML = markers
            .map((mk, idx) => `<button type="button" data-mk-idx="${idx}">🚩 ${mk.timeSec.toFixed(1)}s</button>`)
            .join('');
        markerHost.querySelectorAll('button[data-mk-idx]').forEach((b) => {
            b.addEventListener('click', () => {
                const mk = markers[Number(b.dataset['mkIdx'])];
                if (mk && video) {
                    video.currentTime = mk.timeSec;
                    syncTelemetry();
                }
            });
        });
    };
    rootEl.querySelector('#btn-frame-back')?.addEventListener('click', () => {
        if (video) {
            video.pause();
            video.currentTime = Math.max(0, video.currentTime - 1 / 24);
        }
    });
    rootEl.querySelector('#btn-frame-fwd')?.addEventListener('click', () => {
        if (video) {
            video.pause();
            video.currentTime += 1 / 24;
        }
    });
    rootEl.querySelector('#btn-jump-back')?.addEventListener('click', () => {
        if (video)
            video.currentTime = Math.max(0, video.currentTime - 5);
    });
    rootEl.querySelector('#btn-jump-fwd')?.addEventListener('click', () => {
        if (video)
            video.currentTime += 5;
    });
    rootEl.querySelector('#fmv-rate')?.addEventListener('change', (e) => {
        if (video)
            video.playbackRate = Number(e.target.value) || 1;
    });
    rootEl.querySelector('#btn-add-marker')?.addEventListener('click', () => {
        markers.push({ timeSec: video?.currentTime || 0, note: `Frame #${Math.floor((video?.currentTime || 0) * 24)}` });
        renderMarkers();
    });
    renderMarkers();
}
/** Mounts the interactive mission console with zero-leak object URL cleanup & live telemetry sync. */
export function mountMissionConsole(rootEl) {
    if (!rootEl)
        return;
    let enclave = ENCLAVE_PROFILES[0];
    let previewUnlocked = false;
    let versionSha = 'loading version.json...';
    let activeClipLabel = FMV_DEMO_PRESETS[0].label;
    let activeObjectUrl = null;
    const markers = [];
    const realBasePath = resolveBasePath();
    const render = () => {
        const simulatedBase = resolveBasePath({
            runtimeGlobal: { location: { protocol: enclave.protocol, pathname: enclave.pathname } },
            mountPatterns: [/^\/(?:dev-nipr|govcloud\/previews\/pr-\d+|scif-enclave\/ops-v4)/],
        });
        const assetUrl = resolveStaticAssetUrl('assets/mission-console.js', {
            basePath: simulatedBase,
            runtimeGlobal: { location: { protocol: enclave.protocol, pathname: enclave.pathname } },
        });
        rootEl.innerHTML = renderMissionConsoleHtml({
            enclave, resolvedBasePath: simulatedBase, assetUrl, versionSha,
            previewUnlocked, activeClipLabel, markers,
        });
        const video = rootEl.querySelector('#fmv-video');
        const syncTelemetry = video ? bindTelemetrySync(rootEl, video) : () => { };
        if (video)
            video.src = activeObjectUrl || FMV_DEMO_PRESETS[0].streamUrl;
        bindTransportControls(rootEl, video, markers, syncTelemetry);
        const loadLocalFile = (file) => {
            if (!file || !video)
                return;
            if (activeObjectUrl)
                URL.revokeObjectURL(activeObjectUrl);
            activeObjectUrl = URL.createObjectURL(file);
            activeClipLabel = `Local File: ${file.name}`;
            video.src = activeObjectUrl;
            void video.play().catch(() => { });
            const srcEl = rootEl.querySelector('#t-source');
            if (srcEl)
                srcEl.textContent = activeClipLabel;
        };
        rootEl.querySelectorAll('button[data-enclave-id]').forEach((b) => {
            b.addEventListener('click', () => {
                const next = ENCLAVE_PROFILES.find((p) => p.id === b.dataset['enclaveId']);
                if (next) {
                    enclave = next;
                    render();
                }
            });
        });
        rootEl.querySelector('#btn-unlock-gov')?.addEventListener('click', () => { previewUnlocked = true; render(); });
        rootEl.querySelectorAll('button[data-fmv-preset]').forEach((b) => {
            b.addEventListener('click', () => {
                const preset = FMV_DEMO_PRESETS.find((p) => p.id === b.dataset['fmvPreset']);
                if (!preset || !video)
                    return;
                activeClipLabel = preset.label;
                video.src = preset.streamUrl;
                void video.play().catch(() => { });
                const srcEl = rootEl.querySelector('#t-source');
                if (srcEl)
                    srcEl.textContent = activeClipLabel;
            });
        });
        const fileInput = rootEl.querySelector('#fmv-file-input');
        const dropzone = rootEl.querySelector('#fmv-dropzone');
        rootEl.querySelector('#btn-local-fmv')?.addEventListener('click', () => fileInput?.click());
        dropzone?.addEventListener('click', () => fileInput?.click());
        dropzone?.addEventListener('dragover', (e) => e.preventDefault());
        dropzone?.addEventListener('drop', (e) => {
            e.preventDefault();
            loadLocalFile(e.dataTransfer?.files?.[0]);
        });
        fileInput?.addEventListener('change', () => {
            loadLocalFile(fileInput.files?.[0]);
            fileInput.value = '';
        });
    };
    render();
    const versionUrl = resolveStaticAssetUrl('version.json', { basePath: realBasePath });
    void globalThis
        .fetch?.(versionUrl)
        .then((r) => (r.ok ? r.json() : null))
        .then((d) => {
        versionSha = d ? `${(d.commitSha || '').slice(0, 8)} (${d.releaseId || 'stamped'})` : 'local-ato-sha';
        render();
    })
        .catch(() => { versionSha = 'offline-airgap-sha'; render(); });
}
if (typeof document !== 'undefined') {
    mountMissionConsole(document.getElementById('mission-root'));
}
