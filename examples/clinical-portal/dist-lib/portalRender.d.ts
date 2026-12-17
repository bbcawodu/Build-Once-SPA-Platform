import type { AbacPolicyDecision, AbacPrincipalProfile } from './abacSimulator.ts';
import type { LiveNetworkProof } from './liveNetworkProof.ts';
import { type InstitutionMountProfile, type SyntheticIntakeCase } from './portalData.ts';
/** Runtime telemetry, live fetch proof, Sky-High/Isolated ABAC state, and cost calculator state. */
export interface PortalViewModel {
    activeMount: InstitutionMountProfile;
    resolvedBasePath: string;
    browserPathname: string;
    assetUrl: string;
    previewUnlocked: boolean;
    abacViewMode: 'sky-high-admin' | 'isolated-role';
    activePrincipal: AbacPrincipalProfile;
    versionSha: string;
    cases: ReadonlyArray<SyntheticIntakeCase>;
    auditLog: ReadonlyArray<AbacPolicyDecision>;
    suiteSummary: string;
    networkProof: LiveNetworkProof;
    calcTenants: number;
    calcSeats: number;
}
/** Pure HTML renderer proving live URL subpath routing, browser SHA-256 verification, and 4-stage ABAC isolation. */
export declare function renderClinicalPortalHtml(vm: PortalViewModel): string;
