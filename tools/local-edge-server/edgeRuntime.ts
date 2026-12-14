import type http from 'node:http';
import vm from 'node:vm';

import {
  createViewerRequestFunctionCode,
  type ViewerRequestFunctionOptions,
} from '../../packages/cdk-spa-preview/src/viewerRequestSource.ts';
import type { CfValueEntry } from './httpParsers.ts';

export interface EdgeResult {
  statusCode?: number;
  uri?: string;
  body?: string;
  headers?: Record<string, { value: string }>;
  cookies?: Record<string, { value: string; attributes?: string }>;
}

export interface EdgeEvent {
  viewer: { ip: string };
  request: {
    method: string;
    uri: string;
    querystring: Record<string, CfValueEntry>;
    headers: Record<string, CfValueEntry>;
    cookies: Record<string, CfValueEntry>;
  };
}

export interface LocalEdgeServerOptions extends ViewerRequestFunctionOptions {
  stableRoot?: string;
  previewRoot?: string;
  canaryRoot?: string;
}

export function compileEdgeHandler(
  options: ViewerRequestFunctionOptions,
): (ev: EdgeEvent) => EdgeResult {
  const source = createViewerRequestFunctionCode(options);
  const context = vm.createContext({}) as { __handler?: (ev: EdgeEvent) => EdgeResult };
  vm.runInContext(`${source}\nthis.__handler = handler;`, context);
  if (typeof context.__handler !== 'function') {
    throw new Error('Failed to compile CloudFront viewer-request handler.');
  }
  return context.__handler;
}

export function sendEdgeResponse(res: http.ServerResponse, result: EdgeResult): void {
  const headers: Record<string, string | string[]> = {};
  if (result.headers) {
    for (const [k, v] of Object.entries(result.headers)) {
      headers[k] = v.value;
    }
  }
  if (result.cookies) {
    const setCookies = Object.entries(result.cookies).map(
      ([name, c]) => `${name}=${c.value}${c.attributes ? `; ${c.attributes}` : ''}`,
    );
    if (setCookies.length > 0) headers['set-cookie'] = setCookies;
  }
  res.writeHead(result.statusCode ?? 200, headers);
  res.end(result.body ?? '');
}
