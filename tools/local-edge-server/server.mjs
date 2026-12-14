import http from 'node:http';
import fs from 'node:fs/promises';
import path from 'node:path';
import vm from 'node:vm';
import { fileURLToPath } from 'node:url';

import { createViewerRequestFunctionCode } from '../../packages/cdk-spa-preview/src/viewerRequestSource.ts';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const DEFAULT_FIXTURE_ROOT = path.join(__dirname, 'fixture');

const CONTENT_TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.mjs': 'application/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.ico': 'image/x-icon',
  '.txt': 'text/plain; charset=utf-8',
};

function parseCookies(cookieHeader) {
  const result = {};
  if (!cookieHeader) return result;
  for (const part of cookieHeader.split(';')) {
    const idx = part.indexOf('=');
    if (idx === -1) continue;
    const key = part.slice(0, idx).trim();
    const value = part.slice(idx + 1).trim();
    if (key) {
      result[key] = { value };
    }
  }
  return result;
}

function parseQueryString(searchParams) {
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

function parseHeaders(rawHeaders) {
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

function compileEdgeHandler(options) {
  const source = createViewerRequestFunctionCode(options);
  const context = vm.createContext({});
  vm.runInContext(`${source}\nthis.__handler = handler;`, context);
  return context.__handler;
}

function resolveCacheControl(rewrittenUri) {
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

/**
 * Creates a local HTTP server that executes the exact CloudFront Functions JS 2.0
 * viewer-request router and serves a simulated multi-mount S3 layout:
 *   - `/`                    -> stableRoot
 *   - `/previews/<id>/`      -> previewRoot (defaults to stableRoot)
 *   - `/releases/<tag>/`     -> releaseRoot (defaults to canaryRoot when tag matches, else stableRoot)
 */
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

  function mapUriToDisk(rewrittenUri) {
    const clean = rewrittenUri.replace(/^\/+/, '');
    const segments = clean.split('/').filter(Boolean);

    if (
      options.canary &&
      rewrittenUri.startsWith(`${canaryReleasePath}/`)
    ) {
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

  const server = http.createServer(async (req, res) => {
    try {
      const url = new URL(req.url || '/', 'http://localhost');
      const forwardedIp = req.headers['x-forwarded-for'];
      const viewerIp =
        typeof forwardedIp === 'string'
          ? forwardedIp.split(',')[0].trim()
          : req.socket.remoteAddress || '127.0.0.1';

      const cfEvent = {
        viewer: { ip: viewerIp },
        request: {
          method: req.method || 'GET',
          uri: url.pathname,
          querystring: parseQueryString(url.searchParams),
          headers: parseHeaders(req.headers),
          cookies: parseCookies(req.headers.cookie),
        },
      };

      const result = edgeHandler(cfEvent);

      // Edge-generated response (e.g. 302 trailing-slash/token bootstrap or 403)
      if (result && typeof result.statusCode === 'number') {
        const headers = {};
        if (result.headers) {
          for (const [k, v] of Object.entries(result.headers)) {
            headers[k] = v.value;
          }
        }
        if (result.cookies) {
          const setCookies = [];
          for (const [name, cookieObj] of Object.entries(result.cookies)) {
            const attrs = cookieObj.attributes ? `; ${cookieObj.attributes}` : '';
            setCookies.push(`${name}=${cookieObj.value}${attrs}`);
          }
          if (setCookies.length > 0) {
            headers['set-cookie'] = setCookies;
          }
        }
        res.writeHead(result.statusCode, headers);
        res.end(result.body || '');
        return;
      }

      const rewrittenUri = result.uri || '/';
      const { baseDir, filePath } = mapUriToDisk(rewrittenUri);

      // Guard against directory traversal outside the simulated S3 root
      if (
        filePath !== baseDir &&
        !filePath.startsWith(`${baseDir}${path.sep}`)
      ) {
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

  return server;
}

function parseCliArgs(argv) {
  const args = {
    port: 4173,
    dist: undefined,
    previewToken: undefined,
    canaryPct: undefined,
    canaryRelease: '/releases/v2.5.0-rc1',
  };

  for (let i = 0; i < argv.length; i += 1) {
    const flag = argv[i];
    const next = argv[i + 1];
    if (flag === '--port' && next) {
      args.port = Number(next);
      i += 1;
    } else if (flag === '--dist' && next) {
      args.dist = next;
      i += 1;
    } else if (flag === '--preview-token' && next) {
      args.previewToken = next;
      i += 1;
    } else if (flag === '--canary-pct' && next) {
      args.canaryPct = Number(next);
      i += 1;
    } else if (flag === '--canary-release' && next) {
      args.canaryRelease = next;
      i += 1;
    }
  }
  return args;
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const cli = parseCliArgs(process.argv.slice(2));
  const serverOptions = {
    ...(cli.dist ? { stableRoot: cli.dist, previewRoot: cli.dist } : {}),
    ...(cli.previewToken
      ? { previewAccessControl: { allowedTokens: [cli.previewToken] } }
      : {}),
    ...(cli.canaryPct !== undefined
      ? {
          canary: {
            canaryReleasePath: cli.canaryRelease,
            rolloutPercentage: cli.canaryPct,
          },
        }
      : {}),
  };

  const server = createLocalEdgeServer(serverOptions);
  server.listen(cli.port, '127.0.0.1', () => {
    console.log(`Build-Once Local CloudFront/S3 Simulator running on http://127.0.0.1:${cli.port}`);
    console.log(`  Root mount:       http://127.0.0.1:${cli.port}/`);
    console.log(`  Deep link test:   http://127.0.0.1:${cli.port}/items/99`);
    console.log(`  PR preview mount: http://127.0.0.1:${cli.port}/previews/pr-142/`);
    console.log(`  PR deep link:     http://127.0.0.1:${cli.port}/previews/pr-142/items/99`);
    console.log(`  Release mount:    http://127.0.0.1:${cli.port}/releases/v2.4.0/`);
    if (cli.previewToken) {
      console.log(`  Preview gating:   ENABLED (?preview_token=${cli.previewToken})`);
    }
    if (cli.canaryPct !== undefined) {
      console.log(`  Canary routing:   ENABLED (${cli.canaryPct}% -> ${cli.canaryRelease}, override via ?release=canary|stable)`);
    }
  });
}
