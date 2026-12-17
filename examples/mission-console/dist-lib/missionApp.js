import { resolveBasePath, resolveStaticAssetUrl } from '@build-once-spa/runtime-base-path';
import { drawFmvSensorFrame } from "./fmvCanvasRenderer.js";
import { bindFmvTransport, bindRoiCalculator, updateTelemetryDom, } from "./missionControls.js";
import { ENCLAVE_PROFILES, FMV_SOURCE_TABS } from "./missionData.js";
import { renderMissionConsoleHtml } from "./missionRender.js";
function createInitialState() {
    return {
        enclave: ENCLAVE_PROFILES[0],
        previewUnlocked: false,
        versionSha: 'loading version.json...',
        activeSourceId: 'eo-daylight',
        activeClipLabel: FMV_SOURCE_TABS[0].label,
        activeObjectUrl: null,
        simTimeSec: 0,
        playbackRate: 1,
        isPlaying: true,
        calcEnclaves: 4,
        calcReleasesPerMonth: 8,
        markers: [],
    };
}
/** Mounts the interactive mission console with live EO/IR gimbal playback & enclave promotion proof. */
export function mountMissionConsole(rootEl) {
    if (!rootEl)
        return;
    const state = createInitialState();
    const realBasePath = resolveBasePath();
    let rafId = 0;
    let lastTickMs = 0;
    const stopLoop = () => {
        if (rafId && typeof cancelAnimationFrame === 'function')
            cancelAnimationFrame(rafId);
        rafId = 0;
    };
    const render = () => {
        stopLoop();
        const simulatedBase = resolveBasePath({
            runtimeGlobal: { location: { protocol: state.enclave.protocol, pathname: state.enclave.pathname } },
            mountPatterns: [/^\/(?:dev-nipr|govcloud\/previews\/pr-\d+|scif-enclave\/ops-v4)/],
        });
        const assetUrl = resolveStaticAssetUrl('assets/mission-console.js', {
            basePath: simulatedBase,
            runtimeGlobal: { location: { protocol: state.enclave.protocol, pathname: state.enclave.pathname } },
        });
        rootEl.innerHTML = renderMissionConsoleHtml({
            enclave: state.enclave, resolvedBasePath: simulatedBase, assetUrl, versionSha: state.versionSha,
            previewUnlocked: state.previewUnlocked, activeSourceId: state.activeSourceId,
            activeClipLabel: state.activeClipLabel, isPlaying: state.isPlaying, markers: state.markers,
            calcEnclaves: state.calcEnclaves, calcReleasesPerMonth: state.calcReleasesPerMonth,
        });
        const canvas = rootEl.querySelector('#fmv-canvas');
        const ctx = canvas?.getContext?.('2d') ?? null;
        const video = rootEl.querySelector('#fmv-video');
        const isLocal = state.activeSourceId === 'local-file';
        const paintFrame = () => {
            const t = isLocal && video ? video.currentTime || 0 : state.simTimeSec;
            if (!isLocal && ctx && canvas) {
                drawFmvSensorFrame(ctx, canvas.width, canvas.height, t, state.activeSourceId === 'flir-thermal' ? 'flir-thermal' : 'eo-daylight');
            }
            updateTelemetryDom(rootEl, t);
        };
        const tick = (nowMs) => {
            if (!isLocal && state.isPlaying) {
                const dt = lastTickMs ? Math.min(0.1, (nowMs - lastTickMs) / 1000) : 0;
                state.simTimeSec = (state.simTimeSec + dt * state.playbackRate) % 120;
                paintFrame();
            }
            lastTickMs = nowMs;
            if (!isLocal && state.isPlaying && typeof requestAnimationFrame === 'function')
                rafId = requestAnimationFrame(tick);
        };
        if (isLocal && video && state.activeObjectUrl) {
            video.src = state.activeObjectUrl;
            video.playbackRate = state.playbackRate;
            video.addEventListener('timeupdate', paintFrame);
            video.addEventListener('seeked', paintFrame);
        }
        const seekTo = (nextSec) => {
            const clamped = Math.max(0, Math.min(120, nextSec));
            if (isLocal && video)
                video.currentTime = clamped;
            else
                state.simTimeSec = clamped;
            paintFrame();
        };
        rootEl.querySelectorAll('button[data-enclave-id]').forEach((b) => {
            b.addEventListener('click', () => {
                const next = ENCLAVE_PROFILES.find((p) => p.id === b.dataset['enclaveId']);
                if (next) {
                    state.enclave = next;
                    render();
                }
            });
        });
        rootEl.querySelector('#btn-promote-next')?.addEventListener('click', () => {
            const idx = ENCLAVE_PROFILES.findIndex((p) => p.id === state.enclave.id);
            state.enclave = ENCLAVE_PROFILES[(idx + 1) % ENCLAVE_PROFILES.length];
            render();
        });
        rootEl.querySelector('#btn-unlock-gov')?.addEventListener('click', () => {
            state.previewUnlocked = true;
            render();
        });
        rootEl.querySelectorAll('button[data-fmv-source]').forEach((b) => {
            b.addEventListener('click', () => {
                const tab = FMV_SOURCE_TABS.find((t) => t.id === b.dataset['fmvSource']);
                if (!tab)
                    return;
                state.activeSourceId = tab.id;
                state.activeClipLabel = tab.id === 'local-file' && state.activeObjectUrl ? state.activeClipLabel : tab.label;
                render();
            });
        });
        bindFmvTransport(rootEl, state, video, seekTo, render);
        bindRoiCalculator(rootEl, state);
        paintFrame();
        if (!isLocal && state.isPlaying && typeof requestAnimationFrame === 'function') {
            lastTickMs = 0;
            rafId = requestAnimationFrame(tick);
        }
    };
    render();
    const versionUrl = resolveStaticAssetUrl('version.json', { basePath: realBasePath });
    void globalThis
        .fetch?.(versionUrl)
        .then((r) => (r.ok ? r.json() : null))
        .then((d) => {
        state.versionSha = d ? `${(d.commitSha || '').slice(0, 8)} (${d.releaseId || 'stamped'})` : 'local-ato-sha';
        render();
    })
        .catch(() => { state.versionSha = 'offline-airgap-sha'; render(); });
}
if (typeof document !== 'undefined') {
    mountMissionConsole(document.getElementById('mission-root'));
}
