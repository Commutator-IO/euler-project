import { useEffect, useMemo, useState } from 'react';
import { More, Title } from '../components/Frame.tsx';
import { num, partOf, read, short, useData } from '../lib/data.ts';
import { Tex } from '../lib/math.tsx';

export default function Formulas() {
  const topics = useData<{ t: string; s: string; n: number }[]>('d/formulas.json');
  const [s, setS] = useState(() => location.hash.slice(1) || 'infinite-series'), [q, setQ] = useState(''), [n, setN] = useState(24), [seed, setSeed] = useState(1);
  const list = useData<[string, string, string][]>(topics ? `d/formulas/${s}.json` : null);
  useEffect(() => { setN(24); }, [s, q, seed]);
  // Without a search, a sample spread over the subject; with one, in the order of the works.
  const l = useMemo(() => {
    if (!list) return [];
    if (q.trim()) return list.filter((x) => q.trim().split(/\s+/).every((w) => (/^e\d+$/i.test(w) ? short(partOf(x[0])).toLowerCase() === w.toLowerCase() : x[2].includes(w))));
    let r = seed * 2654435761; const a = [...list];
    for (let i = a.length - 1; i > 0; i--) { r = (Math.imul(r, 1664525) + 1013904223) >>> 0; const j = r % (i + 1); [a[i], a[j]] = [a[j], a[i]]; }
    return a;
  }, [list, q, seed]);
  return (
    <>
      <Title title="The formulas"><p>The displayed formulas of the works, as they are printed: <i>aa</i> for a square, <i>l</i> for the logarithm, <i>sin.</i> with its full stop. Formulas set within a sentence, and those too long for a card, are left out.</p></Title>
      <div className="mb-3 flex flex-wrap gap-2">
        <select className="champ" aria-label="Subject" value={s} onChange={(e) => { setS(e.target.value); history.replaceState(null, '', `#${e.target.value}`); }}>{topics?.map((t) => <option key={t.s} value={t.s}>{t.t} ({num(t.n)})</option>)}</select>
        <input className="champ min-w-56 flex-1 font-mono" type="search" placeholder="LaTeX or a number: \int, \pi, 1-x^4, E41" aria-label="Search the formulas" value={q} onChange={(e) => setQ(e.target.value)} />
        {!q.trim() && <button type="button" className="bouton" onClick={() => setSeed(seed + 1)}>Others at random</button>}
      </div>
      <p className="mb-2 text-sm text-ink-500">{list ? `${num(l.length)} formulas` : 'Loading…'}</p>
      <ul className="grid gap-4 md:grid-cols-2">{l.slice(0, n).map((x, i) => <li key={`${x[0]}-${i}-${x[2]}`} className="card flex flex-col justify-between p-4"><Tex x={x[2]} /><p className="mt-1 text-right text-[13px]"><a className="lien" href={read(partOf(x[0]), x[1])}>{short(partOf(x[0]))}, p. {x[1]}</a></p></li>)}</ul>
      <More shown={n} total={l.length} more={() => setN(n + 48)} />
    </>
  );
}
