/**
 * The catalogue facts of the Euler Archive, read off its pages (one saved page per work):
 *   node scripts/archive.mjs <folder of saved pages> <HEAD results>   → data/archive.json, data/scans.json
 * Titles, dates, languages, topics and references only: the summaries are the archive's own and are not copied.
 */
import { existsSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';
const [dir, heads] = process.argv.slice(2);
const T = new URL('../../transcripts/', import.meta.url).pathname;
const clean = (s) => s.replace(/<[^>]+>/g, ' ').replace(/&amp;/g, '&').replace(/&#0?39;|&rsquo;/g, '’').replace(/&quot;/g, '"').replace(/&#(\d+);/g, (_, n) => String.fromCodePoint(n)).replace(/&nbsp;/g, ' ').replace(/\s+/g, ' ').trim();
const out = {};
for (const e of readdirSync(T).filter((d) => /^E\d/.test(d))) {
  const f = `${dir}/${Number(/\d+/.exec(e)[0])}.html`;
  if (!existsSync(f)) continue;
  const h = readFileSync(f, 'utf8');
  const g = {};
  for (const m of h.matchAll(/<div id=["'](\w+)["'] class=["']element["']>([\s\S]*?)<\/div>/g)) g[m[1]] = clean(m[2].replace(/<h[2-6][^>]*>[\s\S]*?<\/h[2-6]>/, ''));
  if (!g.title) continue;
  const y = (s) => Number(/1[6-9]\d\d/.exec(s ?? '')?.[0]) || undefined;
  out[e] = { title: g.title, en: g.eng_title || undefined, lang: g.language || undefined, topics: g.subject_area ? g.subject_area.split(/\s*[;|]\s*/).filter(Boolean) : undefined, year: y(g.publication_date), written: y(g.department), source: g.source_pub_comp || undefined, oo: g.oo_source_comp || undefined };
}
writeFileSync(new URL('../data/archive.json', import.meta.url), JSON.stringify(out, null, 0).replace(/\},"E/g, '},\n"E'));
const s = {};
for (const l of readFileSync(heads, 'utf8').split('\n')) { const [e, c] = l.split(' '); if (c === '200') s[e] = 1; }
writeFileSync(new URL('../data/scans.json', import.meta.url), JSON.stringify(s));
const n = {}, l = {};
for (const w of Object.values(out)) { for (const t of w.topics ?? ['-']) n[t] = (n[t] ?? 0) + 1; l[w.lang] = (l[w.lang] ?? 0) + 1; }
console.log(Object.keys(out).length, 'works', Object.keys(s).length, 'scans', n, l, 'no year', Object.values(out).filter((w) => !w.year).length, 'no written', Object.values(out).filter((w) => !w.written).length);
