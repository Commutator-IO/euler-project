/**
 * The scans of the Euler Archive, readable from the site: its file server answers over http only, which a page served
 * over https may not load. This passes one PDF at a time through, by ranges, and keeps nothing.
 * Run: ORIGIN=https://<the site> node relay/server.mjs   (PORT, 8080 by default)
 */
import { createServer, request } from 'node:http';

const ORIGIN = process.env.ORIGIN ?? '*', PORT = Number(process.env.PORT ?? 8080);
createServer((req, res) => {
  res.setHeader('access-control-allow-origin', ORIGIN);
  res.setHeader('access-control-allow-headers', 'range');
  res.setHeader('access-control-expose-headers', 'accept-ranges, content-range, content-length');
  if (req.method === 'OPTIONS') return res.writeHead(204, { 'access-control-max-age': '86400' }).end();
  if (req.url === '/health') return res.end('ok');
  const m = /^\/scan\/(E\d{3}[A-Z]?)\.pdf$/.exec((req.url ?? '').split('?')[0]);
  if (!m || (req.method !== 'GET' && req.method !== 'HEAD')) return res.writeHead(404).end();
  const up = request(`http://eulerarchive.maa.org/docs/originals/${m[1]}.pdf`, { method: req.method, timeout: 30000, headers: req.headers.range ? { range: req.headers.range } : {} }, (r) => {
    for (const k of ['content-type', 'content-length', 'content-range', 'accept-ranges', 'last-modified', 'etag']) if (r.headers[k]) res.setHeader(k, r.headers[k]);
    res.setHeader('cache-control', 'public, max-age=86400');
    res.writeHead(r.statusCode ?? 502);
    r.pipe(res);
  });
  up.on('timeout', () => up.destroy());
  up.on('error', () => { if (!res.headersSent) res.writeHead(502); res.end(); });
  res.on('close', () => up.destroy());
  up.end();
}).listen(PORT, () => console.log(`relay on ${PORT}`));
