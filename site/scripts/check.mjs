/**
 * Every formula of the transcriptions through KaTeX: how many it cannot set, and why.
 *   node scripts/check.mjs [E026 …]      WORKERS=4      EN=1: the English versions
 */
import { readdirSync, readFileSync } from 'node:fs';
import { Worker, isMainThread, parentPort, workerData } from 'node:worker_threads';
import katex from 'katex';
import { read } from './tex.mjs';

const T = new URL(process.env.EN ? '../../translations/' : '../../transcripts/', import.meta.url).pathname;
if (isMainThread) {
  const only = process.argv.slice(2);
  const files = readdirSync(T).filter((d) => /^E\d/.test(d) && (!only.length || only.includes(d)))
    .flatMap((d) => readdirSync(T + d).filter((f) => f.endsWith('.tex')).map((f) => `${d}/${f}`));
  const n = Number(process.env.WORKERS ?? 4);
  const tot = { files: files.length, formulas: 0, bad: 0 };
  const why = new Map(), unknown = new Map(), worst = [];
  let next = 0;
  await Promise.all(Array.from({ length: n }, () => new Promise((ok, no) => {
    const w = new Worker(new URL(import.meta.url), { workerData: { T } });
    const give = () => (next < files.length ? w.postMessage(files[next++]) : (w.terminate(), ok()));
    w.on('error', no);
    w.on('message', (r) => {
      tot.formulas += r.n; tot.bad += r.bad.length;
      if (r.bad.length) worst.push([r.bad.length, r.f]);
      if (r.error) console.log('FAILED', r.f, r.error);
      for (const [e, x] of r.bad) { const k = e.replace(/at position[\s\S]*/, '').slice(0, 90); const o = why.get(k) ?? [0, r.f, x]; o[0]++; why.set(k, o); }
      for (const [k, v] of r.unknown) unknown.set(k, (unknown.get(k) ?? 0) + v);
      give();
    });
    give();
  })));
  console.log(tot, `${(100 * tot.bad / tot.formulas).toFixed(3)} %`);
  for (const [k, [c, f, x]] of [...why].sort((a, b) => b[1][0] - a[1][0]).slice(0, 25)) console.log(c, k, '|', f, '|', x.slice(0, 160).replace(/\n/g, ' '));
  console.log('worst', worst.sort((a, b) => b[0] - a[0]).slice(0, 15).map((x) => x.join(' ')).join(', '));
  console.log('unknown', [...unknown].sort((a, b) => b[1] - a[1]).slice(0, 60).map((x) => x.join(' ')).join(', '));
} else {
  console.warn = () => {};
  parentPort.on('message', (f) => {
    const bad = [];
    let n = 0;
    try {
      const { html, notes, reader } = read(readFileSync(workerData.T + f, 'utf8'));
      const un = (s) => s.replace(/&quot;/g, '"').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&');
      for (const h of [html, ...notes.map((x) => x.h)])
        for (const m of h.matchAll(/<span class="m( d)?" data-x="([^"]*)">/g)) {
          n++;
          try { katex.renderToString(un(m[2]), { displayMode: !!m[1], strict: false, trust: true, throwOnError: true, output: 'html' }); }
          catch (e) { bad.push([String(e.message).replace('KaTeX parse error: ', ''), un(m[2])]); }
        }
      parentPort.postMessage({ f, n, bad, unknown: [...reader.unknown] });
    } catch (e) { parentPort.postMessage({ f, n, bad, unknown: [], error: e.stack.slice(0, 300) }); }
  });
}
