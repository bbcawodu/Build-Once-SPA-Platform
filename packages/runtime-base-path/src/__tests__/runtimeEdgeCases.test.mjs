import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import {
  getSafeRuntimeGlobal,
  normalizeBasePath,
  resolveBasePath,
  resolveStaticAssetUrl,
  setWebpackPublicPath,
  stripBasePath,
} from '../index.ts';
import { matchBasePathPattern } from '../utils/matchBasePathPattern.ts';

describe('runtime-base-path legacy global and edge-case behavior', () => {
  describe('getSafeRuntimeGlobal', () => {
    it('should return explicitGlobal verbatim when supplied', () => {
      const explicit = { location: { pathname: '/custom' } };
      assert.equal(getSafeRuntimeGlobal(explicit), explicit);
    });

    it('should return globalThis by default in modern JS runtimes', () => {
      assert.equal(getSafeRuntimeGlobal(), globalThis);
    });

    it('should fall back to window in legacy Smart TV runtimes lacking globalThis', () => {
      const origGlobal = globalThis;
      const hadWindow = Object.prototype.hasOwnProperty.call(origGlobal, 'window');
      const origWindow = origGlobal.window;
      const fakeWindow = { location: { pathname: '/previews/pr-7' } };

      try {
        origGlobal.window = fakeWindow;
        origGlobal.globalThis = undefined;
        assert.equal(getSafeRuntimeGlobal(), fakeWindow);
      } finally {
        origGlobal.globalThis = origGlobal;
        if (hadWindow) {
          origGlobal.window = origWindow;
        } else {
          delete origGlobal.window;
        }
      }
    });

    it('should fall back to self in legacy worker runtimes lacking globalThis and window', () => {
      const origGlobal = globalThis;
      const hadWindow = Object.prototype.hasOwnProperty.call(origGlobal, 'window');
      const origWindow = origGlobal.window;
      const hadSelf = Object.prototype.hasOwnProperty.call(origGlobal, 'self');
      const origSelf = origGlobal.self;
      const fakeSelf = { location: { pathname: '/worker' } };

      try {
        delete origGlobal.window;
        origGlobal.self = fakeSelf;
        origGlobal.globalThis = undefined;
        assert.equal(getSafeRuntimeGlobal(), fakeSelf);
      } finally {
        origGlobal.globalThis = origGlobal;
        if (hadWindow) {
          origGlobal.window = origWindow;
        } else {
          delete origGlobal.window;
        }
        if (hadSelf) {
          origGlobal.self = origSelf;
        } else {
          delete origGlobal.self;
        }
      }
    });

    it('should fall back to an empty object when globalThis, window, and self are all undefined', () => {
      const origGlobal = globalThis;
      const hadWindow = Object.prototype.hasOwnProperty.call(origGlobal, 'window');
      const origWindow = origGlobal.window;
      const hadSelf = Object.prototype.hasOwnProperty.call(origGlobal, 'self');
      const origSelf = origGlobal.self;

      try {
        delete origGlobal.window;
        delete origGlobal.self;
        origGlobal.globalThis = undefined;
        assert.deepEqual(getSafeRuntimeGlobal(), {});
      } finally {
        origGlobal.globalThis = origGlobal;
        if (hadWindow) {
          origGlobal.window = origWindow;
        } else {
          delete origGlobal.window;
        }
        if (hadSelf) {
          origGlobal.self = origSelf;
        } else {
          delete origGlobal.self;
        }
      }
    });
  });

  describe('setWebpackPublicPath', () => {
    it('should honor an explicit custom basePath option without inspecting location.pathname', () => {
      const mockGlobal = { location: { pathname: '/ignored/path' } };

      const publicPath = setWebpackPublicPath({
        basePath: '/partner-a/portal',
        runtimeGlobal: mockGlobal,
      });

      assert.equal(publicPath, '/partner-a/portal/');
      assert.equal(mockGlobal.__webpack_public_path__, '/partner-a/portal/');
    });

    it('should use relative ./ publicPath for packaged app protocol even when basePath is provided', () => {
      const mockGlobal = {};

      const publicPath = setWebpackPublicPath({
        basePath: '/previews/pr-12',
        protocol: 'file:',
        runtimeGlobal: mockGlobal,
      });

      assert.equal(publicPath, './');
      assert.equal(mockGlobal.__webpack_public_path__, './');
    });

    it('should write to the active global and safely ignore undeclared __webpack_public_path__ when runtimeGlobal is omitted', () => {
      const orig = globalThis.__webpack_public_path__;
      const hadProp = Object.prototype.hasOwnProperty.call(globalThis, '__webpack_public_path__');

      try {
        const publicPath = setWebpackPublicPath({ basePath: '/releases/v3.0.0' });
        assert.equal(publicPath, '/releases/v3.0.0/');
        assert.equal(globalThis.__webpack_public_path__, '/releases/v3.0.0/');
      } finally {
        if (hadProp) {
          globalThis.__webpack_public_path__ = orig;
        } else {
          delete globalThis.__webpack_public_path__;
        }
      }
    });
  });

  describe('base-path and asset URL edge cases', () => {
    it('should resolve empty and root asset paths cleanly across hosted and packaged runtimes', () => {
      assert.equal(resolveStaticAssetUrl('', { protocol: 'file:' }), './');
      assert.equal(resolveStaticAssetUrl('   ', { basePath: '/previews/pr-5' }), '/previews/pr-5');
      assert.equal(
        resolveStaticAssetUrl('', { pathname: '/previews/pr-8/home' }),
        '/previews/pr-8',
      );
      assert.equal(
        resolveStaticAssetUrl('/?v=2', { basePath: '/previews/pr-5' }),
        '/previews/pr-5?v=2',
      );
    });

    it('should normalize query-only and parent-cancelling paths to root slash', () => {
      assert.equal(normalizeBasePath('?foo=1'), '/');
      assert.equal(normalizeBasePath('/a/..'), '/');
    });

    it('should preserve pathname when stripBasePath receives a non-matching basePath', () => {
      assert.equal(stripBasePath('/other/route', '/previews/pr-9'), '/other/route');
    });

    it('should enforce root string patterns and RegExp segment boundaries in matchBasePathPattern', () => {
      assert.equal(matchBasePathPattern('/anything', '/'), '/');
      assert.equal(matchBasePathPattern('/apple/pie', /^\/app/), null);
      assert.equal(matchBasePathPattern('/app/pie', /\/app/g), '/app');
      assert.equal(
        resolveBasePath({ pathname: '/items', mountPatterns: [undefined, '/items'] }),
        '/items',
      );
    });
  });
});
