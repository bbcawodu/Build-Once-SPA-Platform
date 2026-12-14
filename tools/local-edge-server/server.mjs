import fs from 'node:fs/promises';
import http from 'node:http';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import vm from 'node:vm';

import { createViewerRequestFunctionCode } from '../../packages/cdk-spa-preview/src/viewerRequestSource.ts';
import { parseCliArgs, printStartupBanner } from './cliArgs.mjs';
import {
  CONTENT_TYPES,
  mapUriToDisk,
  parseCookies,
  parseHeaders,
  parseQueryString,
  resolveCacheControl,
} from './httpParsers.mjs';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const DEFAULT_FIXTURE_ROOT = path.join(__dirname, 'fixture');

function compileEdgeHandler(options) {
  const source = createViewerRequestFunctionCode(options);
  const context = vm.createContext({});
  vm.runInContext(`${source}\nthis.__handler = handler;`, context);
  return context.__handler;
}

function sendEdgeResponse(res, result) {
  const headers = {};
  if (result.headers) {
    for (const [k, v] of Object.entries(result.headers)) {
      headers[k] = v.value;
    }
  }
  if (result.cookies) {
    const setCookies = Object.entries(result.cookies).map(([name, c]) =>
      `${name}=${c.value}${c.attributes ? `; ${c.attributes}` : ''}`,
    );
    if (setCookies.length > 0) headers['set-cookie'] = setCookies;
  }
  res.writeHead(result.statusCode, headers);
  res.end(result.body || '');
}

export function createLocalEdgeServer(options = {}) {
  const stableRoot = path.resolve(
    options.stableRoot ?? path.join(DEFAULT_FIXTURE_ROOT, 'stable'),
  );
  const previewRoot = path.resolve(options.previewRoot ?? stableRoot);
  const canaryRoot = path.resolve(
    options.canaryRoot ?? path.join(DEFAULT_FIXTURE_ROOT, 'canary'),
  );
  const canaryReleasePath =
    options.canary?.canaryReleasePath ?? '/releases/v2.5.0-rc1';

  const edgeHandler = compileEdgeHandler({
    subpathRoots: options.subpathRoots ?? ['previews', 'releases'],
    previewPrefix: options.previewPrefix ?? 'previews',
    previewAccessControl: options.previewAccessControl,
    canary: options.canary,
  });

  return http.createServer(async (req, res) => {
    try {
      const url = new URL(req.url || '/', 'http://localhost');
      const forwardedIp = req.headers['x-forwarded-for'];
      const viewerIp =
        typeof forwardedIp === 'string'
          ? forwardedIp.split(',')[0].trim()
          : req.socket.remoteAddress || '127.0.0.1';

      const result = edgeHandler({
        viewer: { ip: viewerIp },
        request: {
          method: req.method || 'GET',
          uri: url.pathname,
          querystring: parseQueryString(url.searchParams),
          headers: parseHeaders(req.headers),
          cookies: parseCookies(req.headers.cookie),
        },
      });

      if (result && typeof result.statusCode === 'number') {
        sendEdgeResponse(res, result);
        return;
      }

      const rewrittenUri = result.uri || '/';
      const { baseDir, filePath } = mapUriToDisk(rewrittenUri, {
        stableRoot,
        previewRoot,
        canaryRoot,
        canaryReleasePath,
        hasCanary: Boolean(options.canary),
      });

      if (filePath !== baseDir && !filePath.startsWith(`${baseDir}${path.sep}`)) {
        res.writeHead(403, { 'content-type': 'text/plain; charset=utf-8' });
        res.end('Forbidden');
        return;
      }

      const content = await fs.readFile(filePath);
      const ext = path.extname(filePath).toLowerCase();
      res.writeHead(200, {
        'content-type': CONTENT_TYPES[ext] || 'application/octet-stream',
        'cache-control': resolveCacheControl(rewrittenUri),
        'x-simulated-origin-uri': rewrittenUri,
      });
      res.end(content);
    } catch (err) {
      if (err && err.code === 'ENOENT') {
        res.writeHead(404, { 'content-type': 'text/plain; charset=utf-8' });
        res.end('404 Not Found in simulated S3 origin');
        return;
      }
      res.writeHead(500, { 'content-type': 'text/plain; charset=utf-8' });
      res.end(`Internal Error: ${err instanceof Error ? err.message : String(err)}`);
    }
  });
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const cli = parseCliArgs(process.argv.slice(2));
  const serverOptions = {
    ...(cli.dist ? { stableRoot: cli.dist, previewRoot: cli.dist } : {}),
    ...(cli.previewToken
      ? { previewAccessControl: { allowedTokens: [cli.previewToken] } }
      : {}),
    ...(cli.canaryPct !== undefined
      ? { canary: { canaryReleasePath: cli.canaryRelease, rolloutPercentage: cli.canaryPct } }
      : {}),
  };

  createLocalEdgeServer(serverOptions).listen(cli.port, '127.0.0.1', () => {
    printStartupBanner(cli);
  });
}
