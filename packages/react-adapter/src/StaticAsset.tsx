import React from 'react';
import { useRuntimeBasePath } from './RuntimeBasePathProvider.tsx';

export type StaticImgProps = React.ImgHTMLAttributes<HTMLImageElement>;

/**
 * Drop-in `<img>` wrapper that automatically resolves local `public/` asset paths
 * against the active runtime base path while leaving external URLs untouched.
 */
export function StaticImg({
  src,
  ...rest
}: StaticImgProps): React.ReactElement {
  const { assetUrl } = useRuntimeBasePath();
  const resolvedSrc = typeof src === 'string' ? assetUrl(src) : src;

  return <img src={resolvedSrc} {...rest} />;
}
