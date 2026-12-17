/** Target defense/aerospace network enclave simulated with zero artifact rebuilds. */
export interface EnclaveTargetProfile {
    id: string;
    label: string;
    protocol: 'https:' | 'file:';
    pathname: string;
    classificationTier: string;
    edgeArchitecture: string;
    previewGate: boolean;
}
/** Quantified aerospace/defense before-vs-after cost & schedule pain-point row. */
export interface DefenseCostRow {
    painPoint: string;
    beforeCost: string;
    afterSolution: string;
    annualSavings: string;
}
/** Public-domain CORS-open aerospace / engineering test-clip presets for immediate FMV verification. */
export interface FmvDemoPreset {
    id: string;
    label: string;
    streamUrl: string;
    sensorNote: string;
}
export declare const ENCLAVE_PROFILES: ReadonlyArray<EnclaveTargetProfile>;
export declare const FMV_DEMO_PRESETS: ReadonlyArray<FmvDemoPreset>;
export declare const DEFENSE_COST_ROWS: ReadonlyArray<DefenseCostRow>;
