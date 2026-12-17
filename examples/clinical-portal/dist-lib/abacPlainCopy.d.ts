import type { AbacPolicyDecision, AbacPrincipalProfile } from './abacSimulator.ts';
import type { SyntheticIntakeCase } from './portalData.ts';
/** Plain-English executive summary displayed on the Clinical Portal audit scorecard. */
export declare const CLINICAL_PM_SCORECARD_COPY: Readonly<{
    headline: string;
    whatHappened: string;
    badgeNote: string;
}>;
/** Formats a non-technical plain-English description of the access scenario being tested. */
export declare function describeAbacScenario(principal: AbacPrincipalProfile, targetCase: Pick<SyntheticIntakeCase, 'caseId' | 'institutionId'>, action: AbacPolicyDecision['action']): string;
/** Formats a plain-English explanation of what AWS enforced and why it matters to the business. */
export declare function describeAbacBusinessImpact(code: AbacPolicyDecision['code'], principal: AbacPrincipalProfile, targetCase: Pick<SyntheticIntakeCase, 'caseId' | 'institutionId'>, action: AbacPolicyDecision['action']): string;
