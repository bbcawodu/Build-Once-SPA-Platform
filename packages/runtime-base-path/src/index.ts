export {
  DEFAULT_MOUNT_PATTERNS,
  getRuntimeBasePathSnapshot,
  normalizeBasePath,
  resolveBasePath,
  stripBasePath,
  toPublicPath,
  toRouterBasename,
} from './resolveBasePath.ts';

export { setWebpackPublicPath } from './webpackPublicPath.ts';

export {
  isExternalUrl,
  resolveAppRedirectUrl,
  resolveStaticAssetUrl,
} from './assetUrl.ts';

export type {
  AppRedirectOptions,
  BasePathPattern,
  DocumentLike,
  GlobalRuntimeLike,
  MetaElementLike,
  ResolveBasePathOptions,
  RuntimeBasePathSnapshot,
  StaticAssetOptions,
  WebpackPublicPathOptions,
} from './types.ts';
