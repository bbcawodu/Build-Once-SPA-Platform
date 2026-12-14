import type { buildDeployPlan, executeDeployPlan } from '../deployPlan.ts';
import type { stampVersionManifest } from '../manifest.ts';
import type {
  checkRepoQualityContract,
  renderPrPreviewComment,
} from '../qualityContract.ts';
import type { verifyLiveDeployment } from '../verifyDeployment.ts';

export type CliFlags = Record<string, string | boolean>;

export interface CliServices {
  stampVersionManifest: typeof stampVersionManifest;
  buildDeployPlan: typeof buildDeployPlan;
  executeDeployPlan: typeof executeDeployPlan;
  verifyLiveDeployment: typeof verifyLiveDeployment;
  renderPrPreviewComment: typeof renderPrPreviewComment;
  checkRepoQualityContract: typeof checkRepoQualityContract;
}

export type CliDependencies = CliServices;

export interface CliCommandEvent {
  command: string;
  flags: CliFlags;
  cwd: string;
  dependencies?: CliDependencies;
}

export interface CliCommandEventWithDeps extends CliCommandEvent {
  dependencies: CliDependencies;
}

export interface CliResponseBody<T = unknown> {
  code: number;
  type: string;
  message: string;
  data?: T;
}

export interface CliResponseEnvelope<T = unknown> {
  statusCode: number;
  ok: boolean;
  rawText?: string;
  body: CliResponseBody<T>;
}

export type CliMiddlewareNext = (
  event: CliCommandEvent,
) => Promise<CliResponseEnvelope>;

export type CliMiddleware = (
  event: CliCommandEvent,
  next: CliMiddlewareNext,
) => Promise<CliResponseEnvelope>;
