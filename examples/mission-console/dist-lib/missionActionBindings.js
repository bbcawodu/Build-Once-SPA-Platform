import { evaluateEnclaveBoundaryProbe, runAllEnclaveBoundaryAudit } from "./enclaveAudit.js";
import { ENCLAVE_PROFILES, FMV_SOURCE_TABS } from "./missionData.js";
/** Builds a hash-prefixed enclave route anchored to the active host base path. */
export function buildEnclaveBrowserPath(realBasePath, enclaveId) {
    const base = realBasePath === '/' ? '' : realBasePath.replace(/\/+$/, '');
    return `${base}/#/enclave/${enclaveId}`;
}
/** Wires enclave view toggles, promotion stages, security boundary probes, and FMV source tabs. */
export function bindMissionEnclaveActions(rootEl, state, realBasePath, render) {
    const pushEnclaveUrl = (enclaveId) => {
        if (typeof history !== 'undefined' && typeof history.pushState === 'function') {
            history.pushState({ enclaveId }, '', buildEnclaveBrowserPath(realBasePath, enclaveId));
        }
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
            if (!next)
                return;
            state.enclave = next;
            state.enclaveViewMode = 'single-enclave';
            pushEnclaveUrl(next.id);
            render();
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
        rootEl.querySelector('#enclave-audit-results')?.scrollIntoView?.({ behavior: 'smooth', block: 'start' });
    };
    rootEl.querySelector('#btn-audit-all-enclaves')?.addEventListener('click', runAllAudit);
    rootEl.querySelector('#btn-cold-start-audit')?.addEventListener('click', runAllAudit);
    rootEl.querySelector('#btn-probe-enclave-boundary')?.addEventListener('click', () => {
        const probe = state.enclave.previewGate
            ? 'unauthenticated-access'
            : state.enclave.id === 'airgap-scif' || state.enclave.id === 'test-stand-file'
                ? 'external-cdn-egress'
                : 'same-sha-load';
        state.boundaryVerdicts = [
            evaluateEnclaveBoundaryProbe(state.enclave, probe, state.previewUnlocked),
            ...state.boundaryVerdicts,
        ].slice(0, 6);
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
}
/** Wires the interactive enclave ROI sliders to recompute avoided rebuilds and engineering savings. */
export function bindRoiCalculator(rootEl, state) {
    const recalc = () => {
        const avoided = Math.max(1, state.calcEnclaves - 1) * state.calcReleasesPerMonth * 12;
        const hrs = Math.round(avoided * 1.4);
        const set = (id, val) => {
            const el = rootEl.querySelector(id);
            if (el)
                el.textContent = val;
        };
        set('#calc-enclaves-val', String(state.calcEnclaves));
        set('#calc-releases-val', String(state.calcReleasesPerMonth));
        set('#calc-rebuilds', `${avoided} rebuilds/yr avoided`);
        set('#calc-hours', `${hrs} eng-hrs/yr`);
        set('#calc-dollars', `$${(hrs * 135).toLocaleString()}/yr (@ $135/hr)`);
    };
    rootEl.querySelector('#calc-enclaves')?.addEventListener('input', (e) => {
        state.calcEnclaves = Number(e.target.value) || 4;
        recalc();
    });
    rootEl.querySelector('#calc-releases')?.addEventListener('input', (e) => {
        state.calcReleasesPerMonth = Number(e.target.value) || 8;
        recalc();
    });
}
