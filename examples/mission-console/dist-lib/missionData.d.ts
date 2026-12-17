/** Target defense/aerospace network enclave simulated with zero artifact rebuilds. */
export interface EnclaveTargetProfile {
    id: string;
    stepNum: number;
    label: string;
    protocol: 'https:' | 'file:';
    pathname: string;
    classificationTier: string;
    edgeArchitecture: string;
    standardSpaFailure: string;
    buildOnceProof: string;
    previewGate: boolean;
}
/** Quantified aerospace/defense before-vs-after cost & schedule pain-point row. */
export interface DefenseCostRow {
    painPoint: string;
    beforeCost: string;
    afterSolution: string;
    annualSavings: string;
}
/** Flight-test / FMV source tabs supporting offline synthetic EO/IR, FLIR thermal, and local files. */
export interface FmvSourceTab {
    id: 'eo-daylight' | 'flir-thermal' | 'local-file';
    label: string;
    sensorNote: string;
}
/** Synthesizes deterministic flight-test telemetry values synchronized to playback time. */
export declare function computeTelemetryAtTime(timeSec: number): {
    altitudeFt: number;
    airspeedKts: number;
    pitchDeg: string;
    rollDeg: string;
    frameNum: number;
};
export declare const ENCLAVE_PROFILES: ReadonlyArray<EnclaveTargetProfile>;
export declare const FMV_SOURCE_TABS: ReadonlyArray<FmvSourceTab>;
export declare const DEFENSE_COST_ROWS: ReadonlyArray<DefenseCostRow>;
