import { useEffect, useRef } from 'react';
import { type Proof, type Proofs, PROOFS, num } from '../lib/data.ts';
import { Code } from './Frame.tsx';

/** "104–105", "115, 117" → is this printed page in it? A page that is not a number must be named as it is. */
export function onPage(ref: string, page: string): boolean {
  return ref.split(/,\s*/).some((r) => {
    if (r === page) return true;
    const m = /^(\d+)\s*[–-]\s*(\d+)$/.exec(r);
    return !!m && /^\d+$/.test(page) && Number(page) >= Number(m[1]) && Number(page) <= Number(m[2]);
  });
}
const first = (ref: string) => Number(/\d+/.exec(ref)?.[0] ?? 0);

/** What EulerArchivesProofs states and proves of a work, each under the page it comes from. */
export function Lean({ proofs, page, onGo, onClose }: { proofs: Proofs; page: string; onGo: (p: string) => void; onClose: () => void }) {
  const box = useRef<HTMLDivElement>(null);
  const by = new Map<string, Proof[]>();
  for (const d of proofs.l) by.set(d.p, [...(by.get(d.p) ?? []), d]);
  const groups = [...by].sort((a, b) => first(a[0]) - first(b[0]));
  useEffect(() => { box.current?.querySelector('[data-here]')?.scrollIntoView({ block: 'nearest' }); }, [page]);
  return (
    <section aria-label="Proved in Lean" className="flex max-h-[42%] min-h-0 flex-col border-t border-relu-200 bg-white">
      <div className="flex items-center gap-3 bg-relu-50 px-4 py-1.5 text-[13px] text-relu-700">
        <b>In Lean</b><span className="min-w-0 truncate">{num(proofs.l.length)} statements and definitions of this work, checked by the proof assistant</span>
        <button type="button" className="ml-auto px-1 font-medium" onClick={onClose} aria-label="Close the Lean list">✕</button>
      </div>
      <div ref={box} className="min-h-0 overflow-y-auto px-4 py-2 text-[13.5px] leading-snug">
        {groups.map(([p, l]) => {
          const here = onPage(p, page);
          return (
            <div key={p} data-here={here || undefined} className={`grid grid-cols-[4.6rem_minmax(0,1fr)] gap-x-3 border-b border-ink-100 py-1.5 last:border-0 ${here ? 'bg-relu-50/70' : ''}`}>
              <button type="button" className="lien tabular self-start text-left" onClick={() => onGo(String(first(p)))}>p. {p}</button>
              <ul className="space-y-1.5">{l.map((d) => <Item key={d.f + d.l} d={d} commit={proofs.commit} />)}</ul>
            </div>
          );
        })}
      </div>
    </section>
  );
}

const Item = ({ d, commit }: { d: Proof; commit: string }) => (
  <li>
    <a className="font-mono text-[12.5px] text-relu-700 underline decoration-relu-200 underline-offset-2 [overflow-wrap:anywhere]" href={`${PROOFS}/blob/${commit}/${d.f}#L${d.l}`} target="_blank" rel="noreferrer">{d.n}</a>
    {d.k === 'd' && <span className="ml-1.5 text-[11.5px] text-ink-400">definition</span>}
    {d.t && <span className="block text-ink-700"><Code s={d.t} /></span>}
  </li>
);
