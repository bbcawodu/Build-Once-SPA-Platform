/** Visual mode for the offline synthetic flight-test EO/IR gimbal renderer. */
export type FmvSensorMode = 'eo-daylight' | 'flir-thermal';
/** Renders a realistic 24fps aerospace EO/IR or FLIR thermal frame synchronized to `timeSec`. */
export declare function drawFmvSensorFrame(ctx: CanvasRenderingContext2D, width: number, height: number, timeSec: number, mode: FmvSensorMode): void;
