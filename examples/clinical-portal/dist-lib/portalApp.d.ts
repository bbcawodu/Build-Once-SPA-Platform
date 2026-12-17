import { type InstitutionMountProfile } from './portalData.ts';
/** Runtime telemetry state rendered in the clinical portal audit panel. */
export interface PortalViewModel {
    activeMount: InstitutionMountProfile;
    resolvedBasePath: string;
    assetUrl: string;
    previewUnlocked: boolean;
    statusFilter: string;
    versionSha: string;
}
/** Pure HTML renderer proving one immutable bundle adapts across clinical & GovCloud subpaths. */
export declare function renderClinicalPortalHtml(vm: PortalViewModel): string;
/** Boots the interactive regulated clinical portal and wires zero-rebuild mount switching. */
export declare function mountClinicalPortal(rootEl: HTMLElement | null): void;
