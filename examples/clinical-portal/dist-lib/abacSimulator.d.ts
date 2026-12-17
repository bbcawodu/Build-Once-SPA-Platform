import type { SyntheticIntakeCase } from './portalData.ts';
/** Simulated IAM/RBAC principal with explicit tenant partition, group, and action permissions. */
export interface AbacPrincipalProfile {
    id: string;
    label: string;
    siteId: string;
    group: string;
    role: 'super-admin' | 'site-admin' | 'coordinator' | 'auditor' | 'unauthenticated-viewer';
    allowedLeadingKeys: ReadonlyArray<string>;
    canWrite: boolean;
    canApprove: boolean;
    summary: string;
}
/** Deterministic verdict emitted by the AWS IAM LeadingKeys + RBAC policy evaluator. */
export interface AbacPolicyDecision {
    allowed: boolean;
    httpStatus: 200 | 403;
    code: 'ALLOW' | 'IAM_LEADING_KEYS_DENY' | 'RBAC_ROLE_DENY' | 'EDGE_PREVIEW_403';
    enforcementLayer: string;
    callerLabel: string;
    targetPk: string;
    targetCaseId: string;
    action: 'GetItem' | 'PutItem' | 'UpdateStatus';
    evaluatedCondition: string;
    plainExplanation: string;
    scenarioPlain: string;
    businessImpact: string;
}
/** Control-plane principals spanning Sky-High Super-Admin down to isolated site/group/role scopes. */
export declare const ABAC_PRINCIPALS: ReadonlyArray<AbacPrincipalProfile>;
/** Formats the exact AWS IAM policy Condition snippet active for a given principal. */
export declare function formatIamLeadingKeysPolicy(principal: AbacPrincipalProfile): string;
/** Evaluates a concrete DynamoDB/Edge operation against the active principal's IAM LeadingKeys & role. */
export declare function evaluateAbacAccess(principal: AbacPrincipalProfile, targetCase: Pick<SyntheticIntakeCase, 'caseId' | 'institutionId'>, action: 'GetItem' | 'PutItem' | 'UpdateStatus'): AbacPolicyDecision;
/** Runs an automated cross-site and cross-role boundary verification matrix across all principals. */
export declare function runFullBoundaryVerificationSuite(cases: ReadonlyArray<SyntheticIntakeCase>): {
    totalProbes: number;
    passedAssertions: number;
    decisions: ReadonlyArray<AbacPolicyDecision>;
};
