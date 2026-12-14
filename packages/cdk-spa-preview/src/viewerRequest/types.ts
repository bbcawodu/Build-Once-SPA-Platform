export interface PreviewAccessControlConfig {
  readonly allowedTokens?: readonly string[];
  readonly allowedIps?: readonly string[];
  readonly headerName?: string;
  readonly cookieName?: string;
  readonly queryParamName?: string;
}

export interface CanaryRoutingConfig {
  readonly canaryReleasePath: string;
  readonly rolloutPercentage: number;
  readonly cookieName?: string;
  readonly queryParamName?: string;
}

export interface ViewerRequestFunctionOptions {
  readonly subpathRoots?: readonly string[];
  readonly previewPrefix?: string;
  readonly previewAccessControl?: PreviewAccessControlConfig;
  readonly canary?: CanaryRoutingConfig;
}
