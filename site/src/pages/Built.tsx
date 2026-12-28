import articles from '../../data/articles.json';
import city from '../../data/city.json';
import lean from '../../data/lean.json';
import { useEffect, useRef, useState } from 'react';
import { open } from '../components/Facsimile.tsx';
import { BASE, PROOFS, num, read, short } from '../lib/data.ts';

type File = { path: string; e: string | null };
type Article = { e: string[]; title: string; what: string; hexagon?: string; draft?: string; next?: string; lean?: string; stars?: number };
const FILES = (lean.files as unknown as File[]).filter((f) => f.path !== 'Euler/Attr.lean');
const MAP = '/built/map/index.html';

export default function Built() {
  useEffect(() => { const id = decodeURIComponent(location.hash.slice(1)); if (id) document.getElementById(id)?.scrollIntoView(); }, []);
  const works = new Set(FILES.map((f) => f.e).filter(Boolean)).size;
  return (
    <>
      <header className="max-w-[46em]"><h1 className="titre text-[34px] leading-tight sm:text-[40px]">Built with Lean</h1><p className="mt-3 text-[17px] leading-relaxed text-ink-700">Lean proofs of statements from Euler’s pages, built on Mathlib and Lean Pool.</p></header>
      <section id="proofs" className="mb-14 mt-8 grid scroll-mt-20 items-start gap-6 border-t border-ink-200 pt-8 md:grid-cols-[minmax(0,5fr)_minmax(0,7fr)]">
        <a href={`${MAP}?layout=city&links=1`} aria-label="See the code as a city"><img src="/built/city.webp" width={1048} height={545} className="h-auto w-full rounded-lg border border-ink-200" alt="The declarations of Euler Archives Proofs as a city, between the modules of Mathlib they use and those of Lean Pool they use or gave" /></a>
        <div>
          <H2 id="proofs" className="titre text-[24px] leading-snug">Euler Archives Proofs</H2>
          <p className="mt-3 text-[15.5px] leading-relaxed text-ink-800">Statements from {works} works of Euler, proved in Lean 4 against Mathlib. Each file says what the page states, what is proved and where the two differ. No proof is left unfinished.</p>
          <p className="mt-3 text-[13px] leading-relaxed text-ink-500">About {num(Math.round(city.lines / 1000) * 1000)} lines of Lean in {city.files} files, with {num(city.decls)} declarations, drawing on {city.mathlib} modules of Mathlib and {city.uses} of Lean Pool, which has taken {city.given} others from these proofs.</p>
          <p className="mt-3 flex flex-wrap gap-x-5 gap-y-1 text-[13.5px]"><a className="lien" href={`${MAP}?layout=city&links=1`}>See it in the city →</a><a className="lien" href={MAP}>Browse the treemap →</a><a className="lien" href={PROOFS}>Lean code ↗</a></p>
        </div>
      </section>
      <Group id="articles" title="Articles on one work" l={articles.articles} />
      <Group id="surveys" title="Surveys of the corpus" l={articles.surveys} />
      <Group id="beyond" title="Beyond Euler’s works" l={articles.geometry} />
      <section id="lean-pool" className="scroll-mt-20"><H2 id="lean-pool" className="titre mb-1 text-[24px]">Given to Lean Pool</H2><p className="mb-3 max-w-3xl text-[14.5px] text-ink-600">General results first proved for a page of Euler, then moved to <a className="lien" href="https://github.com/LeanPool/lean-pool">Lean Pool</a>, a shared library, where others can use them.</p>
        <ul className="card divide-y divide-ink-100">{articles.pool.map((p) => <li key={p.n} className="grid gap-x-4 gap-y-1 px-4 py-3 text-sm sm:grid-cols-[1fr_auto_auto]"><span>{p.title}</span><span className="text-ink-500">from <a className="lien" href={read(p.e)}>{short(p.e)}</a></span><a className="lien" href={`https://github.com/LeanPool/lean-pool/pull/${p.n}`}>merged ↗</a></li>)}</ul>
      </section>
    </>
  );
}

function Group({ id, title, l }: { id: string; title: string; l: Article[] }) {
  return (
    <section id={id} className="mb-12 scroll-mt-20"><H2 id={id} className="titre mb-3 text-[24px]">{title}</H2>
      <ul className="grid gap-4 md:grid-cols-2">{l.toSorted((x, y) => (y.stars ?? 0) - (x.stars ?? 0)).map((a) => (
        <li key={a.title} className="card flex flex-col p-5">
          <div className="flex flex-1 gap-4"><div className="min-w-0 flex-1"><p className="titre text-[18px] leading-snug">{a.title}</p>{a.stars && <p className="mt-1 text-[15px] tracking-wider text-encours-600" aria-label={`${a.stars} of 3 stars`} title="Our estimate of its interest">{'★'.repeat(a.stars)}<span className="text-ink-200">{'★'.repeat(3 - a.stars)}</span></p>}<p className="mt-2 text-[14.5px] leading-relaxed text-ink-600">{a.what}</p></div>
            {a.draft && <Preview url={paper(a.draft)} title={a.title} />}</div>
          <p className="mt-3 flex flex-wrap gap-2 text-[13px]">{a.hexagon ? <a className="rounded-full border border-brand-200 bg-brand-50 px-3 py-0.5 font-medium text-brand-700 hover:border-brand-400" href={`https://hexagonmath.org/${a.hexagon}`}>Hexagon {a.hexagon} ↗</a>
              : <a className="rounded-full border border-dashed border-ink-300 px-3 py-0.5 font-medium text-ink-700 hover:border-brand-400" href={`https://github.com/Commutator-IO/euler-project/blob/main/${a.draft}`}>Draft, not submitted ↗</a>}
            {a.draft && <a className="rounded-full border border-ink-200 px-3 py-0.5 font-medium text-ink-700 hover:border-brand-400" href={paper(a.draft)} target="_blank" rel="noreferrer">PDF ↗</a>}
            {a.next && <a className="rounded-full border border-dashed border-ink-300 px-3 py-0.5 font-medium text-ink-700 hover:border-brand-400" href={paper(a.next)} target="_blank" rel="noreferrer" title="Not yet submitted to Hexagon">Next version, PDF ↗</a>}
            {a.lean && <a className="rounded-full border border-relu-200 bg-relu-50 px-3 py-0.5 font-medium text-relu-700" href={a.lean}>{a.lean.includes('/pull/') ? 'Lean, under review ↗' : 'Lean Pool ↗'}</a>}
            {a.e.map((e) => <a key={e} className="rounded-full border border-ink-200 px-3 py-0.5 font-medium text-ink-700 hover:border-brand-400" href={read(e)}>Read {short(e)}</a>)}
            {a.e.map((e) => FILES.find((f) => f.e === e)).filter((f) => !!f).map((f) => <a key={f.path} className="rounded-full border border-relu-200 bg-relu-50 px-3 py-0.5 font-medium text-relu-700" href={`${PROOFS}/blob/main/${f.path}`}>Lean ↗</a>)}</p>
        </li>))}</ul>
      <p className="mt-2 text-[13px] text-ink-500">Stars give our estimate of each article’s interest, from ★ to ★★★: what it adds that is new or solid, not how finished it is. Written with a language model under the direction of Michel Hua, who is named as the author responsible; none has been reviewed by a journal.</p>
    </section>
  );
}

/** A section heading with a link to its own anchor, shown on hover. */
function H2({ id, className, children }: { id: string; className: string; children: React.ReactNode }) {
  return <h2 className={`group ${className}`}>{children}<a href={`#${id}`} className="ml-2 text-ink-300 no-underline opacity-0 transition-opacity hover:text-brand-600 group-hover:opacity-100 focus:opacity-100" aria-label="Link to this section">#</a></h2>;
}

/** The compiled draft, made by scripts/papers.mjs from docs/<folder>/article.tex. */
const paper = (draft: string) => `${BASE}papers/${draft.split('/').at(-2)}.pdf`;

/** The first page of a draft, drawn when the card comes into view; a click opens the PDF. */
function Preview({ url, title }: { url: string; title: string }) {
  const canvas = useRef<HTMLCanvasElement>(null), [state, set] = useState<'wait' | 'ok' | 'no'>('wait');
  useEffect(() => {
    const c = canvas.current;
    if (!c) return;
    let on = true;
    const seen = new IntersectionObserver(async ([e]) => {
      if (!e.isIntersecting) return;
      seen.disconnect();
      try {
        const page = await (await open(url)).getPage(1), v = page.getViewport({ scale: 1 }), k = (2 * 112) / v.width, w = page.getViewport({ scale: k });
        if (!on) return;
        c.width = w.width; c.height = w.height;
        await page.render({ canvas: c, viewport: w }).promise;
        if (on) set('ok');
      } catch { if (on) set('no'); }
    }, { rootMargin: '200px' });
    seen.observe(c);
    return () => { on = false; seen.disconnect(); };
  }, [url]);
  if (state === 'no') return null;
  return (
    <a href={url} target="_blank" rel="noreferrer" className="hidden w-28 shrink-0 self-start sm:block" aria-label={`Open the PDF of ${title}`}>
      <canvas ref={canvas} className={`aspect-[210/297] w-full rounded border border-ink-200 bg-white shadow-sm transition-shadow hover:shadow-md ${state === 'wait' ? 'animate-pulse bg-ink-50' : ''}`} />
    </a>
  );
}
