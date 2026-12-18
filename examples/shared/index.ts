export {
  bindContainerDisplayMatrix,
  type DisplayMatrixBindOptions,
  type DisplayMatrixController,
  type DisplayMatrixResizeEntryLike,
  type DisplayMatrixResizeObserverLike,
  type DisplayMatrixTargetElement,
} from './bindDisplayMatrix.ts';
export { DISPLAY_MATRIX_STYLES } from './displayMatrixStyles.ts';
export {
  containerWidthToScale,
  detectDisplayDeviceContext,
  isDisplayLayoutMode,
  parseLayoutQueryParams,
  resolveDisplayLayout,
  scaleToContainerWidth,
} from './displayMatrix.ts';
export {
  DISPLAY_LAYOUT_MATRIX,
  DISPLAY_SCALE_MAX_WIDTH,
  DISPLAY_SCALE_MIN_WIDTH,
  type ClientClass,
  type ContainerDimensions,
  type DisplayDeviceContext,
  type DisplayLayoutMode,
  type DisplayLayoutSpec,
  type HeroDensity,
  type InputMode,
  type LayoutDensity,
  type LayoutOverrideSource,
  type NavChromeKind,
  type ParsedLayoutQuery,
  type ResolveDisplayLayoutOptions,
  type ResolvedDisplayLayout,
} from './displayMatrixTypes.ts';
