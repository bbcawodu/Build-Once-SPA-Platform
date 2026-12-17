import { resolveBasePath, resolveStaticAssetUrl } from '@build-once-spa/runtime-base-path';
import { evaluateEnclaveBoundaryProbe, runAllEnclaveBoundaryAudit } from "./enclaveAudit.js";
import { drawFmvSensorFrame } from "./fmvCanvasRenderer.js";
import { runMissionNetworkProbe } from "./liveNetworkProof.js";
import { bindFmvTransport, bindRoiCalculator, updateTelemetryDom, } from "./missionControls.js";
import { ENCLAVE_PROFILES, FMV_SOURCE_TABS } from "./missionData.js";
import { renderMissionConsoleHtml } from "./missionRender.js";
function buildEnclaveBrowserPath(realBasePath, enclaveId) {
    const base = realBasePath === '/' ? '' : realBasePath.replace(/\/+$/, '');
    return `${base}/#/enclave/${enclaveId}`;
}
function createInitialState() {
    const currentUrl = typeof location !== 'undefined' ? `${location.pathname}${location.hash}` : '';
    const initialEnclave = ENCLAVE_PROFILES.find((p) => currentUrl.includes(`/enclave/${p.id}`)) ?? ENCLAVE_PROFILES[0];
    return {
        enclave: initialEnclave,
        enclaveViewMode: currentUrl.includes('/enclave/') ? 'single-enclave' : 'sky-high-matrix',
        boundaryVerdicts: [],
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
/** Mounts the interactive mission console with Sky-High 4-Enclave Overview, real URLs, live SHA-256 probe & EO/IR gimbal. */
export function mountMissionConsole(rootEl) {
    if (!rootEl)
        return;
    const state = createInitialState();
    const realBasePath = resolveBasePath();
    let rafId = 0;
    let lastTickMs = 0;
    let networkProof = {
        brokenUrl: '/assets/mission-console.js',
        brokenHttpStatus: 'probing...',
        liveHttpStatus: 'probing...',
        liveBytes: 0,
        liveSha256: 'computing...',
    };
    const pushEnclaveUrl = (enclaveId) => {
        if (typeof history !== 'undefined' && typeof history.pushState === 'function') {
            history.pushState({ enclaveId }, '', buildEnclaveBrowserPath(realBasePath, enclaveId));
        }
    };
    const stopLoop = () => {
        if (rafId && typeof cancelAnimationFrame === 'function')
            cancelAnimationFrame(rafId);
        rafId = 0;
    };
    const render = () => {
        stopLoop();
        const browserPathname = typeof location !== 'undefined'
            ? `${location.pathname}${location.hash}`
            : buildEnclaveBrowserPath(realBasePath, state.enclave.id);
        const simulatedBase = resolveBasePath({
            runtimeGlobal: { location: { protocol: state.enclave.protocol, pathname: state.enclave.pathname } },
            mountPatterns: [/^\/(?:dev-nipr|govcloud\/previews\/pr-\d+|scif-enclave\/ops-v4)/],
        });
        const assetUrl = resolveStaticAssetUrl('assets/mission-console.js', {
            basePath: simulatedBase,
            runtimeGlobal: { location: { protocol: state.enclave.protocol, pathname: state.enclave.pathname } },
        });
        rootEl.innerHTML = renderMissionConsoleHtml({
            enclave: state.enclave, enclaveViewMode: state.enclaveViewMode, boundaryVerdicts: state.boundaryVerdicts,
            resolvedBasePath: simulatedBase, browserPathname, assetUrl,
            versionSha: state.versionSha, networkProof, previewUnlocked: state.previewUnlocked,
            activeSourceId: state.activeSourceId, activeClipLabel: state.activeClipLabel,
            isPlaying: state.isPlaying, markers: state.markers,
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
        rootEl.querySelectorAll('button[data-enclave-view]').forEach((b) => {
            b.addEventListener('click', () => {
                state.enclaveViewMode = b.dataset['enclaveView'] === 'single-enclave' ? 'single-enclave' : 'sky-high-matrix';
                render();
            });
        });
        rootEl.querySelectorAll('button[data-enclave-id]').forEach((b) => {
            b.addEventListener('click', () => {
                const next = ENCLAVE_PROFILES.find((p) => p.id === b.dataset['enclaveId']);
                if (next) {
                    state.enclave = next;
                    state.enclaveViewMode = 'single-enclave';
                    pushEnclaveUrl(next.id);
                    render();
                }
            });
        });
        rootEl.querySelector('#btn-promote-next')?.addEventListener('click', () => {
            const idx = ENCLAVE_PROFILES.findIndex((p) => p.id === state.enclave.id);
            state.enclave = ENCLAVE_PROFILES[(idx + 1) % ENCLAVE_PROFILES.length];
            state.enclaveViewMode = 'single-enclave';
            pushEnclaveUrl(state.enclave.id);
            render();
        });
        const runAllAudit = () => {
            const audit = runAllEnclaveBoundaryAudit(state.previewUnlocked);
            state.boundaryVerdicts = [...audit.verdicts];
            render();
            rootEl.querySelector('#enclave-audit-results')?.scrollIntoView?.({ behavior: 'smooth', block: 'center' });
        };
        rootEl.querySelector('#btn-audit-all-enclaves')?.addEventListener('click', runAllAudit);
        rootEl.querySelector('#btn-cold-start-audit')?.addEventListener('click', runAllAudit);
        rootEl.querySelector('#btn-probe-enclave-boundary')?.addEventListener('click', () => {
            const probe = state.enclave.previewGate
                ? 'unauthenticated-access'
                : state.enclave.id === 'airgap-scif' || state.enclave.id === 'test-stand-file'
                    ? 'external-cdn-egress'
                    : 'same-sha-load';
            state.boundaryVerdicts = [evaluateEnclaveBoundaryProbe(state.enclave, probe, state.previewUnlocked), ...state.boundaryVerdicts].slice(0, 6);
            render();
        });
        rootEl.querySelector('#btn-unlock-gov')?.addEventListener('click', () => { state.previewUnlocked = true; render(); });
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
    if (typeof history !== 'undefined' && typeof history.replaceState === 'function') {
        if (typeof location !== 'undefined' && !`${location.pathname}${location.hash}`.includes('/enclave/')) {
            history.replaceState({ enclaveId: state.enclave.id }, '', buildEnclaveBrowserPath(realBasePath, state.enclave.id));
        }
    }
    render();
    void runMissionNetworkProbe(realBasePath).then((p) => { networkProof = p; render(); });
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
