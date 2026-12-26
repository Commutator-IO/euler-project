import { useMemo, useState } from 'react';
import { More, Stat, Tips, Title } from '../components/Frame.tsx';
import { type Work, fold, num, partOf, read, short, useData } from '../lib/data.ts';
import { language } from '../lib/domains.ts';
import { Html } from '../lib/math.tsx';

export default function Print() {
  const works = useData<Work[]>('d/corpus.json'), notes = useData<[string, string, string][]>('d/notes.json');
  const [q, setQ] = useState(''), [n, setN] = useState(30), [key, setKey] = useState<'sic' | 'unc' | 'sup' | 'ill'>('sic');
  const plain = useMemo(() => notes?.map((x) => fold(`${short(partOf(x[0]))} ${x[2].replace(/<[^>]+>/g, ' ')}`)), [notes]);
  const found = useMemo(() => { const w = fold(q).split(/\s+/).filter(Boolean); return (notes ?? []).filter((_, i) => w.every((x) => plain![i].includes(x))); }, [notes, plain, q]);
  if (!works) return <p className="text-sm text-ink-500">Loading…</p>;
  const sum = (k: 'sic' | 'unc' | 'sup' | 'ill' | 'words' | 'notes' | 'pages') => works.reduce((s, w) => s + w[k], 0);
  const langs = new Map<string, { w: number; p: number; words: number }>();
  for (const w of works) { const l = language(w), o = langs.get(l) ?? { w: 0, p: 0, words: 0 }; o.w++; o.p += w.pages; o.words += w.words; langs.set(l, o); }
  const ls = [...langs].sort((a, b) => b[1].p - a[1].p), max = ls[0][1].p;
  const top = [...works].filter((w) => w.pages >= 5 && w[key]).sort((a, b) => b[key] / b.pages - a[key] / a.pages).slice(0, 12);
  const LABEL = { sic: 'Misprints', unc: 'Doubtful readings', sup: 'Letters supplied', ill: 'Illegible places' };
  return (
    <>
      <Title title="What the pages look like"><p>A printed book has no handwriting to decipher. What it has is misprints, broken type, faint scans and three languages. The transcriptions mark them all, and this page adds them up.</p></Title>
      <div className="mb-10 flex flex-wrap gap-x-9 gap-y-3"><Stat n={num(sum('sic'))}>misprints kept and marked</Stat><Stat n={num(sum('unc'))}>doubtful readings</Stat><Stat n={num(sum('sup'))}>places supplied</Stat><Stat n={num(sum('ill'))}>illegible</Stat><Stat n={num(sum('notes'))}>notes</Stat></div>
      <section className="mb-12"><h2 className="titre mb-3 text-[22px]">Languages</h2>
        <Tips className="card grid gap-2 p-5">{ls.map(([l, o]) => <div key={l} data-tip={`${l}: ${num(o.w)} works, ${num(o.p)} pages, ${num(o.words)} words`} className="grid grid-cols-[6rem_1fr_9rem] items-center gap-3 text-sm"><span>{l}</span><span className="h-4 rounded-r" style={{ width: `${Math.max(0.3, (100 * o.p) / max)}%`, background: '#257de0' }} /><span className="tabular text-right text-ink-500">{num(o.p)} pages</span></div>)}</Tips>
        <p className="mt-2 text-[13px] text-ink-500">A work in several languages is counted under the first one the Euler Archive gives.</p>
      </section>
      <section className="mb-12"><div className="mb-3 flex flex-wrap items-center gap-3"><h2 className="titre text-[22px]">Works with the most, for their length</h2>
        <select className="champ ml-auto" aria-label="What to count" value={key} onChange={(e) => setKey(e.target.value as typeof key)}>{Object.entries(LABEL).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select></div>
        <ul className="card divide-y divide-ink-100">{top.map((w) => <li key={w.e} className="grid grid-cols-[3.4rem_1fr_auto] gap-3 px-4 py-2 text-sm"><a className="lien tabular" href={read(w.e)}>{short(w.e)}</a><span className="min-w-0 truncate font-serif text-[15.5px]" title={w.title}>{w.title}</span><span className="tabular whitespace-nowrap text-ink-500">{num(w[key])} in {num(w.pages)} pages</span></li>)}</ul>
        <p className="mt-2 max-w-3xl text-[13px] text-ink-500">A high count can come from a careless printer, from a bad scan or from a more exacting reading: the passes were not all made in the same way.</p>
      </section>
      <section><h2 className="titre mb-3 text-[22px]">The notes of the transcription</h2>
        <input className="champ mb-3 w-full" type="search" placeholder="misprint, sign, table, should be, E47…" aria-label="Search the notes" value={q} onChange={(e) => { setQ(e.target.value); setN(30); }} />
        <p className="mb-2 text-sm text-ink-500">{notes ? `${num(found.length)} notes` : 'Loading the notes…'}</p>
        <ul className="card divide-y divide-ink-100">{found.slice(0, n).map((x, i) => <li key={`${x[0]}-${i}-${q}`} className="grid grid-cols-[7.5rem_1fr] gap-3 px-4 py-2.5 text-sm max-sm:grid-cols-1"><a className="lien tabular" href={read(partOf(x[0]), x[1])}>{short(partOf(x[0]))}, p. {x[1]}</a><Html h={x[2]} className="min-w-0 overflow-x-auto leading-relaxed text-ink-700" /></li>)}</ul>
        <More shown={n} total={found.length} more={() => setN(n + 60)} />
      </section>
    </>
  );
}
