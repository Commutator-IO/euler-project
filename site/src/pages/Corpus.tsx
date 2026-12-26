import { useCallback, useEffect, useMemo, useState } from 'react';
import { More, Stat, Title } from '../components/Frame.tsx';
import { Reader } from '../components/Reader.tsx';
import { type Work, fold, num, short, useData } from '../lib/data.ts';
import { DOMAINS, domainOf, language } from '../lib/domains.ts';

const at = () => { const q = new URLSearchParams(location.search); const e = q.get('e')?.match(/^E?0*(\d+)$/i)?.[1]; return { n: e ? Number(e) : null, p: q.get('p'), en: q.get('v') === 'en' }; };

export default function Corpus() {
  const works = useData<Work[]>('d/corpus.json');
  const [open, setOpen] = useState(at);
  const [q, setQ] = useState(''), [dom, setDom] = useState(-1), [lang, setLang] = useState(''), [only, setOnly] = useState(''), [sort, setSort] = useState('n'), [shown, setShown] = useState(60);
  useEffect(() => { const f = () => setOpen(at()); addEventListener('popstate', f); return () => removeEventListener('popstate', f); }, []);

  const keys = useMemo(() => new Map(works?.map((w) => [w.e, fold(`${short(w.e)} ${w.title} ${w.en ?? ''} ${w.source} ${w.year} ${w.topics.join(' ')}`)])), [works]);
  const list = useMemo(() => {
    const words = fold(q).split(/\s+/).filter(Boolean);
    const l = (works ?? []).filter((w) => words.every((x) => (/^e\d+$/.test(x) ? fold(short(w.e)) === x : keys.get(w.e)!.includes(x))) && (dom < 0 || domainOf(w) === dom) && (!lang || language(w) === lang)
      && (!only || (only === 'lean' ? w.lean.length > 0 : only === 'en' ? w.parts.some((p) => p.tr) : only === 'scan' ? w.scan.k !== 'ea' && w.scan.k !== 'link' : w.parts.length > 1)));
    const by: Record<string, (a: Work, b: Work) => number> = { n: (a, b) => a.n - b.n, written: (a, b) => (a.written ?? 9999) - (b.written ?? 9999) || a.n - b.n, long: (a, b) => b.pages - a.pages, short: (a, b) => a.pages - b.pages };
    return l.sort(by[sort]);
  }, [works, keys, q, dom, lang, only, sort]);
  useEffect(() => setShown(60), [q, dom, lang, only, sort]);

  const work = works?.find((w) => w.n === open.n) ?? null;
  const show = (e: React.MouseEvent, w: Work) => { if (e.metaKey || e.ctrlKey || e.shiftKey) return; e.preventDefault(); history.pushState(null, '', `?e=${w.n}`); setOpen({ n: w.n, p: null, en: only === 'en' }); };
  const close = useCallback(() => { history.pushState(null, '', location.pathname); setOpen({ n: null, p: null, en: false }); }, []);
  const turn = useCallback((p: string, en: boolean) => { if (open.n) history.replaceState(null, '', `?e=${open.n}&p=${encodeURIComponent(p)}${en ? '&v=en' : ''}`); }, [open.n]);
  useEffect(() => { if (!work) return; const t = document.title; document.title = `${short(work.e)} — ${work.title}`; return () => { document.title = t; }; }, [work]);

  const sum = (k: 'pages' | 'displays' | 'inline') => works?.reduce((n, w) => n + w[k], 0) ?? 0;
  const langs = useMemo(() => [...new Set(works?.map(language))].sort(), [works]);
  return (
    <>
      <Title over="Leonhard Euler, 1707–1783" title="The works of Euler, transcribed from their first printings">
        <p>Euler’s papers and books were printed between 1726 and the nineteenth century, most of them in Latin, and most have been read since only by specialists. Here is their text, with the mathematics set as they print it, and beside it the scan of the same page, so that every reading can be checked.</p>
      </Title>
      {works && (
        <div className="mb-8 flex flex-wrap gap-x-9 gap-y-3">
          <Stat n={num(works.length)}>works of the 866 Eneström lists</Stat><Stat n={num(sum('pages'))}>printed pages</Stat><Stat n={num(sum('displays') + sum('inline'))}>formulas</Stat><Stat n={num(works.filter((w) => w.lean.length).length)}>works checked in part in Lean</Stat>
        </div>
      )}
      <section className="mb-10 max-w-4xl rounded-[var(--radius-card)] border border-encours-200 bg-encours-50 px-6 py-5 text-[14.5px] leading-relaxed text-ink-700">
        <p className="mb-1.5 text-xs font-semibold uppercase tracking-widest text-encours-700">How the text was made</p>
        <p>The transcriptions were made in December 2026 by <b>Claude</b>, a language model, from images of the pages; the header of each file says which scan was read and what was checked. <b>Only a few pages have been compared with the scan by a person.</b> They are a way into the works and to their formulas. For a reference text use the <i>Opera Omnia</i>.</p>
        <p className="mt-2">Spelling and misprints are kept. <span className="sic">Underlined</span>: a misprint of the original. <span className="unc">On yellow</span>: a doubtful reading. <span className="sup">Green</span>: supplied. Numbers in blue call the notes.</p>
        <p className="mt-2">Some works also have an <b>English version in modern notation</b>, translated by the same model from the transcription, page by page. Where a work is formalised, <b>Lean</b> lists what is proved of each page, with a link to the line of the proof.</p>
      </section>

      <div className="mb-4 flex flex-wrap items-center gap-2">
        <input className="champ min-w-60 flex-1" type="search" placeholder="E26, partitio numerorum, 1748, Berlin…" aria-label="Search the works" value={q} onChange={(e) => setQ(e.target.value)} />
        <select className="champ max-w-full" aria-label="Subject" value={dom} onChange={(e) => setDom(Number(e.target.value))}><option value={-1}>All subjects</option>{DOMAINS.map((d, i) => <option key={d.name} value={i}>{d.name}</option>)}</select>
        <select className="champ max-w-full" aria-label="Language" value={lang} onChange={(e) => setLang(e.target.value)}><option value="">All languages</option>{langs.map((l) => <option key={l}>{l}</option>)}</select>
        <select className="champ max-w-full" aria-label="Only" value={only} onChange={(e) => setOnly(e.target.value)}><option value="">Everything</option><option value="en">With an English version</option><option value="lean">With Lean proofs</option><option value="book">Books, in parts</option><option value="scan">Scan of a library</option></select>
        <select className="champ max-w-full" aria-label="Order" value={sort} onChange={(e) => setSort(e.target.value)}><option value="n">By Eneström number</option><option value="written">By date of writing</option><option value="long">Longest first</option><option value="short">Shortest first</option></select>
      </div>
      <p className="mb-2 text-sm text-ink-500">{works ? `${num(list.length)} ${list.length === 1 ? 'work' : 'works'}` : 'Loading…'}</p>
      <ul className="card divide-y divide-ink-100">
        {list.slice(0, shown).map((w) => (
          <li key={w.e}>
            <a href={`?e=${w.n}`} onClick={(e) => show(e, w)} className="grid grid-cols-[3rem_minmax(0,1fr)] gap-x-3 px-4 py-3 hover:bg-brand-50/60 sm:grid-cols-[3.6rem_minmax(0,1fr)_auto]">
              <span className="tabular pt-0.5 text-sm font-semibold text-brand-700">{short(w.e)}</span>
              <span className="min-w-0">
                <span className="block font-serif text-[16.5px] leading-snug [overflow-wrap:anywhere]">{w.title}</span>
                {w.en && <span className="block text-[13.5px] text-ink-600">{w.en}</span>}
                <span className="block text-[12.5px] text-ink-500">{w.source}</span>
              </span>
              <span className="col-start-2 flex flex-wrap items-center gap-x-2 text-[12.5px] text-ink-500 sm:col-start-3 sm:flex-col sm:items-end sm:gap-0.5">
                <span className="tabular whitespace-nowrap">{w.written && w.written !== w.year ? `${w.written}, printed ${w.year}` : w.year} · {num(w.pages)} p.</span>
                <span className="flex items-center gap-1.5 whitespace-nowrap"><i className="size-2 rounded-full" style={{ background: DOMAINS[domainOf(w)].color }} />{w.topics[0]}</span>
                {w.lean.length > 0 && <span className="rounded-full border border-relu-200 bg-relu-50 px-2 text-[11.5px] font-medium text-relu-700">Lean{w.proofs > 0 && ` · ${w.proofs}`}</span>}
                {w.parts.some((p) => p.tr) && <span className="rounded-full border border-brand-200 bg-brand-50 px-2 text-[11.5px] font-medium text-brand-700">English</span>}
              </span>
            </a>
          </li>
        ))}
        {works && !list.length && <li className="px-4 py-8 text-center text-sm text-ink-500">Nothing with these words. The search reads titles, journals, years and subjects, not the text of the works.</li>}
      </ul>
      <More shown={shown} total={list.length} more={() => setShown((n) => n + 120)} />
      {open.n != null && works && !work && <p className="mt-6 text-sm text-ink-600">E{open.n} is not transcribed.</p>}
      {work && <Reader key={work.e} work={work} page={open.p} english={open.en} onClose={close} onPage={turn} />}
    </>
  );
}
