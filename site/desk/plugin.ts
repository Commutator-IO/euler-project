import { execFileSync, spawn, type ChildProcess } from 'node:child_process';
import { createHash } from 'node:crypto';
import { createReadStream, existsSync, mkdirSync, readFileSync, readdirSync, renameSync, rmSync, statSync, writeFileSync } from 'node:fs';
import type { IncomingMessage, ServerResponse } from 'node:http';
import { resolve } from 'node:path';
import type { Plugin } from 'vite';

/**
 * The local review tab, on the development server only: nothing of it is in the published site.
 *   GET  /desk/api/answers   the answers given so far
 *   POST /desk/api/answers   one answer { id, answer }, or { id, answer: null } to take it back
 *   GET  /desk/api/doubts    the doubtful and unread words of the transcriptions, with a few words around them
 *   GET  /desk/api/scans     the works whose scan is in archives/
 *   POST /desk/api/words     the words on an image of a page, with their places: read by macOS itself, on this computer
 *   GET  /desk/api/words?u=  the same for an image of a library
 *   GET  /scan/E026.pdf      that scan from the disk; without it the next middleware asks the Euler Archive
 */
const ROOT = resolve(import.meta.dirname, '..'), ARCHIVES = resolve(ROOT, '../archives'), FILE = resolve(ROOT, '../docs/review/answers.json');

const answers = (): Record<string, unknown> => (existsSync(FILE) ? JSON.parse(readFileSync(FILE, 'utf8')) : {});
function keep(id: string, answer: unknown) {
  const all = answers();
  if (answer == null) delete all[id]; else all[id] = answer;
  mkdirSync(resolve(FILE, '..'), { recursive: true });
  writeFileSync(`${FILE}.tmp`, `${JSON.stringify(all, null, 1)}\n`);
  renameSync(`${FILE}.tmp`, FILE);
}
const plain = (h: string) => h.replace(/<span class="m[^"]*" data-x="([^"]*)"><\/span>/g, (_, x: string) => (x.length > 24 ? ' (formula) ' : ` ${x} `)).replace(/<sup[^>]*>.*?<\/sup>/gs, '').replace(/<[^>]*>/g, ' ').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&amp;/g, '&').replace(/\s+/g, ' ');
function doubts() {
  const T = resolve(ROOT, 'public/t'), out: { e: string; part: string; p: string; i: number; ill: boolean; before: string; h: string; after: string }[] = [];
  for (const f of readdirSync(T).filter((x) => x.endsWith('.json')).sort()) {
    const part = f.slice(0, -5), { html, pages } = JSON.parse(readFileSync(resolve(T, f), 'utf8')) as { html: string; pages: [string, number | null][] };
    let i = 0, k = 0;
    for (const m of html.matchAll(/<a class="pg" id="p(\d+)"|<span class="(unc|ill)"[^>]*>.*?<\/span>|<span class="m[^"]*" data-x="[^"]*htmlClass\{(unc|ill)\}[^"]*"><\/span>/gs)) {
      if (m[1]) { k = Number(m[1]); continue; }
      const at = m.index, end = at + m[0].length;
      out.push({ e: part.replace(/-.*/, ''), part, p: pages[k]?.[0] ?? '', i: i++, ill: (m[2] ?? m[3]) === 'ill', before: plain(html.slice(Math.max(0, at - 700), at).replace(/^[^<]*>/, '')).slice(-90), h: m[0], after: plain(html.slice(end, end + 700).replace(/<[^>]*$/, '')).slice(0, 90) });
    }
  }
  return out;
}

/** The recogniser: one process, compiled the first time from ocr.swift, that reads the names of images and answers in the same order. */
const CACHE = resolve(ROOT, 'node_modules/.cache/desk'), SOURCE = resolve(import.meta.dirname, 'ocr.swift'), waiting: { ok: (v: string) => void; no: (e: Error) => void }[] = [];
let reader: ChildProcess | null = null;
function ocr(file: string): Promise<string> {
  if (!reader) {
    const bin = resolve(CACHE, `ocr-${createHash('sha1').update(readFileSync(SOURCE)).digest('hex').slice(0, 10)}`);
    if (!existsSync(bin)) execFileSync('swiftc', ['-O', '-o', bin, SOURCE]);
    const p = spawn(bin, { stdio: ['pipe', 'pipe', 'ignore'] });
    reader = p;
    let rest = '';
    p.stdout.setEncoding('utf8').on('data', (d: string) => { const l = (rest + d).split('\n'); rest = l.pop()!; for (const x of l) waiting.shift()?.ok(x); });
    const end = (e?: unknown) => { if (reader === p) { reader = null; for (const w of waiting.splice(0)) w.no(new Error(`the recogniser stopped ${e ?? ''}`)); } };
    p.on('error', end).on('exit', end);
    p.stdin.on('error', () => undefined);
  }
  return new Promise((ok, no) => { waiting.push({ ok, no }); reader!.stdin!.write(`${file}\n`); });
}
const LIBRARIES = new Set(['archive.org', 'api.digitale-sammlungen.de', 'www.deutschestextarchiv.de']);
async function words(req: IncomingMessage, res: ServerResponse) {
  mkdirSync(CACHE, { recursive: true });
  const u = new URL(req.url!, 'http://localhost').searchParams.get('u');
  let image: Buffer | null = null;
  if (req.method === 'POST') {
    const parts: Buffer[] = []; let n = 0;
    for await (const d of req) { parts.push(d as Buffer); if ((n += (d as Buffer).length) > 3e7) return json(res, { error: 'too large' }, 413); }
    image = Buffer.concat(parts);
  } else if (!u || !u.startsWith('https://') || !LIBRARIES.has(new URL(u).hostname)) return json(res, { error: 'not a library' }, 400);
  const name = createHash('sha1').update(image ?? u!).digest('hex'), kept = resolve(CACHE, `${name}.json`), file = resolve(CACHE, `${name}.img`);
  if (!existsSync(kept)) {
    if (!image) { const r = await fetch(u!); if (!r.ok) return json(res, { error: `the library answered ${r.status}` }, 502); image = Buffer.from(await r.arrayBuffer()); }
    writeFileSync(file, image);
    try { writeFileSync(kept, await ocr(file)); } finally { rmSync(file, { force: true }); }
  }
  res.writeHead(200, { 'content-type': 'application/json' }); res.end(readFileSync(kept));
}

const json = (res: ServerResponse, v: unknown, code = 200) => { res.writeHead(code, { 'content-type': 'application/json', 'cache-control': 'no-store' }); res.end(JSON.stringify(v)); };
function serve(req: IncomingMessage, res: ServerResponse, next: () => void) {
  const url = (req.url ?? '').split('?')[0];
  if (url === '/desk/api/scans') return json(res, readdirSync(ARCHIVES).filter((f) => /^E\d{3}[A-Z]?\.pdf$/.test(f)).map((f) => f.slice(0, -4)));
  if (url === '/desk/api/words') {
    if (req.method === 'POST' && req.headers.origin !== `http://${req.headers.host}`) return json(res, { error: 'refused' }, 403);
    return void words(req, res).catch((e) => { if (!res.headersSent) json(res, { error: String(e) }, 500); });
  }
  if (url === '/desk/api/doubts') return json(res, doubts());
  if (url === '/desk/api/answers' && req.method === 'GET') return json(res, answers());
  if (url === '/desk/api/answers' && req.method === 'POST') {
    // Only this page may write: another site open in the same browser cannot.
    if (!/^application\/json/.test(req.headers['content-type'] ?? '') || req.headers.origin !== `http://${req.headers.host}`) return json(res, { error: 'refused' }, 403);
    let body = '';
    req.on('data', (d) => { body += d; if (body.length > 20000) req.destroy(); });
    req.on('end', () => {
      try {
        const { id, answer } = JSON.parse(body) as { id: unknown; answer: unknown };
        if (typeof id !== 'string' || !id || id.length > 200 || id === '__proto__') return json(res, { error: 'no id' }, 400);
        keep(id, answer);
        json(res, { ok: true });
      } catch (e) { json(res, { error: String(e) }, 500); }
    });
    return;
  }
  const m = /^\/scan\/(E\d{3}[A-Z]?)\.pdf$/.exec(url), file = m && resolve(ARCHIVES, `${m[1]}.pdf`);
  if (!file || !existsSync(file)) return next();
  const size = statSync(file).size, r = /^bytes=(\d*)-(\d*)$/.exec(req.headers.range ?? '');
  const from = r ? (r[1] ? Number(r[1]) : Math.max(0, size - Number(r[2]))) : 0, to = r && r[1] && r[2] ? Math.min(Number(r[2]), size - 1) : size - 1;
  if (from > to) { res.writeHead(416, { 'content-range': `bytes */${size}` }); return res.end(); }
  res.writeHead(r ? 206 : 200, { 'content-type': 'application/pdf', 'accept-ranges': 'bytes', 'content-length': to - from + 1, ...(r ? { 'content-range': `bytes ${from}-${to}/${size}` } : {}) });
  if (req.method === 'HEAD') return res.end();
  const s = createReadStream(file, { start: from, end: to });
  s.on('error', () => res.destroy());
  res.on('close', () => s.destroy());
  s.pipe(res);
}
export const desk = (): Plugin => ({ name: 'euler-desk', configureServer: (s) => { s.middlewares.use(serve); s.httpServer?.on('close', () => reader?.kill()); } });
