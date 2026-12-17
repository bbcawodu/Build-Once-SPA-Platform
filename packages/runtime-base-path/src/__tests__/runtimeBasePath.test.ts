import test from 'node:test';
import assert from 'node:assert/strict';

import {
  DEFAULT_MOUNT_PATTERNS,
  PACKAGED_APP_PROTOCOLS,
  getRuntimeBasePathSnapshot,
  isExternalUrl,
  isPackagedAppProtocol,
  isPackagedAppRuntime,
  normalizeBasePath,
  resolveAppRedirectUrl,
  resolveBasePath,
  resolveStaticAssetUrl,
  setWebpackPublicPath,
  stripBasePath,
  toPublicPath,
  toRouterBasename,
} from '../index.ts';
import type { GlobalRuntimeLike } from '../index.ts';

test('normalizeBasePath canonicalizes slashes, dot segments, and unsafe inputs', () => {
  assert.equal(normalizeBasePath(undefined), '/');
  assert.equal(normalizeBasePath(''), '/');
  assert.equal(normalizeBasePath('/'), '/');
  assert.equal(normalizeBasePath('previews/pr-142/'), '/previews/pr-142');
  assert.equal(normalizeBasePath('/previews//pr-142///'), '/previews/pr-142');
  assert.equal(normalizeBasePath('/previews/pr-142?foo=1#bar'), '/previews/pr-142');
  assert.equal(normalizeBasePath('/a/b/../c/.'), '/a/c');
  // Reject protocol-relative inputs (WHATWG URL treats 2+ leading slashes as host-relative)
  assert.equal(normalizeBasePath('//evil.example/phish'), '/');
  assert.equal(normalizeBasePath('///evil.example/phish'), '/');
  assert.equal(normalizeBasePath('https://evil.example/path'), '/');
  assert.equal(normalizeBasePath('javascript:alert(1)'), '/');
});

test('resolveBasePath matches default PR preview and release mount patterns', () => {
  assert.equal(resolveBasePath({ pathname: '/' }), '/');
  assert.equal(resolveBasePath({ pathname: '/items/99' }), '/');
  assert.equal(
    resolveBasePath({ pathname: '/previews/pr-142' }),
    '/previews/pr-142',
  );
  assert.equal(
    resolveBasePath({ pathname: '/previews/pr-142/items/99' }),
    '/previews/pr-142',
  );
  assert.equal(
    resolveBasePath({ pathname: '/releases/v2.4.0-a1b2c3d/settings/profile' }),
    '/releases/v2.4.0-a1b2c3d',
  );
  assert.equal(DEFAULT_MOUNT_PATTERNS.length, 2);
});

test('resolveBasePath respects segment boundaries for string and RegExp prefixes', () => {
  const patterns = ['/app', '/partners/oem-a/portal', /^\/tenant-[a-z0-9]+/];

  assert.equal(
    resolveBasePath({ pathname: '/app', mountPatterns: patterns }),
    '/app',
  );
  assert.equal(
    resolveBasePath({ pathname: '/app/dashboard', mountPatterns: patterns }),
    '/app',
  );
  assert.equal(
    resolveBasePath({ pathname: '/apple/dashboard', mountPatterns: patterns }),
    '/',
  );
  assert.equal(
    resolveBasePath({
      pathname: '/partners/oem-a/portal/watch/42',
      mountPatterns: patterns,
    }),
    '/partners/oem-a/portal',
  );
  assert.equal(
    resolveBasePath({ pathname: '/tenant-42/search', mountPatterns: patterns }),
    '/tenant-42',
  );
});

test('resolveBasePath follows strict precedence: override > global > meta > pathname > default', () => {
  const runtimeGlobal = {
    __BUILD_ONCE_BASE_PATH__: '/from-global/',
    location: { pathname: '/previews/pr-99/home' },
    document: {
      querySelector(selector: string) {
        if (selector === 'meta[name="app-base-path"]') {
          return { getAttribute: () => '/from-meta/' };
        }
        return null;
      },
    },
  };

  assert.equal(
    resolveBasePath({ override: '/from-override/', runtimeGlobal }),
    '/from-override',
  );
  assert.equal(resolveBasePath({ runtimeGlobal }), '/from-global');

  const withoutGlobal = {
    location: runtimeGlobal.location,
    document: runtimeGlobal.document,
  };
  assert.equal(resolveBasePath({ runtimeGlobal: withoutGlobal }), '/from-meta');

  const withoutMeta = {
    location: runtimeGlobal.location,
    document: { querySelector: () => null },
  };
  assert.equal(
    resolveBasePath({ runtimeGlobal: withoutMeta }),
    '/previews/pr-99',
  );

  assert.equal(
    resolveBasePath({
      pathname: '/unmatched/route',
      defaultBasePath: '/fallback',
      runtimeGlobal: { location: { pathname: '/unmatched/route' } },
    }),
    '/fallback',
  );
});

test('setWebpackPublicPath sets trailing-slash __webpack_public_path__', () => {
  const mockGlobal: GlobalRuntimeLike = {
    location: { pathname: '/previews/pr-142/items/99' },
  };

  const previewPublicPath = setWebpackPublicPath({ runtimeGlobal: mockGlobal });
  assert.equal(previewPublicPath, '/previews/pr-142/');
  assert.equal(mockGlobal.__webpack_public_path__, '/previews/pr-142/');

  const rootGlobal: GlobalRuntimeLike = { location: { pathname: '/items/99' } };
  const rootPublicPath = setWebpackPublicPath({ runtimeGlobal: rootGlobal });
  assert.equal(rootPublicPath, '/');
  assert.equal(rootGlobal.__webpack_public_path__, '/');
});

test('resolveStaticAssetUrl prefixes local assets idempotently and ignores external URLs', () => {
  assert.equal(isExternalUrl('https://cdn.example.com/a.js'), true);
  assert.equal(isExternalUrl('//cdn.example.com/a.js'), true);
  assert.equal(isExternalUrl('data:image/png;base64,abc'), true);
  assert.equal(isExternalUrl('/images/logo.svg'), false);

  assert.equal(
    resolveStaticAssetUrl('/images/logo.svg', { basePath: '/previews/pr-142' }),
    '/previews/pr-142/images/logo.svg',
  );
  assert.equal(
    resolveStaticAssetUrl('./scripts/analytics.js?v=2', {
      basePath: '/previews/pr-142',
    }),
    '/previews/pr-142/scripts/analytics.js?v=2',
  );
  // Idempotent when already prefixed
  assert.equal(
    resolveStaticAssetUrl('/previews/pr-142/images/logo.svg', {
      basePath: '/previews/pr-142',
    }),
    '/previews/pr-142/images/logo.svg',
  );
  // Root mount
  assert.equal(
    resolveStaticAssetUrl('images/logo.svg', { basePath: '/' }),
    '/images/logo.svg',
  );
  // External URLs pass through unchanged
  assert.equal(
    resolveStaticAssetUrl('https://cdn.example.com/logo.svg', {
      basePath: '/previews/pr-142',
    }),
    'https://cdn.example.com/logo.svg',
  );
});

test('resolveAppRedirectUrl preserves query/hash and optional origin', () => {
  assert.equal(
    resolveAppRedirectUrl('/session-expired?reason=timeout#top', {
      basePath: '/previews/pr-142',
    }),
    '/previews/pr-142/session-expired?reason=timeout#top',
  );
  assert.equal(
    resolveAppRedirectUrl('/login?next=/dashboard', {
      basePath: '/releases/v2.4.0',
      origin: 'https://portal.example.com/',
    }),
    'https://portal.example.com/releases/v2.4.0/login?next=/dashboard',
  );
  assert.equal(
    resolveAppRedirectUrl('https://auth.example.com/oauth', {
      basePath: '/previews/pr-142',
    }),
    'https://auth.example.com/oauth',
  );
});

test('stripBasePath, toPublicPath, toRouterBasename, and snapshot helpers work together', () => {
  assert.equal(stripBasePath('/previews/pr-142/items/99', '/previews/pr-142'), '/items/99');
  assert.equal(stripBasePath('/previews/pr-142', '/previews/pr-142'), '/');
  assert.equal(stripBasePath('/items/99', '/'), '/items/99');

  assert.equal(toPublicPath('/'), '/');
  assert.equal(toPublicPath('/app'), '/app/');
  assert.equal(toRouterBasename('/'), '');
  assert.equal(toRouterBasename('/app'), '/app');

  assert.deepEqual(
    getRuntimeBasePathSnapshot({ pathname: '/previews/pr-142/profile' }),
    {
      basePath: '/previews/pr-142',
      publicPath: '/previews/pr-142/',
      routerBasename: '/previews/pr-142',
      isPackagedApp: false,
    },
  );
});

test('packaged Smart TV app protocols (file:, app:, widget:) fall back to relative ./ asset loading', () => {
  assert.ok(PACKAGED_APP_PROTOCOLS.includes('file:'));
  assert.equal(isPackagedAppProtocol('file:'), true);
  assert.equal(isPackagedAppProtocol('app:'), true);
  assert.equal(isPackagedAppProtocol('widget:'), true);
  assert.equal(isPackagedAppProtocol('https:'), false);

  // Simulated Samsung Tizen .wgt / LG WebOS .ipk minimal legacy global (no document)
  const tizenGlobal: GlobalRuntimeLike = {
    location: {
      protocol: 'file:',
      pathname: '/opt/usr/home/owner/apps_rw/com.example.tv/index.html',
    },
  };

  assert.equal(isPackagedAppRuntime({ runtimeGlobal: tizenGlobal }), true);
  assert.equal(resolveBasePath({ runtimeGlobal: tizenGlobal }), '/');
  assert.equal(setWebpackPublicPath({ runtimeGlobal: tizenGlobal }), './');
  assert.equal(tizenGlobal.__webpack_public_path__, './');

  assert.equal(
    resolveStaticAssetUrl('/images/logo.svg?v=3', {
      runtimeGlobal: tizenGlobal,
    }),
    './images/logo.svg?v=3',
  );
  assert.equal(
    resolveStaticAssetUrl('https://cdn.example.com/poster.jpg', {
      runtimeGlobal: tizenGlobal,
    }),
    'https://cdn.example.com/poster.jpg',
  );
  assert.equal(
    resolveAppRedirectUrl('/session-expired?reason=drm', {
      runtimeGlobal: tizenGlobal,
    }),
    '#/session-expired?reason=drm',
  );
  assert.equal(
    resolveAppRedirectUrl('/login', {
      runtimeGlobal: tizenGlobal,
      origin: 'https://auth.example.com',
    }),
    'https://auth.example.com/login',
  );

  assert.deepEqual(getRuntimeBasePathSnapshot({ runtimeGlobal: tizenGlobal }), {
    basePath: '/',
    publicPath: './',
    routerBasename: '',
    isPackagedApp: true,
  });
});
