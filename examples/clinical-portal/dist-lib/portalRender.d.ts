import type { LiveNetworkProof } from './liveNetworkProof.ts';
import { type InstitutionMountProfile, type SyntheticIntakeCase } from './portalData.ts';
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
/** Pure HTML renderer proving live URL subpath routing, browser SHA-256 verification, and ABAC isolation. */
export declare function renderClinicalPortalHtml(vm: PortalViewModel): string;
