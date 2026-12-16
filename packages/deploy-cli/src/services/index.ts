import { buildDeployPlan, executeDeployPlan } from '../deployPlan.ts';
import { stampVersionManifest } from '../manifest.ts';
import { stampStaticHost } from '../staticHostStamp.ts';
import {
  checkRepoQualityContract,
  renderPrPreviewComment,
} from '../qualityContract.ts';
import type { CliServices } from '../types/dependencies.ts';
import { runCoverageGate, runRfcLint, runRfcScore } from '../governance/index.ts';
import { verifyLiveDeployment } from '../verifyDeployment.ts';

export async function createServices(
  overrides: Partial<CliServices> = {},
): Promise<CliServices> {
  return {
    stampVersionManifest,
    stampStaticHost,
    buildDeployPlan,
    executeDeployPlan,
    verifyLiveDeployment,
    renderPrPreviewComment,
    checkRepoQualityContract,
    runRfcLint,
    runCoverageGate,
    runRfcScore,
    ...overrides,
  };
}
