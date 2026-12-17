import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { describe, it } from 'node:test';

import {
  DEFAULT_GOVERNANCE_CONFIG,
  defineGovernanceConfig,
  loadGovernanceConfig,
} from '../index.ts';

function makeTempDir(prefix: string): string {
  return fs.mkdtempSync(path.join(os.tmpdir(), prefix));
}

describe('loadGovernanceConfig', () => {
  it('should return defaults when no config file or package.json key exists', async () => {
    const dir = makeTempDir('gov-cfg-default-');

    try {
      const loaded = await loadGovernanceConfig(dir);

      assert.equal(loaded.sourceKind, 'default');
      assert.equal(loaded.sourcePath, null);
      assert.equal(loaded.config.coverage.minLines, DEFAULT_GOVERNANCE_CONFIG.coverage.minLines);
    } finally {
      fs.rmSync(dir, { recursive: true, force: true });
    }
  });

  it('should load build-once-spa.config.ts and compose named presets', async () => {
    const dir = makeTempDir('gov-cfg-ts-');

    try {
      fs.writeFileSync(
        path.join(dir, 'build-once-spa.config.ts'),
        `export default {
          presets: ['rfc-001', 'zero-framework'],
          lint: { allowedCastFiles: ['customShim.ts'] },
          coverage: { minLines: 85 },
        };\n`,
      );

      const loaded = await loadGovernanceConfig(dir);

      assert.equal(loaded.sourceKind, 'ts');
      assert.ok(loaded.config.lint.forbiddenImports.includes('react'));
      assert.ok(loaded.config.lint.forbiddenImports.includes('vue'));
      assert.ok(loaded.config.lint.allowedCastFiles.includes('customShim.ts'));
      assert.equal(loaded.config.coverage.minLines, 85);
    } finally {
      fs.rmSync(dir, { recursive: true, force: true });
    }
  });

  it('should load package.json buildOnceSpa key when no standalone config file exists', async () => {
    const dir = makeTempDir('gov-cfg-pkg-');

    try {
      fs.writeFileSync(
        path.join(dir, 'package.json'),
        JSON.stringify({
          name: 'demo-service',
          buildOnceSpa: {
            presets: ['docs-only'],
            prPolicy: { conventionalTitle: { enabled: true, requireScope: true } },
          },
        }),
      );

      const loaded = await loadGovernanceConfig(dir);

      assert.equal(loaded.sourceKind, 'package-json');
      assert.equal(loaded.config.coverage.minLines, 0);
      assert.equal(loaded.config.prPolicy.conventionalTitle.requireScope, true);
    } finally {
      fs.rmSync(dir, { recursive: true, force: true });
    }
  });

  it('should resolve extends chains from base JSON config and detect cycles', async () => {
    const dir = makeTempDir('gov-cfg-ext-');

    try {
      fs.writeFileSync(
        path.join(dir, 'base.config.json'),
        JSON.stringify({
          lint: { allowedCastFiles: ['baseShim.ts'] },
          rfcScore: { failUnder: 90 },
        }),
      );
      fs.writeFileSync(
        path.join(dir, 'build-once-spa.config.json'),
        JSON.stringify({
          extends: './base.config.json',
          lint: { allowedCastFiles: ['childShim.ts'] },
        }),
      );

      const loaded = await loadGovernanceConfig(dir);

      assert.equal(loaded.sourceKind, 'json');
      assert.equal(loaded.config.rfcScore.failUnder, 90);
      assert.deepEqual(loaded.config.lint.allowedCastFiles, ['baseShim.ts', 'childShim.ts']);
      assert.deepEqual(defineGovernanceConfig({ presets: ['spa-app'] }), { presets: ['spa-app'] });

      fs.writeFileSync(
        path.join(dir, 'cycle.json'),
        JSON.stringify({ extends: './cycle.json' }),
      );
      await assert.rejects(() => loadGovernanceConfig(dir, './cycle.json'), /Circular/);
    } finally {
      fs.rmSync(dir, { recursive: true, force: true });
    }
  });
});
