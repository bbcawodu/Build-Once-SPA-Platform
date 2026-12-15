/**
 * Parameters for verifying ephemeral preview token cookie bootstrap and redirect stripping.
 */
export interface PreviewTokenBootstrapInput {
  origin: string;
  normalizedPath: string;
  targetUrl: string;
  isSubpathMount: boolean;
  previewToken: string;
  requestHeaders: Record<string, string>;
}

/**
 * Parameters for verifying trailing-slash normalization on bare subpath mounts.
 */
export interface BareSubpathRedirectInput {
  origin: string;
  normalizedPath: string;
  requestHeaders: Record<string, string>;
}

/**
 * Parameters for fetching and validating `version.json` build provenance.
 */
export interface VersionManifestProbeInput {
  targetUrl: string;
  expectedSha?: string;
  requestHeaders: Record<string, string>;
}

/**
 * Parameters for asserting SPA deep-link HTML fallback and cache-control headers.
 */
export interface DeepLinkRewriteProbeInput {
  deepUrl: string;
  requestHeaders: Record<string, string>;
}
