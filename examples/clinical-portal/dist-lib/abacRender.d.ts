import { type AbacPolicyDecision, type AbacPrincipalProfile } from './abacSimulator.ts';
import type { SyntheticIntakeCase } from './portalData.ts';
/** View state required to render the Sky-High Admin & Isolated Site/Role ABAC Simulator. */
export interface AbacSectionViewModel {
    viewMode: 'sky-high-admin' | 'isolated-role';
    activePrincipal: AbacPrincipalProfile;
    cases: ReadonlyArray<SyntheticIntakeCase>;
    auditLog: ReadonlyArray<AbacPolicyDecision>;
    suiteSummary: string;
}
/** Renders the 4-stage Overview-to-Isolation ABAC Simulator (Sky-High Admin -> Isolated Role -> Active Probes -> Blast-Radius Contrast). */
export declare function renderAbacSimulatorSection(vm: AbacSectionViewModel): string;
