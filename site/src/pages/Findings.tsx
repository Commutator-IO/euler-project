import { useMemo, useState } from 'react';
import findings from '../../data/findings.json';
import { FindingsChart, type Row } from '../components/FindingsChart.tsx';
import { Title } from '../components/Frame.tsx';
import { BASE, PROOFS, type Work, fold, read, short, useData } from '../lib/data.ts';
import { DOMAINS, domainOf } from '../lib/domains.ts';
import { Lozenge, MAJOR, major } from '../lib/major.tsx';

const KIND: Record<string, { label: string; what: string; color: string; style: string }> = {
  false: { label: 'False as stated', what: 'a statement that fails, with a counterexample', color: '#d9532f', style: 'border-alerte-200 bg-alerte-50 text-alerte-700' },
  missing: { label: 'Something missing', what: 'a term, a case or a solution left out', color: '#e0a100', style: 'border-encours-200 bg-encours-50 text-encours-700' },
  slip: { label: 'Slip', what: 'a wrong sign, number or exponent', color: '#4a6bbd', style: 'border-brand-200 bg-brand-50 text-brand-700' },
};
/** The fifth field marks a place that was only recomputed; without it the place is proved in Lean. */
const LIST = findings as [string, string, string, string, string?][];
const PROVED = LIST.filter((x) => !x[4]);
/** Where Euler was when he wrote the work; the year of publication stands in for an unknown date while he lived. */
const PERIODS = [
  { label: 'St Petersburg, to 1740', note: 'written before he left for Berlin in 1741', color: '#97afe1' },
  { label: 'Berlin, 1741–1765', note: 'written at the academy of Frederick II', color: '#4a6bbd' },
  { label: 'St Petersburg, from 1766', note: 'written after his return, when he was losing his sight', color: '#2e447f' },
  { label: 'Date of writing not known', note: 'printed after his death, with no date of writing in the Euler Archive', color: '#cbc5b5' },
];
const periodOf = (w: Work) => { const y = w.written ?? (w.year <= 1783 ? w.year : null); return !y ? 3 : y < 1741 ? 0 : y < 1766 ? 1 : 2; };

export default function Findings() {
  const works = useData<Work[]>('d/corpus.json');
  const [q, setQ] = useState(''), [big, setBig] = useState(false), [kind, setKind] = useState(''), [how, setHow] = useState(''), [only, setOnly] = useState<string | null>(null);
  const by = useMemo(() => new Map(works?.map((w) => [w.e, w])), [works]);
  const key = (a: 'd' | 'p', e: string) => { const w = by.get(e); return w ? a + (a === 'd' ? domainOf(w) : periodOf(w)) : ''; };
  const l = LIST.filter(([e, p, k, t, c]) => (!big || !!major(e, p)) && (!kind || k === kind) && (!how || (how === 'lean') === !c) && (!only || only === key('d', e) || only === key('p', e)) && fold(`${short(e)} ${t} ${by.get(e)?.title ?? ''} ${by.get(e)?.en ?? ''}`).includes(fold(q)))
    .map((x, i) => ({ x, i })).toSorted((a, b) => +!major(a.x[0], a.x[1]) - +!major(b.x[0], b.x[1]) || a.i - b.i).map(({ x }) => x);
  const right = (works ?? []).filter((w) => w.lean.length && !PROVED.some((x) => x[0] === w.e));
  // A work with several findings counts once in the first bar, under the gravest.
  const gravest = (e: string) => Object.keys(KIND).find((k) => PROVED.some((x) => x[0] === e && x[2] === k));
  const wrong = [...new Set(PROVED.map((x) => x[0]))], count = (k: string) => LIST.filter(([e]) => key(k[0] as 'd' | 'p', e) === k).length;
  const bars: Row[] = works ? [
    { title: 'Works with a proof file, by outcome', unit: 'works', parts: [...Object.entries(KIND).map(([k, v]) => ({ key: k, label: v.label, note: v.what, color: v.color, n: wrong.filter((e) => gravest(e) === k).length })), { key: 'right', label: 'No error in the part proved', note: 'no error found in what was tested, letters and signs misprinted aside', color: '#1ba86f', n: right.length, href: '#right' }] },
    { title: 'Findings, by subject', unit: 'findings', parts: DOMAINS.map((d, i) => ({ key: `d${i}`, label: d.name, note: 'by the first subject the Euler Archive gives', color: d.color, n: count(`d${i}`) })) },
    { title: 'Findings, by when Euler wrote the work', unit: 'findings', parts: PERIODS.map((p, i) => ({ ...p, key: `p${i}`, n: count(`p${i}`) })) },
  ] : [];
  const pickedName = bars.flatMap((b) => b.parts).find((p) => p.key === only)?.label;
  return (
    <>
      <Title title="Where the page goes wrong"><p>While the works were being transcribed, statements and numbers that looked doubtful were tested. These are the places where the page does not hold: {PROVED.length} are proved in Lean, and the other {LIST.length - PROVED.length} were recomputed by the assistant that found them, only a sample of these a second time.</p></Title>
      <div className="mb-8 max-w-3xl space-y-2 text-[14.5px] leading-relaxed text-ink-600">
        <p>Doubtful places were looked for, so this is no measure of how often Euler is wrong. Many of the slips are a printer’s or a calculator’s, and several were put right by Euler himself in a later paper. Whether each was already known has been searched for the four that have an <a className="lien" href={`${BASE}built/`}>article</a>; for the others, assume that somebody may have seen it before.</p>
        <p>A Lean proof is of the statement written in the file. That this is what the page says is a reading, which the link lets you check. The first bar counts the proved findings only, and a work with two of them once. Choose a segment to see its findings.</p>
      </div>
      <FindingsChart bars={bars} picked={only ?? (kind || null)} onPick={(p) => { if (p.key in KIND) { setOnly(null); setKind(kind === p.key ? '' : p.key); setHow(kind === p.key ? '' : 'lean'); } else { setKind(''); setHow(''); setOnly(only === p.key ? null : p.key); } }} />
      <p className="mb-4 flex max-w-3xl items-start gap-2 text-[14.5px] leading-relaxed text-ink-600"><span className="mt-1"><Lozenge /></span><span>A red lozenge marks the {MAJOR.size} findings of the weight of an article, listed first: three are the subject of an <a className="lien" href={`${BASE}built/`}>article</a>; for the others, whether the error is already known is still being searched. <button type="button" className="lien" onClick={() => setBig(!big)}>{big ? 'Show all findings' : 'Show only these'}</button></span></p>
      <div className="mb-4 flex flex-wrap gap-2">
        <input className="champ min-w-56 flex-1" type="search" placeholder="primes, pendulum, E445…" aria-label="Search the findings" value={q} onChange={(e) => setQ(e.target.value)} />
        <select className="champ" aria-label="Kind" value={kind} onChange={(e) => setKind(e.target.value)}><option value="">All kinds</option>{Object.entries(KIND).map(([k, v]) => <option key={k} value={k}>{v.label}: {v.what}</option>)}</select>
        <select className="champ" aria-label="How it was checked" value={how} onChange={(e) => setHow(e.target.value)}><option value="">Proved or recomputed</option><option value="lean">Proved in Lean</option><option value="checked">Recomputed only</option></select>
      </div>
      <p className="mb-4 text-sm text-ink-500" aria-live="polite">{l.length} of {LIST.length} findings{pickedName && <>, {pickedName}</>}{(only || kind || how || q || big) && <button type="button" className="lien ml-3" onClick={() => { setOnly(null); setKind(''); setHow(''); setQ(''); setBig(false); }}>Show all</button>}</p>
      <ul className="grid gap-4 md:grid-cols-2">
        {l.map(([e, p, k, t, c]) => {
          const w = by.get(e), m = major(e, p);
          return (
            <li key={e + p + t} className={`card flex flex-col p-5 ${m ? 'ring-1 ring-alerte-200' : ''}`}>
              <p className="mb-2 flex items-center gap-2 text-[12.5px] text-ink-500">{m && <span title={m.note}><Lozenge /></span>}<b className="text-sm text-brand-700">{short(e)}</b>{w && <span>{w.year} · {DOMAINS[domainOf(w)].name}</span>}<span className={`ml-auto whitespace-nowrap rounded-full border px-2 text-[11.5px] font-medium ${KIND[k].style}`}>{KIND[k].label}</span></p>
              <p className="flex-1 text-[15px] leading-relaxed">{t}</p>
              {m && <p className="mt-2 text-[13px] text-alerte-700">{m.hexagon ? <a className="lien" href={`https://hexagonmath.org/${m.hexagon}`}>Article: {m.note} ↗</a> : <>Candidate for an article: {m.note}</>}</p>}
              <p className="mt-2 truncate font-serif text-[13.5px] italic text-ink-500" title={w?.title}>{w?.title}</p>
              <p className="mt-2 flex gap-4 text-sm"><a className="lien" href={read(e, p)}>{p ? `Read p. ${p}` : 'Read the work'}</a>{c ? <span className="text-ink-500">Recomputed, no proof yet</span> : w?.lean.map((f) => <a key={f} className="lien" href={`${PROOFS}/blob/main/${f}`}>Lean proof ↗</a>)}</p>
            </li>
          );
        })}
      </ul>
      {!l.length && <p className="text-sm text-ink-500">Nothing with these words.</p>}
      {right.length > 0 && <section id="right" className="mt-12 scroll-mt-20"><h2 className="titre mb-2 text-[22px]">No error in the part proved</h2><p className="mb-3 max-w-3xl text-[14.5px] text-ink-600">The other {right.length} works with a proof file, where no error was found in what was tested, a few misprinted letters and signs aside. Some have a recomputed finding on another page.</p>
        <ul className="card divide-y divide-ink-100">{right.map((w) => <li key={w.e} className="flex gap-3 px-4 py-2 text-sm"><a className="lien tabular w-12" href={read(w.e)}>{short(w.e)}</a><span className="min-w-0 flex-1 truncate">{w.en ?? w.title}</span><a className="lien" href={`${PROOFS}/blob/main/${w.lean[0]}`}>Lean ↗</a></li>)}</ul></section>}
    </>
  );
}
