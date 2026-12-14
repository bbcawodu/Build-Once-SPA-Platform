import { buildDeployPlan, executeDeployPlan } from '../deployPlan.ts';
import { stampVersionManifest } from '../manifest.ts';
import {
  checkRepoQualityContract,
  renderPrPreviewComment,
} from '../qualityContract.ts';
import type { CliServices } from '../types/dependencies.ts';
import { verifyLiveDeployment } from '../verifyDeployment.ts';

export async function createServices(
  overrides: Partial<CliServices> = {},
): Promise<CliServices> {
  return {
    stampVersionManifest,
    buildDeployPlan,
    executeDeployPlan,
    verifyLiveDeployment,
    renderPrPreviewComment,
    checkRepoQualityContract,
    ...overrides,
  };
}
