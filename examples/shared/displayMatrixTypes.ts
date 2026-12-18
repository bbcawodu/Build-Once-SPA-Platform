/** Declarative hardware/form-factor class from platform detection (no user-agent leaks). */
export type ClientClass = 'tv' | 'console' | 'desktop' | 'tablet' | 'mobile';

/** Primary user input modality driving hit-target minimums and chrome layout. */
export type InputMode = 'dpad' | 'pointer' | 'touch';

/** Canonical deterministic display layout modes across 10-foot TV and responsive web. */
export type DisplayLayoutMode =
  | 'tv-10ft'
  | 'tv-compact'
  | 'mobile-compact'
  | 'tablet-split'
  | 'desktop-standard'
  | 'desktop-wide';

/** Navigation chrome archetype dictated by the resolved display mode. */
export type NavChromeKind = 'collapsed-rail' | 'bottom-bar' | 'top-bar-drawer' | 'top-bar';

/** Spacing and card density preset for the active layout mode. */
export type LayoutDensity = 'compact' | 'comfortable' | 'spacious';

/** Hero vertical density clamped to compact on short viewports (< 520px height). */
export type HeroDensity = 'compact' | 'standard';

/** Active override origin when the strictBinding feature flag is unlocked. */
export type LayoutOverrideSource = 'api' | 'scale' | 'query' | 'none';

/** Declarative device capability snapshot fed into the Display Matrix. */
export interface DisplayDeviceContext {
  readonly clientClass: ClientClass;
  readonly inputMode: InputMode;
}

/** Live container dimensions observed via ResizeObserver (with window fallback). */
export interface ContainerDimensions {
  readonly width: number;
  readonly height: number;
}

/** Deterministic layout tokens resolved for a given DisplayLayoutMode. */
export interface DisplayLayoutSpec {
  readonly mode: DisplayLayoutMode;
  readonly navChrome: NavChromeKind;
  readonly gridColumns: number;
  readonly density: LayoutDensity;
  readonly heroDensity: HeroDensity;
  readonly minHitTargetPx: number;
}

/** Full layout decision including feature-flag lock state and continuous 0..1 scale metadata. */
export interface ResolvedDisplayLayout extends DisplayLayoutSpec {
  readonly strictBinding: boolean;
  readonly isOverridden: boolean;
  readonly overrideSource: LayoutOverrideSource;
  readonly effectiveWidthPx: number;
  readonly scale01: number;
}

/** Optional controls for the toggleable strictBinding flag, explicit overrides, and URL query parsing. */
export interface ResolveDisplayLayoutOptions {
  readonly strictBinding?: boolean;
  readonly overrideMode?: DisplayLayoutMode | null;
  readonly overrideScale?: number | null;
  readonly querySearch?: string;
}

/** Parsed layout override parameters extracted from URL query strings (`?layout=`, `?layoutScale=`, `?strictLayout=`). */
export interface ParsedLayoutQuery {
  readonly mode: DisplayLayoutMode | null;
  readonly scale01: number | null;
  readonly strictFlag: boolean | null;
  readonly requestedAuto: boolean;
}

/** Minimum container width (px) corresponding to continuous dogfooding scale 0.0. */
export const DISPLAY_SCALE_MIN_WIDTH = 320;

/** Maximum container width (px) corresponding to continuous dogfooding scale 1.0. */
export const DISPLAY_SCALE_MAX_WIDTH = 1920;

/** Pure deterministic lookup table mapping each DisplayLayoutMode to its structural layout contract. */
export const DISPLAY_LAYOUT_MATRIX: Readonly<Record<DisplayLayoutMode, DisplayLayoutSpec>> = Object.freeze({
  'tv-10ft': Object.freeze({
    mode: 'tv-10ft',
    navChrome: 'collapsed-rail',
    gridColumns: 4,
    density: 'spacious',
    heroDensity: 'standard',
    minHitTargetPx: 48,
  }),
  'tv-compact': Object.freeze({
    mode: 'tv-compact',
    navChrome: 'collapsed-rail',
    gridColumns: 3,
    density: 'comfortable',
    heroDensity: 'standard',
    minHitTargetPx: 48,
  }),
  'mobile-compact': Object.freeze({
    mode: 'mobile-compact',
    navChrome: 'bottom-bar',
    gridColumns: 1,
    density: 'compact',
    heroDensity: 'standard',
    minHitTargetPx: 44,
  }),
  'tablet-split': Object.freeze({
    mode: 'tablet-split',
    navChrome: 'top-bar-drawer',
    gridColumns: 2,
    density: 'comfortable',
    heroDensity: 'standard',
    minHitTargetPx: 40,
  }),
  'desktop-standard': Object.freeze({
    mode: 'desktop-standard',
    navChrome: 'top-bar',
    gridColumns: 3,
    density: 'comfortable',
    heroDensity: 'standard',
    minHitTargetPx: 40,
  }),
  'desktop-wide': Object.freeze({
    mode: 'desktop-wide',
    navChrome: 'top-bar',
    gridColumns: 4,
    density: 'spacious',
    heroDensity: 'standard',
    minHitTargetPx: 40,
  }),
});
