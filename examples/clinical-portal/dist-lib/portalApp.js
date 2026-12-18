import { resolveBasePath, resolveStaticAssetUrl } from '@build-once-spa/runtime-base-path';
import { ABAC_PRINCIPALS } from "./abacSimulator.js";
import { runLiveBuildOnceProbe } from "./liveNetworkProof.js";
import { bindPortalActionControls, buildLiveBrowserPath } from "./portalActionBindings.js";
import { INSTITUTION_MOUNTS, SYNTHETIC_INTAKE_CASES } from "./portalData.js";
import { bindMobileDrawer, bindPortalCalculator, bindRovingTablists } from "./portalInteractions.js";
import { renderClinicalPortalHtml } from "./portalRender.js";
export { renderClinicalPortalHtml } from "./portalRender.js";
function detectInitialMount(pathname) {
    return INSTITUTION_MOUNTS.find((m) => pathname.includes(m.mountPrefix)) ?? INSTITUTION_MOUNTS[0];
}
/** Boots the regulated clinical portal with real history.pushState URLs, live SHA-256 probes, and Sky-High -> Isolated ABAC testing. */
export function mountClinicalPortal(rootEl) {
    if (!rootEl)
        return;
    const realBasePath = resolveBasePath();
    const calcState = { calcTenants: 4, calcSeats: 10 };
    const state = {
        activeMount: detectInitialMount(typeof location !== 'undefined' ? location.pathname : ''),
        previewUnlocked: false,
        abacViewMode: 'sky-high-admin',
        activePrincipal: ABAC_PRINCIPALS[0],
        suiteSummary: '',
        cases: [...SYNTHETIC_INTAKE_CASES],
        auditLog: [],
    };
    let versionSha = 'loading version.json...';
    let pendingFocusSelector = '';
    let cleanupDrawer = () => { };
    let networkProof = {
        status: 'running', brokenUrl: '/assets/clinical-portal.js', brokenHttpStatus: 'probing...',
        liveUrl: resolveStaticAssetUrl('assets/clinical-portal.js', { basePath: realBasePath }),
        liveHttpStatus: 'probing...', liveBytes: 0, liveSha256: 'computing...',
    };
    const render = () => {
        cleanupDrawer();
        const browserPathname = typeof location !== 'undefined' ? location.pathname : buildLiveBrowserPath(realBasePath, state.activeMount.mountPrefix);
        const simulatedBase = resolveBasePath({
            runtimeGlobal: { location: { protocol: 'https:', pathname: `${state.activeMount.mountPrefix}/cases` } },
            mountPatterns: [/^\/(?:hospital-north|clinic-west|enclave\/mission-ops|previews\/pr-\d+)/],
        });
        const assetUrl = resolveStaticAssetUrl('assets/clinical-portal.js', { basePath: simulatedBase });
        rootEl.innerHTML = renderClinicalPortalHtml({
            activeMount: state.activeMount, resolvedBasePath: simulatedBase, browserPathname, assetUrl,
            previewUnlocked: state.previewUnlocked, abacViewMode: state.abacViewMode,
            activePrincipal: state.activePrincipal, versionSha, cases: state.cases, auditLog: state.auditLog,
            suiteSummary: state.suiteSummary, networkProof, calcTenants: calcState.calcTenants, calcSeats: calcState.calcSeats,
        });
        bindPortalActionControls(rootEl, state, realBasePath, render, refreshProbe);
        bindPortalCalculator(rootEl, calcState);
        bindRovingTablists(rootEl, (sel) => { pendingFocusSelector = sel; });
        cleanupDrawer = bindMobileDrawer(rootEl);
        if (pendingFocusSelector) {
            const el = rootEl.querySelector(pendingFocusSelector);
            pendingFocusSelector = '';
            el?.focus();
        }
    };
    const refreshProbe = async () => {
        networkProof = await runLiveBuildOnceProbe(realBasePath, '/assets/clinical-portal.js', 'assets/clinical-portal.js');
        render();
    };
    if (typeof history !== 'undefined' && typeof history.replaceState === 'function') {
        if (typeof location !== 'undefined' && !location.pathname.includes(state.activeMount.mountPrefix)) {
            history.replaceState({ mountId: state.activeMount.id }, '', buildLiveBrowserPath(realBasePath, state.activeMount.mountPrefix));
        }
    }
    render();
    void refreshProbe();
    void globalThis
        .fetch?.(resolveStaticAssetUrl('version.json', { basePath: realBasePath }))
        .then((r) => (r.ok ? r.json() : null))
        .then((d) => {
        versionSha = d ? `${(d.commitSha || '').slice(0, 8)} (${d.releaseId || 'stamped'})` : 'local-build-once-sha';
        render();
    })
        .catch(() => { versionSha = 'offline-airgap-bundle'; render(); });
}
if (typeof document !== 'undefined') {
    mountClinicalPortal(document.getElementById('portal-root'));
}
