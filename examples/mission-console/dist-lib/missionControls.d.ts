import type { EnclaveBoundaryVerdict } from './enclaveAudit.ts';
import { type EnclaveTargetProfile, type FmvSourceTab } from './missionData.ts';
/** Mutable runtime state shared between the mission console shell and its interactive controllers. */
export interface MissionConsoleState {
    enclave: EnclaveTargetProfile;
    enclaveViewMode: 'sky-high-matrix' | 'single-enclave';
    boundaryVerdicts: Array<EnclaveBoundaryVerdict>;
    previewUnlocked: boolean;
    versionSha: string;
    activeSourceId: FmvSourceTab['id'];
    activeClipLabel: string;
    activeObjectUrl: string | null;
    simTimeSec: number;
    playbackRate: number;
    isPlaying: boolean;
    calcEnclaves: number;
    calcReleasesPerMonth: number;
    markers: Array<{
        timeSec: number;
        note: string;
    }>;
}
/** Updates synchronized telemetry DOM fields and timeline scrubber for the current timestamp. */
export declare function updateTelemetryDom(rootEl: HTMLElement, timeSec: number): void;
/** Wires the interactive enclave ROI sliders to recompute avoided rebuilds and engineering savings. */
export declare function bindRoiCalculator(rootEl: HTMLElement, state: MissionConsoleState): void;
/** Wires play/pause, frame-stepping, speed rate, markers, JSON debrief export, and local dropzone. */
export declare function bindFmvTransport(rootEl: HTMLElement, state: MissionConsoleState, video: HTMLVideoElement | null, seekTo: (nextSec: number) => void, render: () => void): void;
