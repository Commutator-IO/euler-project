import { useMemo, useState } from 'react';
import { Title } from '../components/Frame.tsx';
import { type Work, fold, num, read, short, useData } from '../lib/data.ts';

export default function Names() {
  const people = useData<Record<string, [string, number][]>>('d/people.json'), works = useData<Work[]>('d/corpus.json');
  const [q, setQ] = useState(''), [sort, setSort] = useState('works'), [open, setOpen] = useState<string | null>(() => decodeURIComponent(location.hash.slice(1)) || null);
  const by = useMemo(() => new Map(works?.map((w) => [w.e, w])), [works]);
  const rows = useMemo(() => Object.entries(people ?? {}).map(([n, l]) => ({ n, l, k: l.reduce((s, x) => s + x[1], 0) })).filter((r) => fold(r.n).includes(fold(q)))
    .sort((a, b) => (sort === 'works' ? b.l.length - a.l.length : sort === 'k' ? b.k - a.k : a.n.localeCompare(b.n))), [people, q, sort]);
  const max = Math.max(1, ...rows.map((r) => r.l.length));
  return (
    <>
      <Title title="Who Euler names"><p>The mathematicians, astronomers and natural philosophers named in the text of the works, found by their Latin, French and German names in every inflection. The notes of the transcription are left out.</p></Title>
      <p className="mb-6 max-w-3xl text-sm leading-relaxed text-ink-600">The count is made by a program from the spelling. The five Bernoullis cannot be told apart by it and are counted together. A name that is also a common word, or one spelled in an unusual way, can be missed; people outside this list of {num(Object.keys(people ?? {}).length)} are not looked for.</p>
      <div className="mb-4 flex flex-wrap gap-2">
        <input className="champ min-w-56 flex-1" type="search" placeholder="A name" aria-label="A name" value={q} onChange={(e) => setQ(e.target.value)} />
        <select className="champ" aria-label="Order" value={sort} onChange={(e) => setSort(e.target.value)}><option value="works">By number of works</option><option value="k">By number of mentions</option><option value="az">By name</option></select>
      </div>
      <ul className="card divide-y divide-ink-100">
        {rows.map((r) => (
          <li key={r.n}>
            <button type="button" aria-expanded={open === r.n} onClick={() => { const o = open === r.n ? null : r.n; setOpen(o); history.replaceState(null, '', o ? `#${encodeURIComponent(o)}` : location.pathname); }} className="grid w-full cursor-pointer grid-cols-[11rem_1fr_auto] items-center gap-3 px-4 py-2.5 text-left hover:bg-brand-50/60 max-sm:grid-cols-[1fr_auto]">
              <span className="font-serif text-[17px]">{r.n}</span>
              <span className="h-2 rounded-r bg-brand-400 max-sm:hidden" style={{ width: `${(100 * r.l.length) / max}%` }} />
              <span className="tabular text-sm text-ink-500">{num(r.l.length)} {r.l.length === 1 ? 'work' : 'works'}, {num(r.k)} mentions</span>
            </button>
            {open === r.n && (
              <ul className="grid gap-x-6 gap-y-1 bg-ink-50 px-4 py-3 text-sm sm:grid-cols-2">
                {[...r.l].sort((a, b) => b[1] - a[1]).map(([e, k]) => <li key={e} className="flex gap-2"><a className="lien tabular shrink-0" href={read(e)}>{short(e)}</a><span className="min-w-0 flex-1 truncate" title={by.get(e)?.title}>{by.get(e)?.en ?? by.get(e)?.title}</span><span className="tabular text-ink-500">{k}</span></li>)}
              </ul>
            )}
          </li>
        ))}
      </ul>
    </>
  );
}
