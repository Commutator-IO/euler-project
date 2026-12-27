import { useMemo } from 'react';
import { Tips, Title } from '../components/Frame.tsx';
import { BASE, type Work, num, read, short, useData } from '../lib/data.ts';
import { DOMAINS, domainOf } from '../lib/domains.ts';
import { treemap } from '../lib/treemap.ts';
import { LOZENGE, MAJOR_WORKS } from '../lib/major.tsx';

const W = 1100, H = 640;
const RAMP = ['#cce3fd', '#9dc8f7', '#6aabf1', '#338ced', '#2370cd', '#1757ac', '#0e3d7e'];

function Heat({ rows, cols, v, label, tip }: { rows: { t: string; href?: string }[]; cols: string[]; v: number[][]; label: string; tip: (r: number, c: number) => string }) {
  const max = Math.max(1, ...v.flat()), shade = (n: number) => (n ? Math.min(6, Math.floor((Math.log(1 + n) / Math.log(1 + max)) * 6.999)) : -1);
  return (
    <Tips className="card overflow-x-auto p-4">
      <table className="w-full min-w-[640px] border-separate border-spacing-[2px] text-[13px]" aria-label={label}>
        <thead><tr><td />{cols.map((c) => <th key={c} scope="col" className="px-1 pb-1 align-bottom text-[11.5px] font-medium leading-tight text-ink-500">{c}</th>)}</tr></thead>
        <tbody>{rows.map((r, i) => <tr key={r.t}><th scope="row" className="whitespace-nowrap pr-2 text-left font-normal">{r.href ? <a className="hover:underline" href={r.href}>{r.t}</a> : r.t}</th>{v[i].map((n, j) => { const s = shade(n); return <td key={j} data-tip={tip(i, j)} className="tabular h-7 rounded-[3px] text-center text-[12px]" style={{ background: s < 0 ? '#f8f7f3' : RAMP[s], color: s >= 3 ? '#fff' : '#2a2823' }}>{n || ''}</td>; })}</tr>)}</tbody>
      </table>
    </Tips>
  );
}

export default function Maps() {
  const works = useData<Work[]>('d/corpus.json'), people = useData<Record<string, [string, number][]>>('d/people.json');
  const map = useMemo(() => {
    if (!works) return [];
    const g = DOMAINS.map((_, i) => works.filter((w) => domainOf(w) === i));
    return treemap(g.map((l, i) => ({ v: l.reduce((s, w) => s + w.pages, 0), d: i })), 0, 0, W, H).map((r) => ({ ...r, in: treemap(g[r.d].map((w) => ({ v: w.pages, d: w })), r.x + 2, r.y + 22, r.w - 4, r.h - 24) }));
  }, [works]);
  if (!works) return <p className="text-sm text-ink-500">Loading…</p>;
  const decades = Array.from({ length: 6 }, (_, i) => 1730 + 10 * i), dec = (w: Work) => (w.written ? Math.max(0, Math.min(5, Math.floor((w.written - 1730) / 10))) : -1);
  const topics = [...new Set(works.map((w) => w.topics[0]))].map((t) => ({ t, l: works.filter((w) => w.topics[0] === t) })).sort((a, b) => b.l.length - a.l.length).slice(0, 22);
  const of = new Map(works.map((w) => [w.e, domainOf(w)]));
  const names = Object.entries(people ?? {}).sort((a, b) => b[1].length - a[1].length).slice(0, 24);
  return (
    <>
      <Title title="Maps of the corpus"><p>Three ways to see the works at once: by subject and size, by subject and decade, and by the people they name.</p></Title>
      <section className="mb-12"><h2 className="titre mb-1 text-[22px]">Every work, by its number of pages</h2><p className="mb-3 text-sm text-ink-500">Each rectangle is a work, and its area the printed pages transcribed. A red lozenge marks a work with a finding of the weight of an article (see the <a className="lien" href={`${BASE}findings/`}>findings</a>). Choose one to read it.</p>
        <Tips><svg viewBox={`0 0 ${W} ${H}`} className="w-full" role="img" aria-label="Treemap of the works by subject">
          {map.map((g) => (
            <g key={g.d}>
              <text x={g.x + 4} y={g.y + 15} fontSize="12" fontWeight="600" fill="#2a2823">{fit(DOMAINS[g.d].name, g.w)}</text>
              {g.in.map((r) => (
                <a key={r.d.e} href={read(r.d.e)} data-tip={`${short(r.d.e)}, ${r.d.year}\n${r.d.title}\n${num(r.d.pages)} pages, ${r.d.topics[0]}${MAJOR_WORKS.has(r.d.e) ? `\n◆ ${MAJOR_WORKS.get(r.d.e)!.note}` : ''}`} aria-label={`${short(r.d.e)} ${r.d.title}`}>
                  <rect x={r.x + 0.5} y={r.y + 0.5} width={Math.max(0.5, r.w - 1)} height={Math.max(0.5, r.h - 1)} rx={Math.min(2, r.w / 4)} fill={DOMAINS[g.d].color} className="hover:opacity-70" />
                  {MAJOR_WORKS.has(r.d.e) && <path d={`M${r.x + r.w - 9} ${r.y + 3}l6 6-6 6-6-6z`} fill={LOZENGE} stroke="#fff" strokeWidth="1" pointerEvents="none" />}
                  {r.w > 44 && r.h > 26 && <text x={r.x + 5} y={r.y + 16} fontSize="11.5" fontWeight="600" fill="#131210" pointerEvents="none">{short(r.d.e)}</text>}
                </a>
              ))}
            </g>
          ))}
        </svg></Tips>
      </section>
      <section className="mb-12"><h2 className="titre mb-1 text-[22px]">Subjects by decade of writing</h2><p className="mb-3 text-sm text-ink-500">Number of works, by the date of writing. The first column takes in the works from 1725 on, the last one 1780 to 1783.</p>
        <Heat label="Works by subject and decade" rows={topics.map((t) => ({ t: t.t }))} cols={decades.map((d) => `${d}s`)} v={topics.map((t) => decades.map((_, j) => t.l.filter((w) => dec(w) === j).length))} tip={(i, j) => `${topics[i].t}, ${decades[j]}s: ${topics[i].l.filter((w) => dec(w) === j).length} works`} />
      </section>
      <section><h2 className="titre mb-1 text-[22px]">Who is named, and in which subjects</h2><p className="mb-3 text-sm text-ink-500">Number of works that name each of the 24 people named in the most works. The <a className="lien" href={`${BASE}index/`}>index</a> has the lists.</p>
        {people && <Heat label="People named by subject" rows={names.map(([n]) => ({ t: n, href: `${BASE}index/#${encodeURIComponent(n)}` }))} cols={DOMAINS.map((d) => d.name)} v={names.map(([, l]) => DOMAINS.map((_, j) => l.filter(([e]) => of.get(e) === j).length))} tip={(i, j) => `${names[i][0]} in ${DOMAINS[j].name.toLowerCase()}: ${names[i][1].filter(([e]) => of.get(e) === j).length} works`} />}
      </section>
    </>
  );
}
const fit = (s: string, w: number) => { const n = Math.floor(w / 6.6); return s.length <= n ? s : n > 5 ? `${s.slice(0, n - 1)}…` : ''; };
