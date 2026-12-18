import { type AbacPolicyDecision, type AbacPrincipalProfile } from './abacSimulator.ts';
import { type InstitutionMountProfile, type SyntheticIntakeCase } from './portalData.ts';
/** Mutable interactive state managed by `mountClinicalPortal` and bound DOM controllers. */
export interface PortalControllerState {
    activeMount: InstitutionMountProfile;
    previewUnlocked: boolean;
    abacViewMode: 'sky-high-admin' | 'isolated-role';
    activePrincipal: AbacPrincipalProfile;
    suiteSummary: string;
    cases: SyntheticIntakeCase[];
    auditLog: AbacPolicyDecision[];
}
/** Builds a browser subpath URL anchored to the active host base path. */
export declare function buildLiveBrowserPath(realBasePath: string, mountPrefix: string): string;
/** Binds mount switcher, ABAC role/probe actions, preview unlock, and boundary suite triggers. */
export declare function bindPortalActionControls(rootEl: HTMLElement, state: PortalControllerState, realBasePath: string, render: () => void, refreshProbe: () => Promise<void>): void;
