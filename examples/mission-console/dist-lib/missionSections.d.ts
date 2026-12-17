import { type EnclaveBoundaryVerdict } from './enclaveAudit.ts';
import type { MissionConsoleModel } from './missionRender.ts';
/** Escapes HTML special characters for safe template interpolation. */
export declare function escapeMissionHtml(raw: string): string;
/** Renders the Sky-High 4-Enclave overview grid showing identical SHA-256 parity. */
export declare function renderSkyHighEnclaveMatrix(vm: MissionConsoleModel): string;
/** Renders the plain-English PM scorecard and active enclave security boundary probe verdicts. */
export declare function renderBoundaryVerdicts(verdicts: ReadonlyArray<EnclaveBoundaryVerdict>, liveSha256?: string): string;
/** Renders the zero-iframe offline Flight-Test FMV & synchronized telemetry section. */
export declare function renderFmvConsoleSection(vm: MissionConsoleModel): string;
/** Renders the interactive enclave ROI calculator and defense before-vs-after breakdown. */
export declare function renderRoiSection(vm: MissionConsoleModel): string;
