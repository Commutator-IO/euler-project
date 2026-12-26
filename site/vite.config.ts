import { existsSync } from 'node:fs';
import { request } from 'node:http';
import type { IncomingMessage, ServerResponse } from 'node:http';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import { defineConfig, type Plugin } from 'vite';

/**
 * The scans of the Euler Archive, through this origin while developing: its file server answers over http only and
 * without CORS, so a page cannot read them itself. The deployed site needs relay/server.mjs for the same purpose
 * (VITE_RELAY); without it the reader links to the scan. Nothing is stored; Range passes through.
 */
function scans(): Plugin {
  const serve = (req: IncomingMessage, res: ServerResponse, next: () => void) => {
    const m = /^\/scan\/(E\d{3}[A-Z]?)\.pdf$/.exec((req.url ?? '').split('?')[0]);
    if (!m) return next();
    const up = request(`http://eulerarchive.maa.org/docs/originals/${m[1]}.pdf`, { method: req.method, headers: req.headers.range ? { range: req.headers.range } : {} }, (r) => {
      const h: Record<string, string> = {};
      for (const k of ['content-type', 'content-length', 'content-range', 'accept-ranges', 'last-modified', 'etag']) if (r.headers[k]) h[k] = String(r.headers[k]);
      res.writeHead(r.statusCode ?? 502, h);
      r.pipe(res);
    });
    up.on('error', () => { res.statusCode = 502; res.end(); });
    res.on('close', () => up.destroy());
    up.end();
  };
  return { name: 'euler-scans', configureServer: (s) => void s.middlewares.use(serve) };
}

const PAGES = ['', 'index', 'timeline', 'findings', 'print', 'figures', 'formulas', 'maps', 'built', 'review'];

// The server part of site/desk, a local page that is not in the repository.
const own = resolve(import.meta.dirname, 'desk/plugin.ts');
const local: Plugin | null = existsSync(own) ? (await import(pathToFileURL(own).href)).desk() : null;

export default defineConfig({
  base: process.env.BASE_PATH ?? '/',
  plugins: [react(), tailwindcss(), local, scans()],
  build: { target: 'es2023', rollupOptions: { input: Object.fromEntries(PAGES.map((p) => [p || 'main', resolve(import.meta.dirname, p, 'index.html')])) } },
});
