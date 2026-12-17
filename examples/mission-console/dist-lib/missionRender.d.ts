import { type EnclaveTargetProfile } from './missionData.ts';
/** Snapshot of active enclave, SHA provenance, and telemetry state for the mission console. */
export interface MissionConsoleModel {
    enclave: EnclaveTargetProfile;
    resolvedBasePath: string;
    assetUrl: string;
    versionSha: string;
    previewUnlocked: boolean;
    activeClipLabel: string;
    markers: ReadonlyArray<{
        timeSec: number;
        note: string;
    }>;
}
/** Synthesizes deterministic flight-test telemetry values synchronized to video playback time. */
export declare function computeTelemetryAtTime(timeSec: number): {
    altitudeFt: number;
    airspeedKts: number;
    pitchDeg: string;
    rollDeg: string;
    frameNum: number;
};
/** Pure HTML renderer for the Air-Gapped GovCloud Build-Once & Flight-Test FMV Console. */
export declare function renderMissionConsoleHtml(vm: MissionConsoleModel): string;
