import type { MissionConsoleState } from './missionControls.ts';
/** Builds a hash-prefixed enclave route anchored to the active host base path. */
export declare function buildEnclaveBrowserPath(realBasePath: string, enclaveId: string): string;
/** Wires enclave view toggles, promotion stages, security boundary probes, and FMV source tabs. */
export declare function bindMissionEnclaveActions(rootEl: HTMLElement, state: MissionConsoleState, realBasePath: string, render: () => void): void;
/** Wires the interactive enclave ROI sliders to recompute avoided rebuilds and engineering savings. */
export declare function bindRoiCalculator(rootEl: HTMLElement, state: MissionConsoleState): void;
