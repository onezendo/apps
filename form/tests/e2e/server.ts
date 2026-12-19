import {createServer} from 'node:http';
import {readFile} from 'node:fs/promises';
import type {AddressInfo} from 'node:net';
import {extname, join, normalize} from 'node:path';

const types: Record<string, string> = {'.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.webp': 'image/webp', '.png': 'image/png', '.svg': 'image/svg+xml', '.json': 'application/json', '.webmanifest': 'application/manifest+json'};
/** A site on its own address that can publish another build, as GitHub Pages does. */
export async function serve(root = 'dist') {
  let hash = '', from = root;
  const server = createServer(async (q, r) => {
    const path = normalize(decodeURIComponent(new URL(q.url!, 'http://x').pathname)).replace(/\/$/, '/index.html');
    try {
      const entry = /assets\/index-[\w-]+\.js(?!on)/, real = hash ? (await readFile(join(from, 'index.html'), 'utf8')).match(entry)?.[0] ?? '' : '';
      let body: Buffer | string = await readFile(join(from, hash && path === `/assets/index-${hash}.js` ? real : path));
      if (hash && (path === '/index.html' || path === '/sw.js')) body = String(body).replace(/form-shell-[0-9a-f]+/, 'form-shell-' + hash).replace(entry, `assets/index-${hash}.js`);
      r.writeHead(200, {'content-type': types[extname(path)] ?? 'application/octet-stream', 'cache-control': 'no-cache'}).end(body);
    }
    catch { r.writeHead(404).end(); }
  }).listen(0, '127.0.0.1');
  await new Promise(f => server.once('listening', f));
  return {url: `http://127.0.0.1:${(server.address() as AddressInfo).port}/`, /** Same files, new release name. */ release: (h: string) => { hash = h; }, /** Different files at the same address. */ publish: (dir: string) => { from = dir; }, close: () => { server.closeAllConnections(); server.close(); }};
}
