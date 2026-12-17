import {
  checkRepoQualityContract,
  renderPrPreviewComment,
  runCoverageGate,
  runRfcLint,
  runRfcScore,
} from '@build-once-spa/governance';
import { buildDeployPlan, executeDeployPlan } from '../deployPlan.ts';
import { stampVersionManifest } from '../manifest.ts';
import { stampStaticHost } from '../staticHostStamp.ts';
import type { CliServices } from '../types/dependencies.ts';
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
