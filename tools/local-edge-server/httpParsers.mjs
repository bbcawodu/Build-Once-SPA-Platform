import path from 'node:path';

export const CONTENT_TYPES = Object.freeze({
  '.html': 'text/html; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.mjs': 'application/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.ico': 'image/x-icon',
  '.txt': 'text/plain; charset=utf-8',
});

export function parseCookies(cookieHeader) {
  const result = {};
  if (!cookieHeader) return result;
  for (const part of cookieHeader.split(';')) {
    const idx = part.indexOf('=');
    if (idx === -1) continue;
    const key = part.slice(0, idx).trim();
    const value = part.slice(idx + 1).trim();
    if (key) result[key] = { value };
  }
  return result;
}

export function parseQueryString(searchParams) {
  const result = {};
  for (const [key, value] of searchParams.entries()) {
    if (!result[key]) {
      result[key] = { value };
    } else if (result[key].multiValue) {
      result[key].multiValue.push({ value });
    } else {
      result[key] = {
        value: result[key].value,
        multiValue: [{ value: result[key].value }, { value }],
      };
    }
  }
  return result;
}

export function parseHeaders(rawHeaders) {
  const result = {};
  for (const [key, value] of Object.entries(rawHeaders)) {
    if (typeof value === 'string') {
      result[key.toLowerCase()] = { value };
    } else if (Array.isArray(value) && value.length > 0) {
      result[key.toLowerCase()] = { value: value.join(', ') };
    }
  }
  return result;
}

export function resolveCacheControl(rewrittenUri) {
  if (rewrittenUri.endsWith('/index.html') || rewrittenUri === '/index.html') {
    return rewrittenUri.startsWith('/previews/')
      ? 'public, max-age=60, must-revalidate'
      : 'public, max-age=300, must-revalidate';
  }
  if (rewrittenUri.endsWith('/version.json') || rewrittenUri === '/version.json') {
    return 'public, max-age=60, must-revalidate';
  }
  if (rewrittenUri.startsWith('/previews/')) {
    return 'public, max-age=1800';
  }
  return 'public, max-age=31536000, immutable';
}

export function mapUriToDisk(
  rewrittenUri,
  { stableRoot, previewRoot, canaryRoot, canaryReleasePath, hasCanary },
) {
  const clean = rewrittenUri.replace(/^\/+/, '');
  const segments = clean.split('/').filter(Boolean);

  if (hasCanary && rewrittenUri.startsWith(`${canaryReleasePath}/`)) {
    const rel = rewrittenUri.slice(canaryReleasePath.length + 1);
    return { baseDir: canaryRoot, filePath: path.resolve(canaryRoot, rel) };
  }
  if (segments.length >= 2 && segments[0] === 'previews') {
    const rel = segments.slice(2).join('/');
    return { baseDir: previewRoot, filePath: path.resolve(previewRoot, rel) };
  }
  if (segments.length >= 2 && segments[0] === 'releases') {
    const prefix = `/${segments[0]}/${segments[1]}`;
    const baseDir = prefix === canaryReleasePath ? canaryRoot : stableRoot;
    const rel = segments.slice(2).join('/');
    return { baseDir, filePath: path.resolve(baseDir, rel) };
  }
  return { baseDir: stableRoot, filePath: path.resolve(stableRoot, clean) };
}
