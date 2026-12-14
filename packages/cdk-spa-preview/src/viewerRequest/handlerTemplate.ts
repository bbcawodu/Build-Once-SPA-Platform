export const VIEWER_REQUEST_HANDLER_TEMPLATE = `
function handler(event) {
  const request = event.request;
  const uri = request.uri || '/';
  const segments = uri.split('/').filter(Boolean);

  if (segments.length >= 2 && SUBPATH_ROOTS.indexOf(segments[0]) !== -1) {
    if (segments[0] === PREVIEW_ACCESS.previewPrefix) {
      const accessResult = checkPreviewAccess(event, request, uri);
      if (accessResult) {
        return accessResult;
      }
    }

    const mountPrefix = '/' + segments[0] + '/' + segments[1];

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

  if (shouldRouteToCanary(event, request)) {
    if (uri === '/' || !hasFileExtension(uri)) {
      request.uri = CANARY_CONFIG.releasePath + '/index.html';
    } else {
      request.uri = CANARY_CONFIG.releasePath + (uri.startsWith('/') ? uri : '/' + uri);
    }
    return request;
  }

  if (uri === '/' || !hasFileExtension(uri)) {
    request.uri = '/index.html';
  }

  return request;
}
`.trim();
