import { resolveBasePath, resolveStaticAssetUrl } from '@build-once-spa/runtime-base-path';
import { CLINICAL_PM_SCORECARD_COPY } from "./abacPlainCopy.js";
import { ABAC_PRINCIPALS, evaluateAbacAccess, runFullBoundaryVerificationSuite, } from "./abacSimulator.js";
import { runLiveBuildOnceProbe } from "./liveNetworkProof.js";
import { INSTITUTION_MOUNTS, SYNTHETIC_INTAKE_CASES, } from "./portalData.js";
import { renderClinicalPortalHtml } from "./portalRender.js";
export { renderClinicalPortalHtml } from "./portalRender.js";
function detectInitialMount(pathname) {
    const matched = INSTITUTION_MOUNTS.find((m) => pathname.includes(m.mountPrefix));
    return matched ?? INSTITUTION_MOUNTS[0];
}
function buildLiveBrowserPath(realBasePath, mountPrefix) {
    const base = realBasePath === '/' ? '' : realBasePath.replace(/\/+$/, '');
    return `${base}${mountPrefix}/cases`;
}
function findPrincipalForSite(siteId) {
    return ABAC_PRINCIPALS.find((p) => p.siteId === siteId) ?? ABAC_PRINCIPALS[1];
}
/** Boots the regulated clinical portal with real history.pushState URLs, live SHA-256 probes, and Sky-High -> Isolated ABAC testing. */
export function mountClinicalPortal(rootEl) {
    if (!rootEl)
        return;
    const realBasePath = resolveBasePath();
    let activeMount = detectInitialMount(typeof location !== 'undefined' ? location.pathname : '');
    let previewUnlocked = false;
    let abacViewMode = 'sky-high-admin';
    let activePrincipal = ABAC_PRINCIPALS[0];
    let versionSha = 'loading version.json...';
    let suiteSummary = '';
    let calcTenants = 4;
    let calcSeats = 10;
    let cases = [...SYNTHETIC_INTAKE_CASES];
    let auditLog = [];
    let networkProof = {
        status: 'running',
        brokenUrl: '/assets/clinical-portal.js',
        brokenHttpStatus: 'probing...',
        liveUrl: resolveStaticAssetUrl('assets/clinical-portal.js', { basePath: realBasePath }),
        liveHttpStatus: 'probing...',
        liveBytes: 0,
        liveSha256: 'computing...',
    };
    const bindCalculator = () => {
        const recalc = () => {
            const paas = calcTenants * 4800 + calcSeats * 2400 + 18000;
            const aws = Math.max(12, calcTenants * 6);
            const set = (id, txt) => {
                const el = rootEl.querySelector(id);
                if (el)
                    el.textContent = txt;
            };
            set('#p-tenants-val', String(calcTenants));
            set('#p-seats-val', String(calcSeats));
            set('#p-paas', `$${paas.toLocaleString()}/yr`);
            set('#p-aws', `~$${aws.toLocaleString()}/yr ($0.05–$1.50/mo floor)`);
            set('#p-save', `$${Math.max(0, paas - aws).toLocaleString()}/yr kept in-account`);
        };
        rootEl.querySelector('#p-tenants')?.addEventListener('input', (e) => {
            calcTenants = Number(e.target.value) || 4;
            recalc();
        });
        rootEl.querySelector('#p-seats')?.addEventListener('input', (e) => {
            calcSeats = Number(e.target.value) || 10;
            recalc();
        });
    };
    const render = () => {
        const browserPathname = typeof location !== 'undefined' ? location.pathname : buildLiveBrowserPath(realBasePath, activeMount.mountPrefix);
        const simulatedBase = resolveBasePath({
            runtimeGlobal: { location: { protocol: 'https:', pathname: `${activeMount.mountPrefix}/cases` } },
            mountPatterns: [/^\/(?:hospital-north|clinic-west|enclave\/mission-ops|previews\/pr-\d+)/],
        });
        const assetUrl = resolveStaticAssetUrl('assets/clinical-portal.js', { basePath: simulatedBase });
        rootEl.innerHTML = renderClinicalPortalHtml({
            activeMount, resolvedBasePath: simulatedBase, browserPathname, assetUrl, previewUnlocked,
            abacViewMode, activePrincipal, versionSha, cases, auditLog, suiteSummary, networkProof, calcTenants, calcSeats,
        });
        rootEl.querySelectorAll('button[data-mount-id]').forEach((btn) => {
            btn.addEventListener('click', () => {
                const next = INSTITUTION_MOUNTS.find((m) => m.id === btn.dataset['mountId']);
                if (!next)
                    return;
                activeMount = next;
                if (abacViewMode === 'isolated-role')
                    activePrincipal = findPrincipalForSite(next.id);
                const nextUrl = buildLiveBrowserPath(realBasePath, next.mountPrefix);
                if (typeof history !== 'undefined' && typeof history.pushState === 'function') {
                    history.pushState({ mountId: next.id }, '', nextUrl);
                }
                render();
                void refreshProbe();
            });
        });
        rootEl.querySelectorAll('button[data-abac-view]').forEach((btn) => {
            btn.addEventListener('click', () => {
                const mode = btn.dataset['abacView'] === 'isolated-role' ? 'isolated-role' : 'sky-high-admin';
                abacViewMode = mode;
                activePrincipal = mode === 'sky-high-admin' ? ABAC_PRINCIPALS[0] : (activePrincipal.id === 'super-admin' ? findPrincipalForSite(activeMount.id) : activePrincipal);
                render();
            });
        });
        rootEl.querySelectorAll('button[data-impersonate-id]').forEach((btn) => {
            btn.addEventListener('click', () => {
                const picked = ABAC_PRINCIPALS.find((p) => p.id === btn.dataset['impersonateId']);
                if (!picked)
                    return;
                activePrincipal = picked;
                abacViewMode = picked.id === 'super-admin' ? 'sky-high-admin' : 'isolated-role';
                render();
            });
        });
        rootEl.querySelectorAll('button[data-probe-case]').forEach((btn) => {
            btn.addEventListener('click', () => {
                const target = cases.find((c) => c.caseId === btn.dataset['probeCase']);
                const action = btn.dataset['probeAction'] === 'UpdateStatus' ? 'UpdateStatus' : 'GetItem';
                if (!target)
                    return;
                const decision = evaluateAbacAccess(activePrincipal, target, action);
                if (decision.allowed && action === 'UpdateStatus') {
                    cases = cases.map((c) => (c.caseId === target.caseId ? { ...c, status: 'completed', slaLabel: `Approved by ${activePrincipal.label}` } : c));
                }
                auditLog = [decision, ...auditLog].slice(0, 12);
                render();
            });
        });
        rootEl.querySelector('#btn-add-case')?.addEventListener('click', () => {
            const targetSite = activePrincipal.siteId === '*' ? activeMount.id : activePrincipal.siteId;
            const num = 3000 + cases.length;
            const candidate = {
                caseId: `CASE-${num}`,
                institutionId: targetSite,
                group: activePrincipal.group,
                program: `New Tenant-Scoped Intake (${activePrincipal.label})`,
                coordinator: activePrincipal.label,
                status: 'ready',
                slaLabel: 'Just created · Partition-scoped',
            };
            const decision = evaluateAbacAccess(activePrincipal, candidate, 'PutItem');
            if (decision.allowed)
                cases = [candidate, ...cases];
            auditLog = [decision, ...auditLog].slice(0, 12);
            render();
        });
        const runBoundarySuite = (scrollSelector) => {
            const suite = runFullBoundaryVerificationSuite(cases);
            suiteSummary = suite.passedAssertions === suite.totalProbes
                ? CLINICAL_PM_SCORECARD_COPY.headline
                : `${suite.passedAssertions} of ${suite.totalProbes} Security Checks Passed`;
            auditLog = [...suite.decisions, ...auditLog].slice(0, 12);
            render();
            rootEl.querySelector(scrollSelector)?.scrollIntoView?.({ behavior: 'smooth', block: 'start' });
        };
        rootEl.querySelector('#btn-run-boundary-suite')?.addEventListener('click', () => { runBoundarySuite('#abac-audit-panel'); });
        rootEl.querySelector('#btn-cold-start-proof')?.addEventListener('click', () => { runBoundarySuite('#abac-audit-panel'); });
        rootEl.querySelector('#btn-run-probe')?.addEventListener('click', () => { void refreshProbe(); });
        rootEl.querySelector('#btn-unlock-preview')?.addEventListener('click', () => { previewUnlocked = true; render(); });
        bindCalculator();
    };
    const refreshProbe = async () => {
        networkProof = await runLiveBuildOnceProbe(realBasePath, '/assets/clinical-portal.js', 'assets/clinical-portal.js');
        render();
    };
    if (typeof history !== 'undefined' && typeof history.replaceState === 'function') {
        const initialPath = buildLiveBrowserPath(realBasePath, activeMount.mountPrefix);
        if (typeof location !== 'undefined' && !location.pathname.includes(activeMount.mountPrefix)) {
            history.replaceState({ mountId: activeMount.id }, '', initialPath);
        }
    }
    render();
    void refreshProbe();
    const versionUrl = resolveStaticAssetUrl('version.json', { basePath: realBasePath });
    void globalThis
        .fetch?.(versionUrl)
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
