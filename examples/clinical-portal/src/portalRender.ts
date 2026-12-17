import type { LiveNetworkProof } from './liveNetworkProof.ts';
import {
  INSTITUTION_MOUNTS,
  type InstitutionMountProfile,
  type SyntheticIntakeCase,
} from './portalData.ts';
import { CLINICAL_PORTAL_STYLES } from './portalStyles.ts';

/** Runtime telemetry, live fetch proof, ABAC audit, and cost calculator state. */
export interface PortalViewModel {
  activeMount: InstitutionMountProfile;
  resolvedBasePath: string;
  browserPathname: string;
  assetUrl: string;
  previewUnlocked: boolean;
  statusFilter: string;
  versionSha: string;
  cases: ReadonlyArray<SyntheticIntakeCase>;
  abacAuditMessage: string;
  networkProof: LiveNetworkProof;
  calcTenants: number;
  calcSeats: number;
}

function escapeHtml(raw: string): string {
  return raw
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

/** Pure HTML renderer proving live URL subpath routing, browser SHA-256 verification, and ABAC isolation. */
export function renderClinicalPortalHtml(vm: PortalViewModel): string {
  const filteredCases = vm.cases.filter(
    (c) =>
      (c.institutionId === vm.activeMount.id || vm.statusFilter === 'all-orgs') &&
      (vm.statusFilter === 'all' || vm.statusFilter === 'all-orgs' || c.status === vm.statusFilter),
  );
  const blockedByGate = vm.activeMount.previewTokenRequired && !vm.previewUnlocked;
  const paasAnnual = vm.calcTenants * 4800 + vm.calcSeats * 2400 + 18000;
  const awsAnnual = Math.max(12, vm.calcTenants * 6);
  const netSavings = Math.max(0, paasAnnual - awsAnnual);

  return `
    <style>${CLINICAL_PORTAL_STYLES}</style>
    <main class="wrap">
      <header class="banner">
        <div>
          <div class="kicker">Build-Once-SPA-Platform · Regulated AWS Private Residency Proof</div>
          <h1>${escapeHtml(vm.activeMount.name)}</h1>
          <p class="sub">Proves <strong>one immutable SHA-256 web bundle</strong> runs unchanged across hospital subpaths, gated clinical PR previews, and GovCloud enclaves — changing the <strong>real browser URL</strong> and running a <strong>live browser fetch() + SHA-256 check</strong> with zero rebuilds and zero third-party PaaS transit.</p>
        </div>
        <span class="pill">● ${escapeHtml(vm.activeMount.sector)}</span>
      </header>

      <section class="panel" aria-label="Multi-Institution Mount Switcher">
        <div class="btn-row" style="justify-content:space-between;align-items:center;">
          <h2>1. Live Browser Subpath Routing &amp; Real fetch() SHA-256 Proof</h2>
          <button type="button" id="btn-run-probe">↻ Re-Run Live fetch() + SHA-256 Check</button>
        </div>
        <p class="problem-note"><strong>Watch your browser address bar change:</strong> Clicking any tenant below calls <code>history.pushState()</code> to mount this live page under that institutional prefix (currently <code>${escapeHtml(vm.browserPathname)}</code>) and executes real <code>fetch()</code> probes comparing a hardcoded SPA path against runtime base-path resolution.</p>
        <div class="btn-row" role="tablist" aria-label="Institutional Environments">
          ${INSTITUTION_MOUNTS.map((m) => {
            const on = m.id === vm.activeMount.id;
            return `<button type="button" role="tab" aria-selected="${on}" class="${on ? 'active' : ''}" data-mount-id="${escapeHtml(m.id)}">${escapeHtml(m.name)} (${escapeHtml(m.mountPrefix)})</button>`;
          }).join('')}
        </div>
        <div class="diff-grid">
          <div class="diff-card diff-fail">
            <span class="diff-title">✕ Live Browser Probe: Standard Hardcoded SPA</span>
            <div class="diff-code">fetch("${escapeHtml(vm.networkProof.brokenUrl)}") → ${escapeHtml(vm.networkProof.brokenHttpStatus)}</div>
            <div>Hardcoded root <code>/assets/</code> paths break on subpaths, forcing a separate CI build per hospital or enclave.</div>
          </div>
          <div class="diff-card diff-pass">
            <span class="diff-title">✓ Live Browser Probe: Build-Once-SPA Runtime</span>
            <div class="diff-code">fetch(resolvedBundle) → ${escapeHtml(vm.networkProof.liveHttpStatus)} · ${(vm.networkProof.liveBytes / 1024).toFixed(1)} KB · SHA-256: ${escapeHtml(vm.networkProof.liveSha256)}</div>
            <div>Same byte-for-byte bundle verified live via Web Crypto <code>SHA-256</code> while mounted at <code>${escapeHtml(vm.browserPathname)}</code>.</div>
          </div>
        </div>
        <div class="kv-grid">
          <div class="kv-box"><span class="kv-label">Live Browser URL Path</span><span class="kv-val">${escapeHtml(vm.browserPathname)}</span></div>
          <div class="kv-box"><span class="kv-label">Resolved Asset URL</span><span class="kv-val">${escapeHtml(vm.assetUrl)}</span></div>
          <div class="kv-box"><span class="kv-label">Stamped Commit (version.json)</span><span class="kv-val">${escapeHtml(vm.versionSha)}</span></div>
          <div class="kv-box"><span class="kv-label">AWS Residency &amp; Auth</span><span class="kv-val">${escapeHtml(vm.activeMount.residency)}</span></div>
        </div>
      </section>

      <section class="panel" aria-label="Tenant Isolation and ABAC Demo">
        <h2>2. Interactive Tenant Isolation &amp; IAM LeadingKeys ABAC Simulator</h2>
        <p class="problem-note"><strong>Why this section exists:</strong> Sharing one build-once frontend across multiple hospitals or enclaves only works in HIPAA/GovCloud if tenant data is strictly isolated at the AWS IAM layer (<code>dynamodb:LeadingKeys</code> = <code>TENANT#${escapeHtml(vm.activeMount.id)}</code>). Try adding a tenant-scoped synthetic case or triggering an illegal cross-tenant read below.</p>
        ${
          blockedByGate
            ? `<div class="gate-box">
                <div><strong>HTTP 403 Preview Gate Active:</strong> Ephemeral preview <code>/previews/pr-142</code> blocks unauthenticated viewers at CloudFront until a signed <code>?preview_token</code> sets an <code>HttpOnly; Secure</code> cookie.</div>
                <button type="button" class="primary" id="btn-unlock-preview">Simulate ?preview_token=clinical-qa-2026 (302 Cookie)</button>
              </div>`
            : `<div class="btn-row">
                <button type="button" class="${vm.statusFilter === 'all' ? 'active' : ''}" data-status="all">Active Tenant Queue (${filteredCases.length})</button>
                <button type="button" class="${vm.statusFilter === 'ready' ? 'active' : ''}" data-status="ready">Ready</button>
                <button type="button" class="${vm.statusFilter === 'pending' ? 'active' : ''}" data-status="pending">Pending</button>
                <button type="button" class="${vm.statusFilter === 'completed' ? 'active' : ''}" data-status="completed">Completed</button>
                <button type="button" class="primary" id="btn-add-case">+ Add Tenant-Scoped Case</button>
                <button type="button" id="btn-cross-tenant-attack">⚠ Test Cross-Tenant Read Attack</button>
              </div>
              ${vm.abacAuditMessage ? `<div class="gate-box"><div>${escapeHtml(vm.abacAuditMessage)}</div></div>` : ''}
              <div class="case-list">
                ${filteredCases
                  .map(
                    (c) => `<div class="case-row">
                      <div><span class="case-id">${escapeHtml(c.caseId)}</span><strong>${escapeHtml(c.program)}</strong> · <span>${escapeHtml(c.coordinator)}</span> <small style="color:#7ea3c4;">(PK: TENANT#${escapeHtml(c.institutionId)})</small></div>
                      <div><span class="badge ${escapeHtml(c.status)}">${escapeHtml(c.status)}</span> <small>${escapeHtml(c.slaLabel)}</small></div>
                    </div>`,
                  )
                  .join('')}
              </div>`
        }
      </section>

      <section class="panel" aria-label="Private AWS Cost Calculator">
        <h2>3. Interactive Private AWS vs. Enterprise PaaS + HIPAA BAA Cost Calculator</h2>
        <p class="problem-note"><strong>Why this section exists:</strong> Regulated teams often pay $30K–$54K/yr for Enterprise PaaS plans + HIPAA BAA add-ons + per-seat fees just to host static frontend bundles. Slide your team size below to compare against private AWS S3 OAC + CloudFront JS 2.0 (zero NAT Gateways, zero external SaaS transit).</p>
        <div class="kv-grid">
          <label class="kv-box"><span class="kv-label">Hospitals / Enclaves: <strong id="p-tenants-val">${vm.calcTenants}</strong></span><input id="p-tenants" type="range" min="1" max="15" value="${vm.calcTenants}" style="width:100%;" /></label>
          <label class="kv-box"><span class="kv-label">Engineering Seats: <strong id="p-seats-val">${vm.calcSeats}</strong></span><input id="p-seats" type="range" min="3" max="40" value="${vm.calcSeats}" style="width:100%;" /></label>
        </div>
        <div class="kv-grid">
          <div class="kv-box"><span class="kv-label">Enterprise PaaS + HIPAA BAA</span><span class="kv-val" style="color:#fca5a5;" id="p-paas">$${paasAnnual.toLocaleString()}/yr</span></div>
          <div class="kv-box"><span class="kv-label">Private AWS S3 OAC + CloudFront</span><span class="kv-val" style="color:#86efac;" id="p-aws">~$${awsAnnual.toLocaleString()}/yr ($0.05–$1.50/mo floor)</span></div>
          <div class="kv-box"><span class="kv-label">Estimated Annual Savings</span><span class="kv-val" style="color:#86efac;" id="p-save">$${netSavings.toLocaleString()}/yr kept in-account</span></div>
          <div class="kv-box"><span class="kv-label">Source &amp; Portfolio</span><span class="kv-val"><a href="https://github.com/build-once-spa/Build-Once-SPA-Platform" target="_blank" rel="noopener">Build-Once-SPA-Platform ↗</a> · <a href="https://bbcawodu.github.io/" target="_blank" rel="noopener">Bradley Awodu ↗</a></span></div>
        </div>
      </section>
    </main>
  `;
}
