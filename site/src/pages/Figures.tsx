import { useMemo, useState } from 'react';
import { More, Title } from '../components/Frame.tsx';
import { type Work, fold, num, read, short, useData } from '../lib/data.ts';
import { DOMAINS, domainOf } from '../lib/domains.ts';
import { Html } from '../lib/math.tsx';

export default function Figures() {
  const figs = useData<[string, string, string, string][]>('d/figures.json'), works = useData<Work[]>('d/corpus.json');
  const [q, setQ] = useState(''), [dom, setDom] = useState(-1), [n, setN] = useState(40);
  const by = useMemo(() => new Map(works?.map((w) => [w.e, w])), [works]);
  const l = useMemo(() => { const w = fold(q).split(/\s+/).filter(Boolean); return (figs ?? []).filter((f) => { const o = by.get(f[0]); return o && (dom < 0 || domainOf(o) === dom) && w.every((x) => fold(`${short(f[0])} ${f[3].replace(/<[^>]+>/g, ' ')}`).includes(x)); }); }, [figs, by, q, dom]);
  return (
    <>
      <Title title="The figures"><p>Euler’s figures stand on folded plates at the end of the volumes, away from the text that uses them. The transcriptions do not redraw them: they say in a few words what each one shows, at the place where the text needs it.</p></Title>
      <div className="mb-3 flex flex-wrap gap-2">
        <input className="champ min-w-56 flex-1" type="search" placeholder="ellipse, lens, pendulum, wheel, Tab. II…" aria-label="Search the figures" value={q} onChange={(e) => { setQ(e.target.value); setN(40); }} />
        <select className="champ" aria-label="Subject" value={dom} onChange={(e) => { setDom(Number(e.target.value)); setN(40); }}><option value={-1}>All subjects</option>{DOMAINS.map((d, i) => <option key={d.name} value={i}>{d.name}</option>)}</select>
      </div>
      <p className="mb-2 text-sm text-ink-500">{figs && works ? `${num(l.length)} figures and plates` : 'Loading…'}</p>
      <ul className="grid gap-4 md:grid-cols-2">{l.slice(0, n).map((f, i) => <li key={`${f[1]}-${f[2]}-${i}-${q}`} className="card p-4"><p className="mb-1.5 flex gap-2 text-sm"><a className="lien shrink-0" href={read(f[0], f[2])}>{short(f[0])}, p. {f[2]}</a><span className="min-w-0 truncate text-ink-500">{by.get(f[0])?.en ?? by.get(f[0])?.title}</span></p><Html h={f[3]} className="text-[14.5px] leading-relaxed text-ink-700" /></li>)}</ul>
      <More shown={n} total={l.length} more={() => setN(n + 80)} />
    </>
  );
}
