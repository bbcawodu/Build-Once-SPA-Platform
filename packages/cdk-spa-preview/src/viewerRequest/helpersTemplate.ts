export const VIEWER_REQUEST_HELPERS_TEMPLATE = `
function hasFileExtension(path) {
  const lastSlash = path.lastIndexOf('/');
  const lastSegment = lastSlash >= 0 ? path.slice(lastSlash + 1) : path;
  return lastSegment.length > 0 && lastSegment.includes('.');
}

function buildQueryString(querystring, omitKey) {
  if (!querystring) return '';
  const pairs = [];
  for (const key in querystring) {
    if (omitKey && key === omitKey) continue;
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

function getQueryValue(querystring, key) {
  if (!querystring || !querystring[key]) return '';
  return querystring[key].value || '';
}

function getHeaderValue(headers, key) {
  if (!headers || !headers[key]) return '';
  return headers[key].value || '';
}

function getCookieValue(cookies, key) {
  if (!cookies || !cookies[key]) return '';
  return cookies[key].value || '';
}

function fnv1aBucket(seed) {
  let hash = 2166136261;
  for (let i = 0; i < seed.length; i++) {
    hash ^= seed.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  return (hash >>> 0) % 100;
}
`.trim();
