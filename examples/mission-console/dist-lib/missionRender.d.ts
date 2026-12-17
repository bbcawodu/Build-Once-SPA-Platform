import { type EnclaveTargetProfile, type FmvSourceTab } from './missionData.ts';
/** Snapshot of active enclave, SHA provenance, FMV tab, and ROI calculator state. */
export interface MissionConsoleModel {
    enclave: EnclaveTargetProfile;
    resolvedBasePath: string;
    assetUrl: string;
    versionSha: string;
    previewUnlocked: boolean;
    activeSourceId: FmvSourceTab['id'];
    activeClipLabel: string;
    isPlaying: boolean;
    markers: ReadonlyArray<{
        timeSec: number;
        note: string;
    }>;
    calcEnclaves: number;
    calcReleasesPerMonth: number;
}
/** Pure HTML renderer for the Air-Gapped GovCloud Build-Once & Flight-Test FMV Console. */
export declare function renderMissionConsoleHtml(vm: MissionConsoleModel): string;
