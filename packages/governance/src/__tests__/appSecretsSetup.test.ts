import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { describe, it } from 'node:test';
import {
  dispatchGovernanceCli,
  findLatestPemFile,
  setupGitHubAppSecrets,
  type SecretTarget,
} from '../index.ts';

const { privateKey } = crypto.generateKeyPairSync('rsa', {
  modulusLength: 2048,
  publicKeyEncoding: { type: 'spki', format: 'pem' },
  privateKeyEncoding: { type: 'pkcs8', format: 'pem' },
});

describe('setupGitHubAppSecrets & setup-app-secrets CLI', () => {
  it('should auto-discover latest .pem, validate RS256 signing, and upload secrets across orgs and repos', () => {
    const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'gov-pem-'));
    try {
      const pemFile = path.join(tmpDir, 'governance-bot.2026-12-17.private-key.pem');
      fs.writeFileSync(pemFile, privateKey, 'utf8');
      assert.equal(findLatestPemFile(tmpDir), pemFile);

      const uploaded: Array<{ target: SecretTarget; value: string }> = [];
      const res = setupGitHubAppSecrets({
        appId: '998877',
        pemSearchDir: tmpDir,
        orgs: ['org-a', 'org-b'],
        repos: ['user/repo-1'],
        setSecret: (target, value) => uploaded.push({ target, value }),
      });

      assert.equal(res.ok, true);
      assert.equal(res.pemPath, pemFile);
      assert.equal(uploaded.length, 6);
      assert.deepEqual(uploaded[0]?.target, {
        scope: 'org',
        target: 'org-a',
        secretName: 'GOV_APP_ID',
        visibility: 'all',
      });
      assert.equal(uploaded[0]?.value, '998877');
      assert.equal(uploaded[5]?.target.scope, 'repo');
      assert.equal(uploaded[5]?.target.target, 'user/repo-1');
      assert.equal(uploaded[5]?.value, privateKey);
    } finally {
      fs.rmSync(tmpDir, { recursive: true, force: true });
    }
  });

  it('should fail fast on invalid PEM or missing targets and support dry-run via CLI dispatch', async () => {
    const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'gov-pem-bad-'));
    try {
      const badPem = path.join(tmpDir, 'bad.pem');
      const goodPem = path.join(tmpDir, 'good.pem');
      fs.writeFileSync(badPem, 'not-a-valid-key', 'utf8');
      fs.writeFileSync(goodPem, privateKey, 'utf8');

      assert.throws(() => setupGitHubAppSecrets({ appId: '1', pemPath: badPem, orgs: ['a'] }), /PEM/);
      assert.throws(() => setupGitHubAppSecrets({ appId: '1', pemPath: goodPem }), /at least one target/);

      const missing = await dispatchGovernanceCli(['setup-app-secrets']);
      assert.equal(missing.ok, false);
      assert.equal(missing.statusCode, 400);

      const dryRun = await dispatchGovernanceCli([
        'setup-app-secrets',
        '--app-id',
        '12345',
        '--pem',
        goodPem,
        '--orgs',
        'org-a',
        '--repos',
        'u/r',
        '--dry-run',
      ]);
      assert.equal(dryRun.ok, true);
      assert.equal(dryRun.statusCode, 200);
    } finally {
      fs.rmSync(tmpDir, { recursive: true, force: true });
    }
  });
});
