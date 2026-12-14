import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createLocalEdgeServer, startLocalEdgeCli } from './server.ts';

export { createLocalEdgeServer, startLocalEdgeCli };

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  startLocalEdgeCli();
}
