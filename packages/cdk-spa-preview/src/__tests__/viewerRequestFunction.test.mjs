import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';

import { createViewerRequestFunctionCode } from '../viewerRequestSource.ts';

function compileHandler(subpathRoots) {
  const source = createViewerRequestFunctionCode(subpathRoots);
  const context = vm.createContext({});
  vm.runInContext(`${source}\nthis.__handler = handler;`, context);
  return context.__handler;
}

test('CloudFront viewer-request redirects bare subpath mount to trailing slash', () => {
  const handler = compileHandler();

  const response = handler({
    request: {
      uri: '/previews/pr-142',
      querystring: { tab: { value: 'metrics' } },
    },
  });

  assert.equal(response.statusCode, 302);
  assert.equal(response.headers.location.value, '/previews/pr-142/?tab=metrics');
});

test('CloudFront viewer-request rewrites subpath deep links to subpath index.html', () => {
  const handler = compileHandler();

  const previewRoot = handler({ request: { uri: '/previews/pr-142/' } });
  assert.equal(previewRoot.uri, '/previews/pr-142/index.html');

  const previewDeep = handler({
    request: { uri: '/previews/pr-142/items/99/details' },
  });
  assert.equal(previewDeep.uri, '/previews/pr-142/index.html');

  const releaseDeep = handler({
    request: { uri: '/releases/v2.4.0-a1b2c3d/settings/profile' },
  });
  assert.equal(releaseDeep.uri, '/releases/v2.4.0-a1b2c3d/index.html');
});

test('CloudFront viewer-request passes static assets through unchanged', () => {
  const handler = compileHandler();

  const previewChunk = handler({
    request: { uri: '/previews/pr-142/assets/main.1a2b3c4d.js' },
  });
  assert.equal(previewChunk.uri, '/previews/pr-142/assets/main.1a2b3c4d.js');

  const previewManifest = handler({
    request: { uri: '/previews/pr-142/version.json' },
  });
  assert.equal(previewManifest.uri, '/previews/pr-142/version.json');

  const rootAsset = handler({
    request: { uri: '/assets/vendor.99887766.chunk.js' },
  });
  assert.equal(rootAsset.uri, '/assets/vendor.99887766.chunk.js');
});

test('CloudFront viewer-request handles root-mounted deep links and custom subpath roots', () => {
  const handler = compileHandler(['previews', 'releases', 'partners']);

  const rootHome = handler({ request: { uri: '/' } });
  assert.equal(rootHome.uri, '/index.html');

  const rootDeep = handler({ request: { uri: '/items/99' } });
  assert.equal(rootDeep.uri, '/index.html');

  const customPartner = handler({
    request: { uri: '/partners/oem-a/catalog/12' },
  });
  assert.equal(customPartner.uri, '/partners/oem-a/index.html');
});
