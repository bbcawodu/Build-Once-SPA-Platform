import { parseLayoutQueryParams, resolveDisplayLayout } from './displayMatrix.ts';
import type {
  ContainerDimensions,
  DisplayDeviceContext,
  DisplayLayoutMode,
  ResolvedDisplayLayout,
} from './displayMatrixTypes.ts';

/** Minimal structural DOM element contract required by bindContainerDisplayMatrix (satisfied by HTMLElement). */
export interface DisplayMatrixTargetElement {
  readonly clientWidth: number;
  readonly clientHeight: number;
  getBoundingClientRect(): { readonly width: number; readonly height: number };
  setAttribute(name: string, value: string): void;
  readonly style: { setProperty(property: string, value: string | null): void };
}

/** Structural ResizeObserver contract supporting dependency injection in unit tests. */
export interface DisplayMatrixResizeObserverLike {
  observe(target: DisplayMatrixTargetElement): void;
  disconnect(): void;
}

/** ResizeObserver entry slice read when container dimensions change. */
export interface DisplayMatrixResizeEntryLike {
  readonly contentRect: { readonly width: number; readonly height: number };
}

/** Configuration options for live container-aware Display Matrix binding. */
export interface DisplayMatrixBindOptions {
  readonly strictBinding?: boolean;
  readonly overrideMode?: DisplayLayoutMode | null;
  readonly overrideScale?: number | null;
  readonly querySearch?: string;
  readonly onChange?: (layout: ResolvedDisplayLayout) => void;
  readonly createObserver?: (
    callback: (entries: ReadonlyArray<DisplayMatrixResizeEntryLike>) => void,
  ) => DisplayMatrixResizeObserverLike;
}

/** Live controller returned by bindContainerDisplayMatrix for toggling strictBinding, DeviceContext, and overrides. */
export interface DisplayMatrixController {
  getLayout(): ResolvedDisplayLayout;
  getDeviceContext(): DisplayDeviceContext;
  setStrictBinding(enabled: boolean): ResolvedDisplayLayout;
  setOverrideMode(mode: DisplayLayoutMode | null): ResolvedDisplayLayout;
  setOverrideScale(scale01: number | null): ResolvedDisplayLayout;
  setDeviceContext(next: DisplayDeviceContext | null): ResolvedDisplayLayout;
  setSimulatedViewport(dims: ContainerDimensions | null): ResolvedDisplayLayout;
  sync(): ResolvedDisplayLayout;
  disconnect(): void;
}

function measureContainer(containerEl: DisplayMatrixTargetElement): ContainerDimensions {
  const rect = typeof containerEl.getBoundingClientRect === 'function' ? containerEl.getBoundingClientRect() : null;
  const winWidth = typeof window !== 'undefined' ? window.innerWidth : 1280;
  const winHeight = typeof window !== 'undefined' ? window.innerHeight : 800;

  const width = rect && rect.width > 0 ? rect.width : containerEl.clientWidth > 0 ? containerEl.clientWidth : winWidth;
  const height = winHeight > 0 ? winHeight : rect && rect.height > 0 ? rect.height : containerEl.clientHeight;

  return { width, height };
}

function stampElementAttributes(el: DisplayMatrixTargetElement, layout: ResolvedDisplayLayout): void {
  el.setAttribute('data-layout-mode', layout.mode);
  el.setAttribute('data-nav-chrome', layout.navChrome);
  el.setAttribute('data-density', layout.density);
  el.setAttribute('data-hero-density', layout.heroDensity);
  el.setAttribute('data-layout-strict', String(layout.strictBinding));
  el.setAttribute('data-layout-override', String(layout.isOverridden));

  el.setAttribute('data-layout-scale', layout.scale01.toFixed(3));
  el.style.setProperty('--layout-grid-cols', String(layout.gridColumns));
  el.style.setProperty('--layout-min-hit-px', `${layout.minHitTargetPx}px`);
  el.style.setProperty('--layout-effective-width', `${layout.effectiveWidthPx}px`);
}

function resolveInitialStrictFlag(
  options: DisplayMatrixBindOptions,
  query: ReturnType<typeof parseLayoutQueryParams>,
): boolean {
  if (options.strictBinding !== undefined) return options.strictBinding;
  if (query.requestedAuto) return true;
  if (query.strictFlag !== null) return query.strictFlag;
  return query.mode === null && query.scale01 === null;
}

/** Observes container dimensions with ResizeObserver (and window resize fallback) and stamps live Display Matrix attributes. */
export function bindContainerDisplayMatrix(
  containerEl: DisplayMatrixTargetElement,
  deviceContext: DisplayDeviceContext,
  options: DisplayMatrixBindOptions = {},
): DisplayMatrixController {
  const querySearch = options.querySearch ?? (typeof location !== 'undefined' ? location.search : '');
  const query = parseLayoutQueryParams(querySearch);

  let activeDeviceContext: DisplayDeviceContext = deviceContext;
  let simulatedViewport: ContainerDimensions | null = null;
  let overrideMode: DisplayLayoutMode | null = options.overrideMode ?? null;
  let overrideScale: number | null = options.overrideScale ?? null;
  let strictBinding = resolveInitialStrictFlag(options, query);

  let currentLayout: ResolvedDisplayLayout = resolveDisplayLayout(activeDeviceContext, measureContainer(containerEl), {
    strictBinding,
    overrideMode,
    overrideScale,
    querySearch,
  });

  const apply = (dims?: ContainerDimensions): ResolvedDisplayLayout => {
    const effectiveDims = !strictBinding && simulatedViewport ? simulatedViewport : (dims ?? measureContainer(containerEl));
    const effectiveDevice = strictBinding ? deviceContext : activeDeviceContext;
    const resolved = resolveDisplayLayout(effectiveDevice, effectiveDims, {
      strictBinding,
      overrideMode,
      overrideScale,
      querySearch,
    });

    const isSimOverride = !strictBinding && (simulatedViewport !== null || effectiveDevice !== deviceContext);
    const finalLayout: ResolvedDisplayLayout = isSimOverride && !resolved.isOverridden
      ? { ...resolved, isOverridden: true, overrideSource: 'api' }
      : resolved;

    currentLayout = finalLayout;
    stampElementAttributes(containerEl, finalLayout);

    if (typeof document !== 'undefined' && document.documentElement && document.documentElement !== containerEl) {
      stampElementAttributes(document.documentElement, finalLayout);
    }

    options.onChange?.(finalLayout);
    return finalLayout;
  };

  let disconnectObserver: (() => void) | null = null;
  const handleEntries = (entries: ReadonlyArray<DisplayMatrixResizeEntryLike>): void => {
    const entry = entries[0];
    const boxWidth = entry?.contentRect.width ?? 0;
    const winHeight = typeof window !== 'undefined' ? window.innerHeight : (entry?.contentRect.height ?? 0);
    apply(boxWidth > 0 ? { width: boxWidth, height: winHeight } : undefined);
  };

  if (options.createObserver) {
    const customObserver = options.createObserver(handleEntries);
    customObserver.observe(containerEl);
    disconnectObserver = () => customObserver.disconnect();
  } else if (typeof ResizeObserver === 'function' && typeof Element !== 'undefined' && containerEl instanceof Element) {
    const nativeObserver = new ResizeObserver(handleEntries);
    nativeObserver.observe(containerEl);
    disconnectObserver = () => nativeObserver.disconnect();
  }

  const onWindowResize = (): void => {
    apply();
  };
  if (typeof window !== 'undefined' && typeof window.addEventListener === 'function') {
    window.addEventListener('resize', onWindowResize, { passive: true });
  }

  apply();

  return {
    getLayout: () => currentLayout,
    getDeviceContext: () => (strictBinding ? deviceContext : activeDeviceContext),
    setStrictBinding: (enabled: boolean) => {
      strictBinding = enabled;
      if (enabled) {
        activeDeviceContext = deviceContext;
        simulatedViewport = null;
      }
      return apply();
    },
    setOverrideMode: (mode: DisplayLayoutMode | null) => {
      overrideMode = mode;
      return apply();
    },
    setOverrideScale: (scale01: number | null) => {
      overrideScale = scale01;
      if (scale01 !== null) simulatedViewport = null;
      return apply();
    },
    setDeviceContext: (next: DisplayDeviceContext | null) => {
      activeDeviceContext = next ?? deviceContext;
      return apply();
    },
    setSimulatedViewport: (dims: ContainerDimensions | null) => {
      simulatedViewport = dims;
      if (dims !== null) {
        overrideMode = null;
        overrideScale = null;
      }
      return apply();
    },
    sync: () => apply(),
    disconnect: () => {
      disconnectObserver?.();
      disconnectObserver = null;
      if (typeof window !== 'undefined' && typeof window.removeEventListener === 'function') {
        window.removeEventListener('resize', onWindowResize);
      }
    },
  };
}
