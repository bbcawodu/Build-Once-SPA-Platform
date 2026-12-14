import test from 'node:test';
import assert from 'node:assert/strict';

import { parseStackConfig } from '../lib/parseStackConfig.ts';

test('parseStackConfig applies clean defaults for zero-flag cdk synth', () => {
  assert.deepEqual(parseStackConfig({}), {
    appName: 'build-once-spa',
    environment: 'dev',
    previewRetentionDays: 14,
  });
});

test('parseStackConfig wires custom domain, preview gating, and clamped canary rollout', () => {
  const config = parseStackConfig({
    appName: 'genomics-portal',
    env: 'prd',
    previewRetentionDays: '7',
    domainName: 'portal.example.org',
    hostedZoneId: 'Z1234567890',
    zoneName: 'example.org',
    previewToken: 'qa-token-1, qa-token-2',
    allowedPreviewIps: '198.51.100.10, 198.51.100.11',
    canaryReleasePath: '/releases/v3.0.0-rc1',
    canaryRolloutPct: '150',
  });

  assert.deepEqual(config, {
    appName: 'genomics-portal',
    environment: 'prd',
    previewRetentionDays: 7,
    domain: {
      domainName: 'portal.example.org',
      hostedZoneId: 'Z1234567890',
      zoneName: 'example.org',
    },
    previewAccessControl: {
      allowedTokens: ['qa-token-1', 'qa-token-2'],
      allowedIps: ['198.51.100.10', '198.51.100.11'],
    },
    canary: {
      canaryReleasePath: '/releases/v3.0.0-rc1',
      rolloutPercentage: 100,
    },
  });
});

test('parseStackConfig rejects incomplete custom domain parameters', () => {
  assert.throws(
    () => parseStackConfig({ domainName: 'portal.example.org' }),
    /requires domainName, hostedZoneId, and zoneName/,
  );
});
