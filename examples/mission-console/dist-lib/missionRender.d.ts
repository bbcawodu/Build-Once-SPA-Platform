import { type EnclaveBoundaryVerdict } from './enclaveAudit.ts';
import type { MissionNetworkProof } from './liveNetworkProof.ts';
import { type EnclaveTargetProfile, type FmvSourceTab } from './missionData.ts';
/** Snapshot of active enclave, Sky-High/Single view, SHA provenance, FMV tab, live fetch proof, and ROI state. */
export interface MissionConsoleModel {
    enclave: EnclaveTargetProfile;
    enclaveViewMode: 'sky-high-matrix' | 'single-enclave';
    boundaryVerdicts: ReadonlyArray<EnclaveBoundaryVerdict>;
    resolvedBasePath: string;
    browserPathname: string;
    assetUrl: string;
    versionSha: string;
    networkProof: MissionNetworkProof;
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
