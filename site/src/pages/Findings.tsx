import { useMemo, useState } from 'react';
import findings from '../../data/findings.json';
import { Stat, Title } from '../components/Frame.tsx';
import { BASE, PROOFS, type Work, fold, read, short, useData } from '../lib/data.ts';
import { DOMAINS, domainOf } from '../lib/domains.ts';

const KIND: Record<string, { label: string; what: string; style: string }> = {
  false: { label: 'False as stated', what: 'a statement that fails, with a counterexample', style: 'border-alerte-200 bg-alerte-50 text-alerte-700' },
  missing: { label: 'Something missing', what: 'a term, a case or a solution left out', style: 'border-encours-200 bg-encours-50 text-encours-700' },
  slip: { label: 'Slip', what: 'a wrong sign, number or exponent', style: 'border-brand-200 bg-brand-50 text-brand-700' },
};
const LIST = findings as [string, string, string, string, string?][];

export default function Findings() {
  const works = useData<Work[]>('d/corpus.json');
  const [q, setQ] = useState(''), [kind, setKind] = useState(''), [how, setHow] = useState('');
  const by = useMemo(() => new Map(works?.map((w) => [w.e, w])), [works]);
  const l = LIST.filter(([e, , k, t, c]) => (!kind || k === kind) && (!how || (how === 'lean') === !c) && fold(`${short(e)} ${t} ${by.get(e)?.title ?? ''} ${by.get(e)?.en ?? ''}`).includes(fold(q)));
  const right = (works ?? []).filter((w) => w.lean.length && !LIST.some((x) => x[0] === w.e && !x[4]));
  return (
    <>
      <Title title="Where the page goes wrong"><p>While the works were being transcribed, statements and numbers that looked doubtful were tested. These are the places where the page does not hold. {LIST.filter((x) => !x[4]).length} of them are proved in Lean; the other {LIST.filter((x) => x[4]).length} were recomputed by the assistant that found them, and only a sample of these was computed a second time.</p></Title>
      <div className="mb-6 flex flex-wrap gap-x-9 gap-y-3">{Object.entries(KIND).map(([k, v]) => <Stat key={k} n={String(LIST.filter((x) => x[2] === k).length)}>{v.label.toLowerCase()}</Stat>)}</div>
      <div className="mb-8 max-w-3xl space-y-2 text-[14.5px] leading-relaxed text-ink-600">
        <p>Doubtful places were looked for, so this is no measure of how often Euler is wrong. Many of the slips are a printer’s or a calculator’s, and several were put right by Euler himself in a later paper. Whether each was already known has been searched for the four that have an <a className="lien" href={`${BASE}built/`}>article</a>; for the others, assume that somebody may have seen it before.</p>
        <p>A Lean proof is of the statement written in the file. That this is what the page says is a reading, which the link lets you check.</p>
      </div>
      <div className="mb-4 flex flex-wrap gap-2">
        <input className="champ min-w-56 flex-1" type="search" placeholder="primes, pendulum, E445…" aria-label="Search the findings" value={q} onChange={(e) => setQ(e.target.value)} />
        <select className="champ" aria-label="Kind" value={kind} onChange={(e) => setKind(e.target.value)}><option value="">All kinds</option>{Object.entries(KIND).map(([k, v]) => <option key={k} value={k}>{v.label}: {v.what}</option>)}</select>
        <select className="champ" aria-label="How it was checked" value={how} onChange={(e) => setHow(e.target.value)}><option value="">Proved or recomputed</option><option value="lean">Proved in Lean</option><option value="checked">Recomputed only</option></select>
      </div>
      <ul className="grid gap-4 md:grid-cols-2">
        {l.map(([e, p, k, t, c]) => {
          const w = by.get(e);
          return (
            <li key={e + p + t} className="card flex flex-col p-5">
              <p className="mb-2 flex items-center gap-2 text-[12.5px] text-ink-500"><b className="text-sm text-brand-700">{short(e)}</b>{w && <span>{w.year} · {DOMAINS[domainOf(w)].name}</span>}<span className={`ml-auto whitespace-nowrap rounded-full border px-2 text-[11.5px] font-medium ${KIND[k].style}`}>{KIND[k].label}</span></p>
              <p className="flex-1 text-[15px] leading-relaxed">{t}</p>
              <p className="mt-2 truncate font-serif text-[13.5px] italic text-ink-500" title={w?.title}>{w?.title}</p>
              <p className="mt-2 flex gap-4 text-sm"><a className="lien" href={read(e, p)}>{p ? `Read p. ${p}` : 'Read the work'}</a>{c ? <span className="text-ink-500">Recomputed, no proof yet</span> : w?.lean.map((f) => <a key={f} className="lien" href={`${PROOFS}/blob/main/${f}`}>Lean proof ↗</a>)}</p>
            </li>
          );
        })}
      </ul>
      {!l.length && <p className="text-sm text-ink-500">Nothing with these words.</p>}
      {right.length > 0 && <section className="mt-12"><h2 className="titre mb-2 text-[22px]">Proved as the page has it</h2><p className="mb-3 max-w-3xl text-[14.5px] text-ink-600">The other {right.length} works with a proof file, where no error was found in what was tested.</p>
        <ul className="card divide-y divide-ink-100">{right.map((w) => <li key={w.e} className="flex gap-3 px-4 py-2 text-sm"><a className="lien tabular w-12" href={read(w.e)}>{short(w.e)}</a><span className="min-w-0 flex-1 truncate">{w.en ?? w.title}</span><a className="lien" href={`${PROOFS}/blob/main/${w.lean[0]}`}>Lean ↗</a></li>)}</ul></section>}
    </>
  );
}
