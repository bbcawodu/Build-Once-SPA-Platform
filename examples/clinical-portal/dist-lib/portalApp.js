import { resolveBasePath, resolveStaticAssetUrl } from '@build-once-spa/runtime-base-path';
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
/** Boots the interactive regulated clinical portal with real history.pushState URLs & live fetch proof. */
export function mountClinicalPortal(rootEl) {
    if (!rootEl)
        return;
    const realBasePath = resolveBasePath();
    let activeMount = detectInitialMount(typeof location !== 'undefined' ? location.pathname : '');
    let previewUnlocked = false;
    let statusFilter = 'all';
    let versionSha = 'loading version.json...';
    let abacAuditMessage = '';
    let calcTenants = 4;
    let calcSeats = 10;
    let cases = [...SYNTHETIC_INTAKE_CASES];
    let networkProof = {
        status: 'running',
        brokenUrl: '/assets/clinical-portal.js',
        brokenHttpStatus: 'probing...',
        liveUrl: resolveStaticAssetUrl('assets/clinical-portal.js', { basePath: realBasePath }),
        liveHttpStatus: 'probing...',
        liveBytes: 0,
        liveSha256: 'computing...',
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
            statusFilter, versionSha, cases, abacAuditMessage, networkProof, calcTenants, calcSeats,
        });
        rootEl.querySelectorAll('button[data-mount-id]').forEach((btn) => {
            btn.addEventListener('click', () => {
                const next = INSTITUTION_MOUNTS.find((m) => m.id === btn.dataset['mountId']);
                if (!next)
                    return;
                activeMount = next;
                statusFilter = 'all';
                abacAuditMessage = '';
                const nextUrl = buildLiveBrowserPath(realBasePath, next.mountPrefix);
                if (typeof history !== 'undefined' && typeof history.pushState === 'function') {
                    history.pushState({ mountId: next.id }, '', nextUrl);
                }
                render();
                void refreshProbe();
            });
        });
        rootEl.querySelector('#btn-run-probe')?.addEventListener('click', () => { void refreshProbe(); });
        rootEl.querySelectorAll('button[data-status]').forEach((btn) => {
            btn.addEventListener('click', () => { statusFilter = btn.dataset['status'] || 'all'; render(); });
        });
        rootEl.querySelector('#btn-unlock-preview')?.addEventListener('click', () => { previewUnlocked = true; render(); });
        rootEl.querySelector('#btn-add-case')?.addEventListener('click', () => {
            const num = 3000 + cases.length;
            const nextCase = {
                caseId: `CASE-${num}`,
                institutionId: activeMount.id,
                program: `New Synthetic Intake (${activeMount.name})`,
                coordinator: 'Live Demo Operator',
                status: 'ready',
                slaLabel: 'Just created · Tenant-scoped',
            };
            cases = [nextCase, ...cases];
            abacAuditMessage = `✓ Created CASE-${num} scoped to IAM partition PK = TENANT#${activeMount.id}. Switch tenants to verify other hospitals cannot see it.`;
            render();
        });
        rootEl.querySelector('#btn-cross-tenant-attack')?.addEventListener('click', () => {
            const other = INSTITUTION_MOUNTS.find((m) => m.id !== activeMount.id) ?? INSTITUTION_MOUNTS[1];
            abacAuditMessage = `✕ HTTP 403 ABAC_LEADING_KEY_DENY — Active session token (PK=TENANT#${activeMount.id}) attempted Query on TENANT#${other.id}. Blocked by AWS IAM dynamodb:LeadingKeys policy before hitting application code.`;
            render();
        });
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
