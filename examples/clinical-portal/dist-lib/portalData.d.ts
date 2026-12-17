/** Synthetic institutional mount target demonstrating zero-rebuild runtime base-path adaptation. */
export interface InstitutionMountProfile {
    id: string;
    name: string;
    sector: 'Healthcare / HIPAA' | 'Defense / GovCloud';
    mountPrefix: string;
    residency: string;
    authMode: string;
    previewTokenRequired: boolean;
}
/** Synthetic non-PHI care-coordination / intake record for live UI demonstration. */
export interface SyntheticIntakeCase {
    caseId: string;
    institutionId: string;
    group: string;
    program: string;
    coordinator: string;
    status: 'pending' | 'ready' | 'completed';
    slaLabel: string;
}
/** Institutional & air-gapped enclave mount profiles sharing one immutable bundle. */
export declare const INSTITUTION_MOUNTS: ReadonlyArray<InstitutionMountProfile>;
/** 100% synthetic non-PHI placeholder workflow cases (zero real patient information). */
export declare const SYNTHETIC_INTAKE_CASES: ReadonlyArray<SyntheticIntakeCase>;
