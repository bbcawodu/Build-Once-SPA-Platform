import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import {
  CLOUD_SPA_ADAPTER_MAP,
  resolveSpaHostPolicy,
} from '../dist/index.js';
import type { CloudProviderId } from '../dist/index.js';

describe('Cloud-Agnostic SPA Host Contract (RFC-002 §2.5)', () => {
  it('should resolve free-tier-aware dev defaults and normalize mount prefixes', () => {
    const policy = resolveSpaHostPolicy({
      appName: 'openclient',
      environment: 'dev',
      provider: 'gcp',
      previewPrefix: '/previews/',
      releasePrefix: '/releases/',
    });

    assert.equal(policy.provider, 'gcp');
    assert.equal(policy.isProduction, false);
    assert.equal(policy.previewPrefix, 'previews');
    assert.equal(policy.releasePrefix, 'releases');
    assert.equal(policy.previewRetentionDays, 7);
    assert.equal(policy.noncurrentVersionExpirationDays, 14);
    assert.equal(policy.abortMultipartUploadDays, 1);
    assert.equal(policy.retainOnDestroy, false);
    assert.equal(policy.enforcePreviewNoIndex, true);
  });

  it('should resolve production retention defaults and cover all portable cloud providers', () => {
    const prod = resolveSpaHostPolicy({ appName: 'openclient', environment: 'prod' });
    assert.equal(prod.provider, 'aws');
    assert.equal(prod.isProduction, true);
    assert.equal(prod.previewRetentionDays, 14);
    assert.equal(prod.noncurrentVersionExpirationDays, 30);
    assert.equal(prod.retainOnDestroy, true);

    const providers: readonly CloudProviderId[] = [
      'aws',
      'gcp',
      'cloudflare',
      'heroku',
      'github-pages',
      'self-hosted',
    ];
    for (const provider of providers) {
      assert.ok(CLOUD_SPA_ADAPTER_MAP[provider].objectStore);
      assert.ok(CLOUD_SPA_ADAPTER_MAP[provider].edgeRouter);
      assert.ok(CLOUD_SPA_ADAPTER_MAP[provider].previewGate);
    }
  });
});
