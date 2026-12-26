import { useMemo, useState } from 'react';
import articles from '../../data/articles.json';
import lean from '../../data/lean.json';
import { Code, Tips, Title } from '../components/Frame.tsx';
import { PROOFS, num, read, short } from '../lib/data.ts';
import { treemap } from '../lib/treemap.ts';

type File = { path: string; dir: string; e: string | null; title: string; lines: number; proves: string | null; decls: [string, string][] };
type Article = { e: string[]; title: string; what: string; hexagon?: string; draft?: string };
const FILES = (lean.files as unknown as File[]).filter((f) => f.path !== 'Euler/Attr.lean');
const KINDS = [{ t: 'Theorems and lemmas', c: '#257de0', of: ['theorem', 'lemma'] }, { t: 'Definitions', c: '#f47230', of: ['def', 'abbrev'] }, { t: 'Structures, classes, instances', c: '#00b894', of: ['structure', 'inductive', 'class', 'instance'] }];
const kind = (k: string) => KINDS.findIndex((x) => x.of.includes(k));
const TOPIC: Record<string, string> = { NumberTheory: 'Number theory', Analysis: 'Analysis', Geometry: 'Geometry', Combinatorics: 'Combinatorics' };
const W = 1100, H = 600;

export default function Built() {
  const [pick, setPick] = useState<File | null>(null);
  const n = FILES.reduce((s, f) => s + f.decls.length, 0), lines = FILES.reduce((s, f) => s + f.lines, 0);
  const works = new Set(FILES.map((f) => f.e).filter(Boolean)).size;
  const map = useMemo(() => {
    const dirs = [...new Set(FILES.map((f) => f.dir))].map((d) => ({ d, l: FILES.filter((f) => f.dir === d && f.decls.length) })).filter((x) => x.l.length);
    return treemap(dirs.map((x) => ({ v: x.l.reduce((s, f) => s + f.decls.length, 0), d: x })), 0, 0, W, H).map((r) => ({ ...r, files: treemap(r.d.l.map((f) => ({ v: f.decls.length, d: f })), r.x + 2, r.y + 20, r.w - 4, r.h - 22).map((q) => ({ ...q, cells: cells(q.d, q.x + 1.5, q.y + 1.5, q.w - 3, q.h - 3) })) }));
  }, []);
  return (
    <>
      <Title title="Built with Lean"><p>Proofs of statements from Euler’s pages, checked by the proof assistant Lean against its library Mathlib, and the articles that came out of them.</p></Title>
      <section className="mb-12">
        <div className="mb-5 grid gap-6 md:grid-cols-[1fr_1.1fr]">
          <div><h2 className="titre mb-2 text-[24px]">Euler Archives Proofs</h2><p className="flex flex-wrap gap-x-5 gap-y-1 text-sm"><a className="lien" href={PROOFS}>Lean code ↗</a><a className="lien" href={`${PROOFS}/tree/${lean.commit}`}>The version drawn here ↗</a></p></div>
          <p className="text-[15px] leading-relaxed text-ink-700">{num(n)} declarations in {num(lines)} lines and {FILES.length} files, on {works} works. Each file says at its head what the page states, what is proved and where the two differ. No proof is left unfinished, and none uses an axiom beyond the usual three of Lean.</p>
        </div>
        <a href="/built/map/index.html?layout=city&links=1" className="group mb-8 block overflow-hidden rounded-lg border border-ink-200 bg-white">
          <img src="/built/city.webp" width={1600} height={800} className="h-auto w-full" alt="The declarations of Euler Archives Proofs as a city, with the modules of Lean Pool they use or gave in separate districts and a line for each link" />
          <span className="block border-t border-ink-200 px-4 py-3 text-sm"><span className="lien">See the city in 3D →</span><span className="ml-3 text-ink-600">Each block is a declaration. The lines lead to the modules of Lean Pool that came from these proofs.</span></span>
        </a>
        <div className="mb-2 flex flex-wrap gap-x-5 gap-y-1 text-[13px] text-ink-600">{KINDS.map((k) => <span key={k.t} className="flex items-center gap-1.5"><i className="size-3 rounded-[3px]" style={{ background: k.c }} />{k.t}</span>)}<span className="text-ink-500">One square for each declaration, one block for each file.</span></div>
        <Tips><svg viewBox={`0 0 ${W} ${H}`} className="w-full rounded-lg border border-ink-200 bg-white" role="group" aria-label="Map of the Lean files">
          {map.map((g) => (
            <g key={g.d.d}><text x={g.x + 5} y={g.y + 14} fontSize="12" fontWeight="600" fill="#2a2823">{TOPIC[g.d.d] ?? g.d.d}</text>
              {g.files.map((f) => (
                <g key={f.d.path} role="button" tabIndex={0} aria-label={f.d.title} onClick={() => setPick(f.d)} onKeyDown={(e) => e.key === 'Enter' && setPick(f.d)} data-tip={`${f.d.title}\n${f.d.decls.length} declarations, ${num(f.d.lines)} lines`} className="cursor-pointer outline-none [&:focus-visible>rect]:stroke-ink-900">
                  <rect x={f.x + 1} y={f.y + 1} width={Math.max(0, f.w - 2)} height={Math.max(0, f.h - 2)} fill={pick === f.d ? '#dfe6f6' : '#f1efe8'} stroke={pick === f.d ? '#38539d' : 'none'} />
                  {f.cells.map((c, i) => <rect key={i} x={c.x} y={c.y} width={c.s} height={c.s} rx={c.s > 6 ? 1 : 0} fill={c.c} />)}
                </g>
              ))}</g>
          ))}
        </svg></Tips>
        <div className="mt-3 min-h-28 rounded-lg border border-ink-200 bg-white p-4 text-sm" aria-live="polite">
          {pick ? <><p className="font-serif text-[17px] font-semibold"><Code s={pick.title} /></p>{pick.proves && <p className="mt-1.5 line-clamp-5 leading-relaxed text-ink-700"><Code s={pick.proves} /></p>}<p className="mt-2 flex gap-4">{pick.e && <a className="lien" href={read(pick.e)}>Read {short(pick.e)}</a>}<a className="lien" href={`${PROOFS}/blob/${lean.commit}/${pick.path}`}>{pick.path.split('/').pop()} ↗</a></p></> : <p className="text-ink-500">Choose a block to see what its file proves.</p>}
        </div>
      </section>
      <Group title="Articles on one work" l={articles.articles} />
      <Group title="Surveys of the corpus" l={articles.surveys} />
      <section><h2 className="titre mb-1 text-[24px]">Given to Lean Pool</h2><p className="mb-3 max-w-3xl text-[14.5px] text-ink-600">General results first proved for a page of Euler, then moved to <a className="lien" href="https://github.com/LeanPool/lean-pool">Lean Pool</a>, a shared library, where others can use them.</p>
        <ul className="card divide-y divide-ink-100">{articles.pool.map((p) => <li key={p.n} className="grid gap-x-4 gap-y-1 px-4 py-3 text-sm sm:grid-cols-[1fr_auto_auto]"><span>{p.title}</span><span className="text-ink-500">from <a className="lien" href={read(p.e)}>{short(p.e)}</a></span><a className="lien" href={`https://github.com/LeanPool/lean-pool/pull/${p.n}`}>{p.state === 'merged' ? 'merged' : 'under review'} ↗</a></li>)}</ul>
      </section>
    </>
  );
}

/** The declarations of a file as squares of one size, by kind, filling its block. */
function cells(f: File, x: number, y: number, w: number, h: number) {
  const n = f.decls.length, cs = f.decls.map((d) => KINDS[Math.max(0, kind(d[0]))].c).sort((a, b) => KINDS.findIndex((k) => k.c === a) - KINDS.findIndex((k) => k.c === b));
  if (w <= 1 || h <= 1) return [];
  let s = 0, per = 1;
  for (let c = 1; c <= n; c++) { const t = Math.min(w / c, h / Math.ceil(n / c)); if (t > s) { s = t; per = c; } }
  return cs.map((c, i) => ({ x: x + (i % per) * s, y: y + Math.floor(i / per) * s, s: Math.max(0.8, s - Math.min(1.2, s * 0.15)), c }));
}
/** Backquotes of the Lean headers as code. */

function Group({ title, l }: { title: string; l: Article[] }) {
  return (
    <section className="mb-12"><h2 className="titre mb-3 text-[24px]">{title}</h2>
      <ul className="grid gap-4 md:grid-cols-2">{l.map((a) => (
        <li key={a.title} className="card flex flex-col p-5">
          <p className="titre text-[18px] leading-snug">{a.title}</p><p className="mt-2 flex-1 text-[14.5px] leading-relaxed text-ink-600">{a.what}</p>
          <p className="mt-3 flex flex-wrap gap-2 text-[13px]">{a.hexagon ? <a className="rounded-full border border-brand-200 bg-brand-50 px-3 py-0.5 font-medium text-brand-700 hover:border-brand-400" href={`https://hexagonmath.org/${a.hexagon}`}>Hexagon {a.hexagon} ↗</a>
              : <a className="rounded-full border border-dashed border-ink-300 px-3 py-0.5 font-medium text-ink-700 hover:border-brand-400" href={`https://github.com/Commutator-IO/euler-project/blob/main/${a.draft}`}>Draft, not submitted ↗</a>}
            {a.e.map((e) => <a key={e} className="rounded-full border border-ink-200 px-3 py-0.5 font-medium text-ink-700 hover:border-brand-400" href={read(e)}>Read {short(e)}</a>)}
            {a.e.map((e) => FILES.find((f) => f.e === e)).filter((f) => !!f).map((f) => <a key={f.path} className="rounded-full border border-relu-200 bg-relu-50 px-3 py-0.5 font-medium text-relu-700" href={`${PROOFS}/blob/main/${f.path}`}>Lean ↗</a>)}</p>
        </li>))}</ul>
      <p className="mt-2 text-[13px] text-ink-500">Written with a language model under the direction of Michel Hua, who is named as the author responsible; none has been reviewed by a journal.</p>
    </section>
  );
}
