import { spawnSync } from 'node:child_process';

export type DeployMode = 'preview' | 'release';

export interface DeployPlanOptions {
  mode: DeployMode;
  distDir: string;
  bucketName: string;
  distributionId?: string;
  siteUrl?: string;
  prNumber?: number;
  releaseId?: string;
  previewPrefix?: string;
  releasePrefix?: string;
}

export interface AwsCommandStep {
  description: string;
  command: 'aws';
  args: string[];
}

export interface DeployPlan {
  mode: DeployMode;
  targetUrl?: string;
  manifestUrl?: string;
  invalidationPaths: string[];
  steps: AwsCommandStep[];
}

function cleanSegment(raw: string, fallback: string): string {
  const cleaned = raw.trim().replace(/^\/+|\/+$/g, '');
  return cleaned || fallback;
}

function normalizeDistDir(distDir: string): string {
  return distDir.replace(/\/+$/, '');
}

/**
 * Computes a deterministic, shell-injection-safe AWS S3 + CloudFront deployment
 * plan with split Cache-Control headers (immutable hashed assets vs. short-TTL
 * HTML/version.json entrypoints).
 */
export function buildDeployPlan(options: DeployPlanOptions): DeployPlan {
  const distDir = normalizeDistDir(options.distDir);
  const bucket = options.bucketName.trim();
  if (!bucket) {
    throw new Error('bucketName is required.');
  }

  const previewPrefix = cleanSegment(options.previewPrefix ?? 'previews', 'previews');
  const releasePrefix = cleanSegment(options.releasePrefix ?? 'releases', 'releases');
  const cleanSiteUrl = options.siteUrl
    ? options.siteUrl.trim().replace(/\/+$/, '')
    : undefined;

  const steps: AwsCommandStep[] = [];
  let invalidationPaths: string[] = [];
  let targetUrl: string | undefined;
  let manifestUrl: string | undefined;

  if (options.mode === 'preview') {
    if (!options.prNumber || !Number.isInteger(options.prNumber) || options.prNumber <= 0) {
      throw new Error('Preview mode requires a positive integer prNumber.');
    }

    const prefix = `${previewPrefix}/pr-${options.prNumber}`;
    const s3Target = `s3://${bucket}/${prefix}`;

    steps.push(
      {
        description: `Sync preview static assets to ${s3Target}/ (30m cache)`,
        command: 'aws',
        args: [
          's3',
          'sync',
          `${distDir}/`,
          `${s3Target}/`,
          '--delete',
          '--exclude',
          'index.html',
          '--exclude',
          'version.json',
          '--cache-control',
          'public, max-age=1800',
        ],
      },
      {
        description: `Upload preview index.html to ${s3Target}/index.html (60s cache)`,
        command: 'aws',
        args: [
          's3',
          'cp',
          `${distDir}/index.html`,
          `${s3Target}/index.html`,
          '--cache-control',
          'public, max-age=60, must-revalidate',
          '--content-type',
          'text/html; charset=utf-8',
        ],
      },
      {
        description: `Upload preview version.json to ${s3Target}/version.json (60s cache)`,
        command: 'aws',
        args: [
          's3',
          'cp',
          `${distDir}/version.json`,
          `${s3Target}/version.json`,
          '--cache-control',
          'public, max-age=60, must-revalidate',
          '--content-type',
          'application/json; charset=utf-8',
        ],
      },
    );

    invalidationPaths = [`/${prefix}/index.html`, `/${prefix}/version.json`];
    if (cleanSiteUrl) {
      targetUrl = `${cleanSiteUrl}/${prefix}/`;
      manifestUrl = `${targetUrl}version.json`;
    }
  } else {
    const releaseId = options.releaseId?.trim();
    if (!releaseId) {
      throw new Error('Release mode requires a non-empty releaseId.');
    }

    const releaseTarget = `s3://${bucket}/${releasePrefix}/${releaseId}`;
    const rootTarget = `s3://${bucket}`;

    // 1. Immutable pinned release snapshot under /releases/<releaseId>/
    steps.push(
      {
        description: `Publish immutable release assets to ${releaseTarget}/ (1-year immutable)`,
        command: 'aws',
        args: [
          's3',
          'sync',
          `${distDir}/`,
          `${releaseTarget}/`,
          '--exclude',
          'index.html',
          '--exclude',
          'version.json',
          '--cache-control',
          'public, max-age=31536000, immutable',
        ],
      },
      {
        description: `Publish pinned release index.html to ${releaseTarget}/index.html (300s cache)`,
        command: 'aws',
        args: [
          's3',
          'cp',
          `${distDir}/index.html`,
          `${releaseTarget}/index.html`,
          '--cache-control',
          'public, max-age=300, must-revalidate',
          '--content-type',
          'text/html; charset=utf-8',
        ],
      },
      {
        description: `Publish pinned release version.json to ${releaseTarget}/version.json (300s cache)`,
        command: 'aws',
        args: [
          's3',
          'cp',
          `${distDir}/version.json`,
          `${releaseTarget}/version.json`,
          '--cache-control',
          'public, max-age=300, must-revalidate',
          '--content-type',
          'application/json; charset=utf-8',
        ],
      },
    );

    // 2. Promote exact same bytes to root `/` without deleting /previews or /releases
    steps.push(
      {
        description: `Promote immutable release assets to ${rootTarget}/ (additive sync)`,
        command: 'aws',
        args: [
          's3',
          'sync',
          `${distDir}/`,
          `${rootTarget}/`,
          '--exclude',
          'index.html',
          '--exclude',
          'version.json',
          '--cache-control',
          'public, max-age=31536000, immutable',
        ],
      },
      {
        description: `Promote index.html to ${rootTarget}/index.html (300s cache)`,
        command: 'aws',
        args: [
          's3',
          'cp',
          `${distDir}/index.html`,
          `${rootTarget}/index.html`,
          '--cache-control',
          'public, max-age=300, must-revalidate',
          '--content-type',
          'text/html; charset=utf-8',
        ],
      },
      {
        description: `Promote version.json to ${rootTarget}/version.json (300s cache)`,
        command: 'aws',
        args: [
          's3',
          'cp',
          `${distDir}/version.json`,
          `${rootTarget}/version.json`,
          '--cache-control',
          'public, max-age=300, must-revalidate',
          '--content-type',
          'application/json; charset=utf-8',
        ],
      },
    );

    invalidationPaths = ['/index.html', '/version.json'];
    if (cleanSiteUrl) {
      targetUrl = `${cleanSiteUrl}/`;
      manifestUrl = `${cleanSiteUrl}/version.json`;
    }
  }

  if (options.distributionId && options.distributionId.trim()) {
    steps.push({
      description: `Invalidate CloudFront entrypoints (${invalidationPaths.join(', ')})`,
      command: 'aws',
      args: [
        'cloudfront',
        'create-invalidation',
        '--distribution-id',
        options.distributionId.trim(),
        '--paths',
        ...invalidationPaths,
      ],
    });
  }

  return {
    mode: options.mode,
    targetUrl,
    manifestUrl,
    invalidationPaths,
    steps,
  };
}

export function executeDeployPlan(
  plan: DeployPlan,
  options: { dryRun?: boolean } = {},
): void {
  for (const step of plan.steps) {
    if (options.dryRun) {
      continue;
    }

    const result = spawnSync(step.command, step.args, { stdio: 'inherit' });
    if (result.error) {
      throw new Error(`Failed to execute ${step.command}: ${result.error.message}`);
    }
    if (result.status !== 0) {
      throw new Error(
        `Step failed (${step.description}) with exit code ${result.status ?? 'unknown'}.`,
      );
    }
  }
}
