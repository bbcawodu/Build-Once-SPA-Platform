import { type EnclaveTargetProfile } from './missionData.ts';
/** Deterministic security/boundary probe verdict for a target defense enclave. */
export interface EnclaveBoundaryVerdict {
    allowed: boolean;
    enclaveId: string;
    enclaveLabel: string;
    probeName: string;
    httpStatus: '200 OK' | '403 Forbidden' | 'BLOCKED (0 Egress)';
    enforcementLayer: string;
    evaluatedRule: string;
}
/** Evaluates a concrete boundary probe against a defense enclave profile. */
export declare function evaluateEnclaveBoundaryProbe(enclave: EnclaveTargetProfile, probe: 'same-sha-load' | 'unauthenticated-access' | 'external-cdn-egress', previewUnlocked: boolean): EnclaveBoundaryVerdict;
/** Runs an automated 4-enclave promotion and boundary audit proving zero rebuilds and enforced gates. */
export declare function runAllEnclaveBoundaryAudit(previewUnlocked: boolean): {
    totalChecks: number;
    enforcedChecks: number;
    verdicts: ReadonlyArray<EnclaveBoundaryVerdict>;
};
