/** Token and IP allowlist policy gating viewer access to ephemeral preview subpaths. */
export interface PreviewAccessControlConfig {
  readonly allowedTokens?: readonly string[];
  readonly allowedIps?: readonly string[];
  readonly headerName?: string;
  readonly cookieName?: string;
  readonly queryParamName?: string;
}

/** Percentage-based progressive delivery routing rule targeting a candidate release subpath. */
export interface CanaryRoutingConfig {
  readonly canaryReleasePath: string;
  readonly rolloutPercentage: number;
  readonly cookieName?: string;
  readonly queryParamName?: string;
}

/** Edge router inputs controlling subpath roots, preview auth gating, and canary traffic splitting. */
export interface ViewerRequestFunctionOptions {
  readonly subpathRoots?: readonly string[];
  readonly previewPrefix?: string;
  readonly previewAccessControl?: PreviewAccessControlConfig;
  readonly canary?: CanaryRoutingConfig;
}
