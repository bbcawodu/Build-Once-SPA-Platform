import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import {
  PR_COMMENT_MARKER,
  buildDeployPlan,
  checkRepoQualityContract,
  createVersionManifest,
  renderPrPreviewComment,
  stampVersionManifest,
  validatePrTemplateContent,
  validateVersionManifest,
  verifyBrowserSmoke,
} from '../index.ts';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const REPO_ROOT = path.resolve(__dirname, '../../../..');

test('manifest creation, stamping, and schema validation enforce provenance fields', async () => {
  const tmpDir = await fs.mkdtemp(path.join(os.tmpdir(), 'build-once-manifest-'));
  try {
    const { filePath, manifest } = await stampVersionManifest(tmpDir, {
      commitSha: 'a1b2c3d4e5f67890',
      ref: 'main',
      appName: 'living-room-tv',
      builtAt: '2026-12-14T10:00:00.000Z',
    });

    assert.equal(manifest.releaseId, 'sha-a1b2c3d4');
    assert.equal(manifest.appName, 'living-room-tv');

    const parsed = JSON.parse(await fs.readFile(filePath, 'utf8'));
    assert.deepEqual(validateVersionManifest(parsed), manifest);

    assert.throws(() => createVersionManifest({ commitSha: '123', ref: 'main' }));
    assert.throws(() => validateVersionManifest({ releaseId: 'v1' }));
  } finally {
    await fs.rm(tmpDir, { recursive: true, force: true });
  }
});

test('buildDeployPlan produces split-cache preview plan with --delete and targeted invalidation', () => {
  const plan = buildDeployPlan({
    mode: 'preview',
    distDir: 'dist/',
    bucketName: 'my-spa-bucket',
    distributionId: 'E123456789',
    siteUrl: 'https://portal.example.com/',
    prNumber: 142,
  });

  assert.equal(plan.targetUrl, 'https://portal.example.com/previews/pr-142/');
  assert.equal(
    plan.manifestUrl,
    'https://portal.example.com/previews/pr-142/version.json',
  );
  assert.deepEqual(plan.invalidationPaths, [
    '/previews/pr-142/index.html',
    '/previews/pr-142/version.json',
  ]);
  assert.equal(plan.steps.length, 4);

  // Preview assets sync uses --delete + 30m cache
  assert.ok(plan.steps[0]?.args.includes('--delete'));
  assert.ok(plan.steps[0]?.args.includes('public, max-age=1800'));
  // HTML entrypoint uses 60s revalidated cache
  assert.ok(plan.steps[1]?.args.includes('public, max-age=60, must-revalidate'));
  // CloudFront invalidation targets only preview entrypoints
  assert.deepEqual(plan.steps[3]?.args.slice(0, 4), [
    'cloudfront',
    'create-invalidation',
    '--distribution-id',
    'E123456789',
  ]);
});

test('buildDeployPlan produces immutable release plan + additive root promotion without --delete', () => {
  const plan = buildDeployPlan({
    mode: 'release',
    distDir: 'dist',
    bucketName: 'my-spa-bucket',
    distributionId: 'E123456789',
    siteUrl: 'https://portal.example.com',
    releaseId: 'v2.4.0-a1b2c3d4',
  });

  assert.equal(plan.targetUrl, 'https://portal.example.com/');
  assert.deepEqual(plan.invalidationPaths, ['/index.html', '/version.json']);
  assert.equal(plan.steps.length, 7);

  // Neither release snapshot nor root promotion uses --delete (preserves /previews and /releases)
  for (const step of plan.steps) {
    assert.equal(step.args.includes('--delete'), false);
  }
  assert.ok(plan.steps[0]?.args.includes('public, max-age=31536000, immutable'));
  assert.ok(plan.steps[1]?.args.includes('public, max-age=300, must-revalidate'));
  assert.ok(plan.steps[3]?.args.includes('s3://my-spa-bucket/'));
});

test('quality contract renders sticky PR comment and validates repository PR template', async () => {
  const comment = renderPrPreviewComment({
    previewUrl: 'https://portal.example.com/previews/pr-142/',
    manifestUrl: 'https://portal.example.com/previews/pr-142/version.json',
    commitSha: 'a1b2c3d4e5f6',
    verified: true,
  });

  assert.ok(comment.startsWith(PR_COMMENT_MARKER));
  assert.match(comment, /Smoke Verification:\*\* Passed/);
  assert.match(comment, /`a1b2c3d4`/);

  const badTemplate = validatePrTemplateContent('## Overview\nQuick fix');
  assert.equal(badTemplate.ok, false);
  assert.ok(badTemplate.missingSections.includes('PR Checklist'));
  assert.ok(badTemplate.missingSections.includes('Testing Instructions'));
  assert.ok(badTemplate.missingSections.includes('Operational Readiness Checklist'));

  const repoCheck = await checkRepoQualityContract(REPO_ROOT);
  assert.equal(repoCheck.ok, true);
  assert.deepEqual(repoCheck.missingSections, []);
});

test('verifyBrowserSmoke passes on clean rendered SPA and catches console, page, network, and DOM errors', async () => {
  const pass = await verifyBrowserSmoke({
    url: 'https://portal.example.com/previews/pr-142/items/99',
    previewToken: 'qa-secret',
    expectSelector: '#diagnostics',
    expectText: 'resolvedBasePath',
    runner: async (input) => {
      assert.match(input.targetUrl, /preview_token=qa-secret/);
      return {
        engine: 'custom',
        finalUrl: 'https://portal.example.com/previews/pr-142/items/99',
        title: 'Build-Once SPA',
        bodyText: 'Async chunk loaded cleanly. resolvedBasePath: /previews/pr-142',
        selectorFound: true,
        consoleErrors: [],
        pageErrors: [],
        failedResponses: [],
      };
    },
  });

  assert.equal(pass.ok, true);
  assert.equal(pass.checks.length, 4);

  const fail = await verifyBrowserSmoke({
    url: 'https://portal.example.com/previews/pr-142/items/99',
    expectSelector: '#root-app',
    expectText: 'Ready',
    runner: async () => ({
      engine: 'custom',
      finalUrl: 'https://portal.example.com/previews/pr-142/items/99',
      title: 'Broken SPA',
      bodyText: 'Loading...',
      selectorFound: false,
      consoleErrors: ['Failed to load chunk'],
      pageErrors: ['ReferenceError: globalThis is not defined'],
      failedResponses: [{ url: 'https://portal.example.com/items/chunk.js', status: 404 }],
    }),
  });

  assert.equal(fail.ok, false);
  assert.equal(fail.checks.filter((c) => !c.ok).length, 4);
});
