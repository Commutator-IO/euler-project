/**
 * From transcripts/ to what the pages read:
 *   public/t/E026.json          one file of the transcription: its text, notes and pages
 *   public/t/en/E026.json       the same for its English version, where translations/ has one
 *   public/l/E026.json          the declarations in Lean that name a page of the work
 *   public/d/corpus.json        one line per work: titles, dates, topics, counts, scan
 *   public/d/people.json        who is named, in which work, how often
 *   public/d/figures.json       the figures, as the transcriptions describe them
 *   public/d/formulas/*.json    the displayed formulas, by topic
 * All of it is derived, and none of it is versioned.
 */
import { existsSync, mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { availableParallelism } from 'node:os';
import { Worker, isMainThread, parentPort } from 'node:worker_threads';
import { read, Reader } from './tex.mjs';
import { PEOPLE } from './people.mjs';

const ROOT = new URL('../', import.meta.url).pathname;
const T = `${ROOT}../transcripts/`;
const EN = `${ROOT}../translations/`;
const OUT = `${ROOT}public/`;
const json = (f) => JSON.parse(readFileSync(`${ROOT}data/${f}`, 'utf8'));

if (!isMainThread) {
  const idOf = (dir, file) => (file === `${dir}.tex` ? dir : `${dir}-${file.replace(/^E\d+-|\.tex$/g, '').replace(/\.tex$/, '')}`);
  parentPort.on('message', (f) => {
    if (f.startsWith('en:')) {
      const [dir, file] = f.slice(3).split('/'), id = idOf(dir, file);
      const { html, notes, reader } = read(readFileSync(EN + f.slice(3), 'utf8'));
      mkdirSync(`${OUT}t/en`, { recursive: true });
      writeFileSync(`${OUT}t/en/${id}.json`, JSON.stringify({ html, notes, pages: reader.pages.map((p) => [p.p, p.n]) }));
      return parentPort.postMessage({ f, id, marks: reader.pages.map((p) => p.p).join() });
    }
    const [dir, file] = f.split('/');
    const id = idOf(dir, file);
    const src = readFileSync(T + f, 'utf8');
    const { head, html, notes, reader } = read(src);
    const flat = head.replace(/\n%\s*/g, ' ');
    const field = (n) => {
      const i = head.search(new RegExp(`^\\\\${n}\\{`, 'm'));
      if (i < 0) return '';
      let d = 0, k = i + n.length + 1;
      const a = k + 1;
      for (; k < head.length; k++) if (head[k] === '\\') k++; else if (head[k] === '{') d++; else if (head[k] === '}' && !--d) break;
      return new Reader().plain(head.slice(a, k));
    };
    // The text alone: no note of the edition, no formula.
    const text = html.replace(/<sup class="call"[^>]*>.*?<\/sup>/g, '').replace(/<div class="fig">.*?<\/div>/gs, ' ').replace(/<span class="m[^>]*><\/span>/g, ' ').replace(/<a class="pg".*?<\/a>/g, '').replace(/<[^>]+>/g, '');
    const count = (re) => (html.match(re) ?? []).length;
    const inMath = (c) => (html.match(new RegExp(`htmlClass\\{${c}\\}`, 'g')) ?? []).length;
    const people = {};
    for (const [n, re] of PEOPLE) { const k = (text.match(re) ?? []).length; if (k) people[n] = k; }
    const pages = reader.pages;
    mkdirSync(`${OUT}t`, { recursive: true });
    writeFileSync(`${OUT}t/${id}.json`, JSON.stringify({ html, notes, pages: pages.map((p) => [p.p, p.n]) }));
    parentPort.postMessage({
      id, dir, f, marks: pages.map((p) => p.p).join(), title: field('worktitle'), source: field('source'), first: pages[0]?.p, last: pages.at(-1)?.p, pages: pages.length,
      words: text.split(/\s+/).filter((w) => /\p{L}/u.test(w)).length,
      sic: count(/<span class="sic"/g) + inMath('sic'), unc: count(/<span class="unc"/g) + inMath('unc'), sup: count(/<span class="sup"/g) + inMath('sup'), ill: count(/<span class="ill"/g) + inMath('ill'),
      notes: notes.length, inline: reader.inline, displays: reader.displays.map((d) => [d.x, pages[Math.max(0, d.page)]?.p ?? '']), figures: reader.figures.map((g) => [g.t, pages[Math.max(0, g.page)]?.p ?? '']),
      notesList: notes.map((x) => [x.h, pages[Math.max(0, x.page)]?.p ?? '']),
      people, api: /transcribe_api/.test(flat), pass: /Pass:[^%]*?(\d{4}-\d{2}-\d{2})/.exec(flat)?.[1] ?? null,
    });
  });
} else {
  const files = readdirSync(T).filter((d) => /^E\d/.test(d)).sort().flatMap((d) => readdirSync(T + d).filter((f) => f.endsWith('.tex')).sort().map((f) => `${d}/${f}`));
  const english = (existsSync(EN) ? readdirSync(EN) : []).filter((d) => /^E\d/.test(d)).sort().flatMap((d) => readdirSync(EN + d).filter((f) => f.endsWith('.tex')).sort().map((f) => `${d}/${f}`));
  const lost = english.filter((f) => !files.includes(f));
  if (lost.length) throw new Error(`translations without a transcription: ${lost}`);
  const todo = [...files, ...english.map((f) => `en:${f}`)];
  for (const d of ['t', 'd', 'l']) rmSync(OUT + d, { recursive: true, force: true });
  mkdirSync(`${OUT}d/formulas`, { recursive: true });
  const got = new Map();
  let next = 0;
  await Promise.all(Array.from({ length: Math.min(6, availableParallelism()) }, () => new Promise((ok, no) => {
    const w = new Worker(new URL(import.meta.url));
    const give = () => (next < todo.length ? w.postMessage(todo[next++]) : (w.terminate(), ok()));
    w.on('error', no);
    w.on('message', (r) => (got.set(r.f, r), give()));
    give();
  })));

  const archive = json('archive.json');
  const scans = json('scans.json');
  const facs = json('facs.json');
  const lean = json('lean.json');
  const proofs = json('lean-pages.json');
  mkdirSync(`${OUT}l`, { recursive: true });
  for (const [e, l] of Object.entries(proofs.works)) writeFileSync(`${OUT}l/${e}.json`, JSON.stringify({ commit: proofs.commit, l }));
  for (const f of english) if (got.get(`en:${f}`).marks !== got.get(f).marks) throw new Error(`${f}: the page marks of the translation differ from those of the transcription`);
  const works = new Map();
  for (const f of files) { const r = got.get(f); (works.get(r.dir) ?? works.set(r.dir, []).get(r.dir)).push(r); }

  const corpus = [], people = {}, figures = [], formulas = {}, notes = [];
  for (const [dir, parts] of works) {
    const a = archive[dir] ?? {};
    const sum = (k) => parts.reduce((n, p) => n + p[k], 0);
    // The scan beside the text: a library's page images where the text was read from them (data/facs.json),
    // else the PDF of the Euler Archive, else a link to the page of the catalogue.
    const scan = facs[dir] ?? (scans[dir] ? { k: 'ea', ...(typeof scans[dir] === 'string' && { at: scans[dir] }) } : { k: 'link', url: `https://scholarlycommons.pacific.edu/euler-works/${Number(/\d+/.exec(dir)[0])}/` });
    const topic = a.topics?.[0] ?? 'Not classified';
    const named = {};
    for (const p of parts) for (const [n, k] of Object.entries(p.people)) named[n] = (named[n] ?? 0) + k;
    for (const [n, k] of Object.entries(named)) (people[n] ??= []).push([dir, k]);
    for (const p of parts) {
      for (const [t, pg] of p.figures) figures.push([dir, p.id, pg, t]);
      for (const [h, pg] of p.notesList) notes.push([p.id, pg, h]);
      for (const [x, pg] of p.displays) if (x.length > 8 && x.length < 260) (formulas[topic] ??= []).push([p.id, pg, x]);
    }
    const y = (s) => Number(/1[6-9]\d\d/.exec(s ?? '')?.[0]) || null;
    corpus.push({
      e: dir, n: Number(/\d+/.exec(dir)[0]), title: parts[0].title || a.title || dir, en: a.en ?? null, source: a.source || parts[0].source, year: a.year ?? y([...parts[0].source.matchAll(/1[6-9]\d\d/g)].at(-1)?.[0]), written: a.written ?? null,
      lang: a.lang ?? null, topics: a.topics ?? [], oo: a.oo ?? null, scan, lean: [...new Set([...lean.files.filter((l) => l.e === dir).map((l) => l.path), ...(proofs.works[dir] ?? []).map((l) => l.f)])], proofs: proofs.works[dir]?.length ?? 0,
      parts: parts.map((p) => ({ id: p.id, first: p.first, last: p.last, f: p.f, ...(got.has(`en:${p.f}`) && { tr: true }) })), pages: sum('pages'), words: sum('words'), sic: sum('sic'), unc: sum('unc'), sup: sum('sup'), ill: sum('ill'), notes: sum('notes'),
      displays: parts.reduce((n, p) => n + p.displays.length, 0), inline: sum('inline'), figs: parts.reduce((n, p) => n + p.figures.length, 0), api: parts.some((p) => p.api), pass: parts[0].pass,
    });
  }
  const put = (f, x) => writeFileSync(`${OUT}d/${f}`, JSON.stringify(x));
  put('corpus.json', corpus);
  put('people.json', people);
  put('figures.json', figures);
  put('notes.json', notes);
  const slug = (s) => s.toLowerCase().replace(/[^a-z]+/g, '-').replace(/^-|-$/g, '');
  put('formulas.json', Object.entries(formulas).map(([t, l]) => ({ t, s: slug(t), n: l.length })).sort((x, y) => y.n - x.n));
  for (const [t, l] of Object.entries(formulas)) put(`formulas/${slug(t)}.json`, l);
  const tot = (k) => corpus.reduce((n, w) => n + w[k], 0);
  console.log(`${corpus.length} works, ${files.length} files, ${tot('pages')} pages, ${tot('words')} words, ${tot('displays')} displays, ${tot('inline')} inline, ${figures.length} figures, ${english.length} in English`);
  console.log('scans', Object.groupBy ? Object.fromEntries(Object.entries(Object.groupBy(corpus, (w) => w.scan.k)).map(([k, v]) => [k, v.length])) : '');
}
