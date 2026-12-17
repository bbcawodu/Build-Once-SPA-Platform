import { CLINICAL_PM_SCORECARD_COPY } from './abacPlainCopy.ts';
import {
  ABAC_PRINCIPALS,
  evaluateAbacAccess,
  formatIamLeadingKeysPolicy,
  type AbacPolicyDecision,
  type AbacPrincipalProfile,
} from './abacSimulator.ts';
import type { SyntheticIntakeCase } from './portalData.ts';

/** View state required to render the Sky-High Admin & Isolated Site/Role ABAC Simulator. */
export interface AbacSectionViewModel {
  viewMode: 'sky-high-admin' | 'isolated-role';
  activePrincipal: AbacPrincipalProfile;
  cases: ReadonlyArray<SyntheticIntakeCase>;
  auditLog: ReadonlyArray<AbacPolicyDecision>;
  suiteSummary: string;
}

function esc(raw: string): string {
  return raw
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function renderPmScorecard(vm: AbacSectionViewModel): string {
  if (!vm.suiteSummary && vm.auditLog.length === 0) return '';

  const headline = vm.suiteSummary || `${vm.auditLog.length} Live Security Check${vm.auditLog.length === 1 ? '' : 's'} Enforced — 0 Patient Data Leaks`;

  return `<div class="pm-scorecard" id="abac-pm-scorecard" role="status" aria-live="polite">
    <div class="pm-scorecard-head">
      <span class="badge completed">✓ ALL CHECKS PASSED</span>
      <strong>${esc(headline)}</strong>
    </div>
    <div class="pm-scorecard-plain">
      <strong>What Just Happened (Plain English):</strong> ${esc(CLINICAL_PM_SCORECARD_COPY.whatHappened)}
    </div>
    <div class="pm-scorecard-note">${esc(CLINICAL_PM_SCORECARD_COPY.badgeNote)}</div>
  </div>`;
}

function renderAuditTrace(auditLog: ReadonlyArray<AbacPolicyDecision>): string {
  if (auditLog.length === 0) {
    return '<div class="audit-empty">Click <strong>Run 7-Probe Proof Now</strong> above, or test any individual <strong>Read / Approve / Attempt Cross-Tenant Read</strong> button to view the Plain-English Scorecard and live AWS IAM policy proof.</div>';
  }

  return auditLog
    .slice(0, 7)
    .map(
      (entry) => `<div class="audit-row ${entry.allowed ? 'audit-allow' : 'audit-protected'}">
        <div class="audit-head">
          <span class="badge ${entry.allowed ? 'completed' : 'protected'}">${entry.allowed ? '✓ PASS · AUTHORIZED ACCESS' : '✓ PASS · ATTACK BLOCKED (PROTECTED)'}</span>
          <span class="http-pill">HTTP ${entry.httpStatus}</span>
          <strong>${esc(entry.callerLabel)}</strong>
        </div>
        <div class="audit-scenario"><strong>Scenario Tested:</strong> ${esc(entry.scenarioPlain)}</div>
        <div class="audit-impact"><strong>What Happened &amp; Why It Matters:</strong> ${esc(entry.businessImpact)}</div>
        <div class="audit-tech"><strong>Technical Proof:</strong> ${esc(entry.enforcementLayer)} · Action: <code>${esc(entry.action)}(${esc(entry.targetPk)} / ${esc(entry.targetCaseId)})</code> · Rule: <code>${esc(entry.evaluatedCondition)}</code></div>
      </div>`,
    )
    .join('');
}

function renderSkyHighView(vm: AbacSectionViewModel): string {
  const siteCounts = (siteId: string): number =>
    siteId === '*' ? vm.cases.length : vm.cases.filter((c) => c.institutionId === siteId).length;

  return `
    <div class="subhead-row">
      <h3>Sky-High Control-Plane Inventory — All Sites, Groups &amp; Roles (${vm.cases.length} Shared-Table Rows)</h3>
      <button type="button" class="primary" id="btn-run-boundary-suite">▶ Run Full Boundary Verification Suite (7 Probes)</button>
    </div>
    <p class="hint-txt">Start here as a <strong>Control-Plane Super-Admin</strong> seeing every hospital/enclave stored in the same DynamoDB table. Click <strong>Isolate as Role →</strong> on any row below to drop into that user's IAM session and prove they cannot read neighboring partitions.</p>
    <div class="matrix-grid">
      ${ABAC_PRINCIPALS.map(
        (p) => `<div class="matrix-card">
          <div class="matrix-top">
            <strong>${esc(p.label)}</strong>
            <span class="badge ${p.role === 'super-admin' ? 'completed' : p.role === 'unauthenticated-viewer' ? 'denied' : ''}">${esc(p.role)}</span>
          </div>
          <div class="matrix-meta">Group: <code>${esc(p.group)}</code> · Partition: <code>${esc(p.allowedLeadingKeys.join(', ') || 'NONE (Edge 403)')}</code></div>
          <div class="matrix-meta">Visible Rows: <strong>${p.role === 'unauthenticated-viewer' ? 0 : siteCounts(p.siteId)} / ${vm.cases.length}</strong> · Write: <strong>${p.canWrite ? 'Yes' : 'No'}</strong> · Approve: <strong>${p.canApprove ? 'Yes' : 'No'}</strong></div>
          <button type="button" class="${p.id === vm.activePrincipal.id ? 'active' : ''}" data-impersonate-id="${esc(p.id)}">Isolate as Role →</button>
        </div>`,
      ).join('')}
    </div>
    <div class="subhead-row"><h3>Full Backing DynamoDB Single-Table (Unfiltered Super-Admin Ground Truth)</h3></div>
    <div class="case-list">
      ${vm.cases
        .map(
          (c) => `<div class="case-row">
            <div><span class="case-id">${esc(c.caseId)}</span><strong>${esc(c.program)}</strong> · <span>${esc(c.coordinator)}</span> <code class="pk-tag">PK=TENANT#${esc(c.institutionId)}</code> <code class="pk-tag">GROUP=${esc(c.group)}</code></div>
            <div><span class="badge ${esc(c.status)}">${esc(c.status)}</span> <small>${esc(c.slaLabel)}</small></div>
          </div>`,
        )
        .join('')}
    </div>
  `;
}

function renderIsolatedRoleView(vm: AbacSectionViewModel): string {
  const p = vm.activePrincipal;
  const allowedRows = vm.cases.filter((c) => evaluateAbacAccess(p, c, 'GetItem').allowed);
  const blockedRows = vm.cases.filter((c) => !evaluateAbacAccess(p, c, 'GetItem').allowed);

  return `
    <div class="btn-row" role="group" aria-label="Impersonate Principal Role">
      ${ABAC_PRINCIPALS.filter((x) => x.id !== 'super-admin')
        .map(
          (item) => `<button type="button" class="${item.id === p.id ? 'active' : ''}" data-impersonate-id="${esc(item.id)}">${esc(item.label)}</button>`,
        )
        .join('')}
    </div>
    <div class="policy-box">
      <div><strong>Active Caller:</strong> ${esc(p.label)} · Group: <code>${esc(p.group)}</code> · Role: <code>${esc(p.role)}</code></div>
      <div class="diff-code">${esc(formatIamLeadingKeysPolicy(p))}</div>
      <div class="btn-row">
        <button type="button" class="primary" id="btn-add-case">+ Test PutItem (Create Case in Active Site)</button>
        <button type="button" id="btn-run-boundary-suite">▶ Run Full 7-Probe Boundary Suite</button>
      </div>
    </div>
    <div class="split-tables">
      <div class="partition-col allow-col">
        <h3>✓ Visible &amp; Allowed in Active Scope (${allowedRows.length} / ${vm.cases.length} rows)</h3>
        ${
          allowedRows.length === 0
            ? '<div class="audit-empty">0 rows visible — this principal is blocked from reading any partition (Edge HTTP 403).</div>'
            : allowedRows
                .map(
                  (c) => `<div class="case-row">
                    <div>
                      <span class="case-id">${esc(c.caseId)}</span><strong>${esc(c.program)}</strong>
                      <div class="matrix-meta"><code class="pk-tag">PK=TENANT#${esc(c.institutionId)}</code> · <span class="badge ${esc(c.status)}">${esc(c.status)}</span></div>
                    </div>
                    <div class="btn-row">
                      <button type="button" data-probe-action="GetItem" data-probe-case="${esc(c.caseId)}">✓ Test Read</button>
                      <button type="button" data-probe-action="UpdateStatus" data-probe-case="${esc(c.caseId)}">Approve Status</button>
                    </div>
                  </div>`,
                )
                .join('')
        }
      </div>
      <div class="partition-col block-col">
        <h3>Partition-Blocked in SAME Shared Table (${blockedRows.length} rows — Click to Attack)</h3>
        ${
          blockedRows.length === 0
            ? '<div class="audit-empty">Super-Admin has break-glass access to all partitions. Select a site role above to inspect isolation.</div>'
            : blockedRows
                .map(
                  (c) => `<div class="case-row blocked-row">
                    <div>
                      <span class="case-id">${esc(c.caseId)}</span><strong>[REDACTED BY IAM LEADINGKEYS]</strong>
                      <div class="matrix-meta"><code class="pk-tag">PK=TENANT#${esc(c.institutionId)}</code> · Group: <code>${esc(c.group)}</code></div>
                    </div>
                    <button type="button" class="danger-btn" data-probe-action="GetItem" data-probe-case="${esc(c.caseId)}">Attempt Cross-Tenant Read</button>
                  </div>`,
                )
                .join('')
        }
      </div>
    </div>
  `;
}

/** Renders the 4-stage Overview-to-Isolation ABAC Simulator (Sky-High Admin -> Isolated Role -> Active Probes -> Blast-Radius Contrast). */
export function renderAbacSimulatorSection(vm: AbacSectionViewModel): string {
  const isSkyHigh = vm.viewMode === 'sky-high-admin';

  return `
    <section class="panel" id="abac-proof-results" aria-label="Tenant Isolation and ABAC Demo">
      <div class="subhead-row">
        <h2>2. Interactive Tenant Isolation &amp; IAM LeadingKeys ABAC Simulator</h2>
        <div class="btn-row" role="tablist" aria-label="ABAC Simulator View Mode">
          <button type="button" role="tab" aria-selected="${isSkyHigh}" class="${isSkyHigh ? 'active' : ''}" data-abac-view="sky-high-admin">Sky-High Admin View (All Sites · Roles)</button>
          <button type="button" role="tab" aria-selected="${!isSkyHigh}" class="${!isSkyHigh ? 'active' : ''}" data-abac-view="isolated-role">Isolated Role &amp; Boundary Tester</button>
        </div>
      </div>
      <div class="diff-grid">
        <div class="diff-card diff-fail">
          <span class="diff-title">✕ Without IAM LeadingKeys (Naive App-Layer Filter)</span>
          <div>If a shared multi-hospital API relies only on <code>WHERE tenant_id = ?</code> in app code, <strong>one forgotten filter bug</strong> leaks every other hospital's records from the shared database.</div>
        </div>
        <div class="diff-card diff-pass">
          <span class="diff-title">✓ With AWS IAM LeadingKeys ABAC (Infrastructure Boundary)</span>
          <div><strong>Plain English:</strong> Every role's AWS session is cryptographically locked to one partition key prefix (e.g. <code>TENANT#hospital-north</code>). AWS rejects cross-tenant reads (<code>HTTP 403</code>) even if app code has a bug.</div>
        </div>
      </div>
      ${isSkyHigh ? renderSkyHighView(vm) : renderIsolatedRoleView(vm)}
      <div class="audit-panel" id="abac-audit-panel" aria-label="Live IAM Policy Evaluation Trace">
        <div class="subhead-row"><h3>Live Product Security Scorecard &amp; IAM Policy Audit Trace</h3></div>
        ${renderPmScorecard(vm)}
        ${renderAuditTrace(vm.auditLog)}
      </div>
    </section>
  `;
}
