/**
 * Generates CloudFront Functions (JS 2.0) viewer-request source code that enables
 * subpath-aware SPA deep-link routing for both root mounts (`/`) and immutable
 * subpath mounts (`/previews/<id>/`, `/releases/<tag>/`, etc.).
 *
 * Behavior:
 * 1. Exact subpath mount without trailing slash (e.g. `/previews/pr-142`) receives
 *    a lightweight 302 redirect to `/previews/pr-142/` so relative `./assets/...`
 *    entries inside `index.html` resolve inside the preview prefix.
 * 2. Requests whose final segment contains a file extension (e.g. `.js`, `.css`,
 *    `.json`, `.svg`, `.woff2`) pass straight through to S3.
 * 3. Extensionless deep links under a configured subpath root rewrite to
 *    `/<root>/<id>/index.html`.
 * 4. Extensionless deep links at the domain root rewrite to `/index.html`.
 */
export function createViewerRequestFunctionCode(
  subpathRoots: readonly string[] = ['previews', 'releases'],
): string {
  const sanitizedRoots = subpathRoots
    .map((root) => root.trim().replace(/^\/+|\/+$/g, ''))
    .filter((root) => /^[a-zA-Z0-9_-]+$/.test(root));

  const rootsLiteral = JSON.stringify(
    sanitizedRoots.length > 0 ? sanitizedRoots : ['previews', 'releases'],
  );

  return `
const SUBPATH_ROOTS = ${rootsLiteral};

function hasFileExtension(path) {
  const lastSlash = path.lastIndexOf('/');
  const lastSegment = lastSlash >= 0 ? path.slice(lastSlash + 1) : path;
  return lastSegment.length > 0 && lastSegment.includes('.');
}

function buildQueryString(querystring) {
  if (!querystring) return '';
  const pairs = [];
  for (const key in querystring) {
    const entry = querystring[key];
    if (!entry) continue;
    if (entry.multiValue && entry.multiValue.length > 0) {
      for (let i = 0; i < entry.multiValue.length; i++) {
        const val = entry.multiValue[i].value;
        pairs.push(val ? key + '=' + val : key);
      }
    } else if (entry.value !== undefined) {
      pairs.push(entry.value ? key + '=' + entry.value : key);
    }
  }
  return pairs.length > 0 ? '?' + pairs.join('&') : '';
}

function handler(event) {
  const request = event.request;
  const uri = request.uri || '/';
  const segments = uri.split('/').filter(Boolean);

  if (segments.length >= 2 && SUBPATH_ROOTS.indexOf(segments[0]) !== -1) {
    const mountPrefix = '/' + segments[0] + '/' + segments[1];

    // Redirect exact mount without trailing slash so relative ./assets/ resolve cleanly
    if (uri === mountPrefix) {
      const qs = buildQueryString(request.querystring);
      return {
        statusCode: 302,
        statusDescription: 'Found',
        headers: {
          location: { value: mountPrefix + '/' + qs },
          'cache-control': { value: 'max-age=60' }
        }
      };
    }

    if (uri === mountPrefix + '/') {
      request.uri = mountPrefix + '/index.html';
      return request;
    }

    if (!hasFileExtension(uri)) {
      request.uri = mountPrefix + '/index.html';
    }

    return request;
  }

  if (uri === '/' || !hasFileExtension(uri)) {
    request.uri = '/index.html';
  }

  return request;
}
`.trim();
}
