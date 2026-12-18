import type { DisplayDeviceContext, DisplayLayoutMode } from './displayMatrixTypes.ts';

/** Device preset descriptor used by the 4-Control Layout Dogfooding Drawer. */
export interface DevicePresetSpec {
  readonly id: string;
  readonly label: string;
  readonly width: number;
  readonly height: number;
  readonly deviceContext: DisplayDeviceContext;
  readonly expectedMode: DisplayLayoutMode;
}

/** Result of executing a live 0 -> 1 breakpoint containment sweep against the mounted DOM. */
export interface ContainmentSweepResult {
  readonly samplesTested: number;
  readonly violationCount: number;
  readonly passed: boolean;
  readonly summary: string;
  readonly samples: ReadonlyArray<{ readonly scale01: number; readonly widthPx: number; readonly mode: DisplayLayoutMode; readonly violations: number }>;
}

/** Interactive state for the progressively disclosed 4-Control Layout Dogfooding Drawer. */
export interface DogfoodDrawerState {
  isOpen: boolean;
  activePresetId: string | null;
  simWidth: number;
  simHeight: number;
  sweepResult: ContainmentSweepResult | null;
}

/** Audience persona identifier for the 6-role segmented Role-Perspective Deep Dive switcher. */
export type RolePerspectiveId =
  | 'designer'
  | 'staff'
  | 'em-pm'
  | 'cto'
  | 'founder-ceo'
  | 'academic-researcher';

/** Single quantitative metric tile shown inside a Role-Perspective tab panel. */
export interface RolePerspectiveMetric {
  readonly label: string;
  readonly value: string;
  readonly delta: string;
}

/** Concise 4-bullet perspective + Cost-Benefit metric set rendered one role at a time. */
export interface RolePerspectiveTab {
  readonly id: RolePerspectiveId;
  readonly label: string;
  readonly focusTag: string;
  readonly headline: string;
  readonly bullets: ReadonlyArray<string>;
  readonly metrics: ReadonlyArray<RolePerspectiveMetric>;
}

/** Canonical DeviceContext presets spanning mobile, tablet, desktop, wide, and 10-foot Smart TV. */
export const DOGFOOD_DEVICE_PRESETS: ReadonlyArray<DevicePresetSpec> = Object.freeze([
  Object.freeze({
    id: 'mobile-390',
    label: 'Mobile 390×844',
    width: 390,
    height: 844,
    deviceContext: Object.freeze({ clientClass: 'mobile', inputMode: 'touch' }),
    expectedMode: 'mobile-compact',
  }),
  Object.freeze({
    id: 'tablet-768',
    label: 'Tablet 768×1024',
    width: 768,
    height: 1024,
    deviceContext: Object.freeze({ clientClass: 'tablet', inputMode: 'touch' }),
    expectedMode: 'tablet-split',
  }),
  Object.freeze({
    id: 'desktop-1280',
    label: 'Desktop 1280×720',
    width: 1280,
    height: 720,
    deviceContext: Object.freeze({ clientClass: 'desktop', inputMode: 'pointer' }),
    expectedMode: 'desktop-standard',
  }),
  Object.freeze({
    id: 'desktop-wide',
    label: 'Wide 1600×900',
    width: 1600,
    height: 900,
    deviceContext: Object.freeze({ clientClass: 'desktop', inputMode: 'pointer' }),
    expectedMode: 'desktop-wide',
  }),
  Object.freeze({
    id: 'tv-1080p',
    label: 'TV 1080p',
    width: 1920,
    height: 1080,
    deviceContext: Object.freeze({ clientClass: 'tv', inputMode: 'dpad' }),
    expectedMode: 'tv-10ft',
  }),
]);

/** Creates a calm closed-by-default initial state for the 4-Control Layout Dogfooding Drawer. */
export function createInitialDogfoodState(): DogfoodDrawerState {
  return {
    isOpen: false,
    activePresetId: null,
    simWidth: 1280,
    simHeight: 720,
    sweepResult: null,
  };
}
