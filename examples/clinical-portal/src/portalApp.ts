import { resolveBasePath, resolveStaticAssetUrl } from '@build-once-spa/runtime-base-path';
import {
  INSTITUTION_MOUNTS,
  SYNTHETIC_INTAKE_CASES,
  type InstitutionMountProfile,
} from './portalData.ts';
import { CLINICAL_PORTAL_STYLES } from './portalStyles.ts';

/** Runtime telemetry state rendered in the clinical portal audit panel. */
export interface PortalViewModel {
  activeMount: InstitutionMountProfile;
  resolvedBasePath: string;
  assetUrl: string;
  previewUnlocked: boolean;
  statusFilter: string;
  versionSha: string;
}

function escapeHtml(raw: string): string {
  return raw
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

/** Pure HTML renderer proving one immutable bundle adapts across clinical & GovCloud subpaths. */
export function renderClinicalPortalHtml(vm: PortalViewModel): string {
  const cases = SYNTHETIC_INTAKE_CASES.filter(
    (c) =>
      (c.institutionId === vm.activeMount.id || vm.statusFilter === 'all-orgs') &&
      (vm.statusFilter === 'all' || vm.statusFilter === 'all-orgs' || c.status === vm.statusFilter),
  );
  const blockedByGate = vm.activeMount.previewTokenRequired && !vm.previewUnlocked;

  return `
    <style>${CLINICAL_PORTAL_STYLES}</style>
    <main class="wrap">
      <header class="banner">
        <div>
          <div class="kicker">Build-Once-SPA-Platform · Synthetic Non-PHI Demo</div>
          <h1>${escapeHtml(vm.activeMount.name)}</h1>
          <p class="sub">Zero-rebuild regulated client portal proving <strong>one SHA-verified artifact</strong> mounts cleanly across hospital subpaths, gated clinical PR previews, and air-gapped AWS GovCloud enclaves—with zero Vercel/Netlify third-party edge transit.</p>
        </div>
        <span class="pill">● ${escapeHtml(vm.activeMount.sector)}</span>
      </header>

      <section class="panel" aria-label="Multi-Institution Mount Switcher">
        <h2>1. Why Build-Once Multi-Tenant / Enclave Routing Matters (Live Proof)</h2>
        <p class="problem-note"><strong>The real-world problem:</strong> Hospitals, Medicaid contractors, and GovCloud agencies mount portals behind institutional reverse-proxy prefixes (<code>/hospital-north</code>, <code>/clinic-west</code>, <code>/enclave/mission-ops</code>, <code>/previews/pr-142</code>). Standard React/Vite SPAs hardcode <code>/assets/</code> at compile time — so they return HTTP 404 unless you rebuild separate bundles per tenant. Click any environment below to compare a broken hardcoded SPA against runtime base-path resolution using the <strong>exact same SHA-256 artifact</strong>.</p>
        <div class="btn-row" role="tablist" aria-label="Institutional Environments">
          ${INSTITUTION_MOUNTS.map((m) => {
            const on = m.id === vm.activeMount.id;
            return `<button type="button" role="tab" aria-selected="${on}" class="${on ? 'active' : ''}" data-mount-id="${escapeHtml(m.id)}">${escapeHtml(m.name)} (${escapeHtml(m.mountPrefix)})</button>`;
          }).join('')}
        </div>
        <div class="diff-grid">
          <div class="diff-card diff-fail">
            <span class="diff-title">✕ Standard Hardcoded SPA (404 / Must Rebuild Per Hospital)</span>
            <div class="diff-code">GET /assets/clinical-portal.js → 404 Not Found when served under ${escapeHtml(vm.activeMount.mountPrefix)}/</div>
            <div>Forces separate CI pipelines, separate S3 buckets, and re-verification of every tenant bundle.</div>
          </div>
          <div class="diff-card diff-pass">
            <span class="diff-title">✓ Build-Once-SPA (200 OK · 0 Rebuilds · Same SHA)</span>
            <div class="diff-code">GET ${escapeHtml(vm.assetUrl)} → 200 OK (SHA: ${escapeHtml(vm.versionSha)})</div>
            <div>Identical immutable tarball adapts live to <code>${escapeHtml(vm.resolvedBasePath || '/')}</code> with zero code changes.</div>
          </div>
        </div>
        <div class="kv-grid">
          <div class="kv-box"><span class="kv-label">Resolved Runtime Base Path</span><span class="kv-val">${escapeHtml(vm.resolvedBasePath || '/')}</span></div>
          <div class="kv-box"><span class="kv-label">Immutable Artifact SHA (version.json)</span><span class="kv-val">${escapeHtml(vm.versionSha)}</span></div>
          <div class="kv-box"><span class="kv-label">Resolved Asset URL</span><span class="kv-val">${escapeHtml(vm.assetUrl)}</span></div>
          <div class="kv-box"><span class="kv-label">AWS Residency &amp; Auth Contract</span><span class="kv-val">${escapeHtml(vm.activeMount.residency)} · ${escapeHtml(vm.activeMount.authMode)}</span></div>
        </div>
      </section>

      <section class="panel" aria-label="Care Coordination Queue">
        <h2>2. Care-Coordination &amp; Assurance Queue (100% Synthetic Non-PHI)</h2>
        ${
          blockedByGate
            ? `<div class="gate-box">
                <div><strong>HTTP 403 Preview Gate Active:</strong> Ephemeral preview <code>/previews/pr-142</code> requires a signed <code>?preview_token</code> bootstrap cookie before exposing clinical QA UI.</div>
                <button type="button" class="primary" id="btn-unlock-preview">Simulate ?preview_token=clinical-qa-2026 (302 Cookie)</button>
              </div>`
            : `<div class="btn-row">
                <button type="button" class="${vm.statusFilter === 'all' ? 'active' : ''}" data-status="all">Tenant Queue</button>
                <button type="button" class="${vm.statusFilter === 'ready' ? 'active' : ''}" data-status="ready">Ready</button>
                <button type="button" class="${vm.statusFilter === 'pending' ? 'active' : ''}" data-status="pending">Pending</button>
                <button type="button" class="${vm.statusFilter === 'completed' ? 'active' : ''}" data-status="completed">Completed</button>
                <button type="button" class="${vm.statusFilter === 'all-orgs' ? 'active' : ''}" data-status="all-orgs">Show All Tenants</button>
              </div>
              <div class="case-list">
                ${cases
                  .map(
                    (c) => `<div class="case-row">
                      <div><span class="case-id">${escapeHtml(c.caseId)}</span><strong>${escapeHtml(c.program)}</strong> · <span>${escapeHtml(c.coordinator)}</span></div>
                      <div><span class="badge ${escapeHtml(c.status)}">${escapeHtml(c.status)}</span> <small>${escapeHtml(c.slaLabel)}</small></div>
                    </div>`,
                  )
                  .join('')}
              </div>`
        }
      </section>

      <section class="panel" aria-label="Compliance and Cost Guarantees">
        <h2>3. Verified Private AWS Controls &amp; Cost Floor</h2>
        <div class="kv-grid">
          <div class="kv-box"><span class="kv-label">Edge Residency</span><span class="kv-val">Private S3 OAC + CloudFront JS 2.0 + enforceSSL (0 NAT Gateways)</span></div>
          <div class="kv-box"><span class="kv-label">IAM &amp; Encryption</span><span class="kv-val">Split KMS keys + DynamoDB LeadingKeys ABAC + 13 CDK IAM assertions</span></div>
          <div class="kv-box"><span class="kv-label">AWS Monthly Operating Floor</span><span class="kv-val">$0.05–$1.50/mo vs $2,500–$4,500/mo Enterprise PaaS + BAA</span></div>
          <div class="kv-box"><span class="kv-label">Source &amp; Portfolio</span><span class="kv-val"><a href="https://github.com/build-once-spa/Build-Once-SPA-Platform" target="_blank" rel="noopener">Build-Once-SPA-Platform ↗</a> · <a href="https://bbcawodu.github.io/" target="_blank" rel="noopener">Bradley Awodu ↗</a></span></div>
        </div>
      </section>
    </main>
  `;
}

/** Boots the interactive regulated clinical portal and wires zero-rebuild mount switching. */
export function mountClinicalPortal(rootEl: HTMLElement | null): void {
  if (!rootEl) return;

  let activeMount: InstitutionMountProfile = INSTITUTION_MOUNTS[0]!;
  let previewUnlocked = false;
  let statusFilter = 'all';
  let versionSha = 'loading version.json...';
  const realBasePath = resolveBasePath();

  const render = (): void => {
    const simulatedBase = resolveBasePath({
      runtimeGlobal: { location: { protocol: 'https:', pathname: `${activeMount.mountPrefix}/cases` } },
      mountPatterns: [/^\/(?:hospital-north|clinic-west|enclave\/mission-ops|previews\/pr-\d+)/],
    });
    const assetUrl = resolveStaticAssetUrl('assets/clinical-portal.js', { basePath: simulatedBase });

    rootEl.innerHTML = renderClinicalPortalHtml({
      activeMount,
      resolvedBasePath: simulatedBase,
      assetUrl,
      previewUnlocked,
      statusFilter,
      versionSha,
    });

    rootEl.querySelectorAll<HTMLButtonElement>('button[data-mount-id]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const next = INSTITUTION_MOUNTS.find((m) => m.id === btn.dataset['mountId']);
        if (!next) return;
        activeMount = next;
        statusFilter = 'all';
        render();
      });
    });

    rootEl.querySelectorAll<HTMLButtonElement>('button[data-status]').forEach((btn) => {
      btn.addEventListener('click', () => {
        statusFilter = btn.dataset['status'] || 'all';
        render();
      });
    });

    rootEl.querySelector('#btn-unlock-preview')?.addEventListener('click', () => {
      previewUnlocked = true;
      render();
    });
  };

  render();

  const versionUrl = resolveStaticAssetUrl('version.json', { basePath: realBasePath });
  void globalThis
    .fetch?.(versionUrl)
    .then((r) => (r.ok ? r.json() : null))
    .then((d: { commitSha?: string; releaseId?: string } | null) => {
      versionSha = d ? `${(d.commitSha || '').slice(0, 8)} (${d.releaseId || 'stamped'})` : 'local-build-once-sha';
      render();
    })
    .catch(() => {
      versionSha = 'offline-airgap-bundle';
      render();
    });
}

if (typeof document !== 'undefined') {
  mountClinicalPortal(document.getElementById('portal-root'));
}
