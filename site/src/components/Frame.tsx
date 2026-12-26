import { useEffect, useRef, useState } from 'react';
import { BASE, PROOFS, REPO } from '../lib/data.ts';

const TABS = [
  { id: 'corpus', path: '', label: 'The works' }, { id: 'index', path: 'index/', label: 'Index' }, { id: 'timeline', path: 'timeline/', label: 'Timeline' },
  { id: 'findings', path: 'findings/', label: 'Findings' }, { id: 'built', path: 'built/', label: 'Built' }, { id: 'review', path: 'review/', label: 'Review' },
  ...(import.meta.env.DEV && Object.keys(import.meta.glob('../../desk/Desk.tsx')).length ? [{ id: 'desk', path: 'desk/', label: 'Local review' }] : []),
];
const MORE = [
  { id: 'print', path: 'print/', label: 'The print' }, { id: 'figures', path: 'figures/', label: 'Figures' }, { id: 'formulas', path: 'formulas/', label: 'Formulas' }, { id: 'maps', path: 'maps/', label: 'Maps' },
];
const pill = (on: boolean) => `whitespace-nowrap rounded-full px-3 py-1.5 text-[13px] ${on ? 'bg-ink-100 font-semibold text-ink-900' : 'text-ink-600 hover:bg-ink-100 hover:text-ink-900'}`;

export function Header({ page }: { page: string }) {
  const [open, setOpen] = useState(false);
  const box = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!open) return;
    const shut = (e: Event) => { if (e instanceof KeyboardEvent ? e.key === 'Escape' : !box.current?.contains(e.target as Node)) setOpen(false); };
    addEventListener('pointerdown', shut); addEventListener('keydown', shut);
    return () => { removeEventListener('pointerdown', shut); removeEventListener('keydown', shut); };
  }, [open]);
  const inMore = MORE.find((m) => m.id === page);
  return (
    <header className="sticky top-0 z-30 border-b border-ink-200 bg-white/90 backdrop-blur">
      <div className="mx-auto flex max-w-6xl items-center gap-4 px-5 py-2.5">
        <a href={BASE} className="flex items-center gap-2.5"><img src={`${BASE}favicon.svg`} alt="" className="size-7" /><span className="titre text-[17px] max-sm:hidden">Euler Archives</span></a>
        <nav aria-label="Pages" className="ml-auto flex min-w-0 items-center gap-0.5">
          <div className="flex items-center gap-0.5 overflow-x-auto [scrollbar-width:none]">
            {TABS.map((t) => <a key={t.id} href={BASE + t.path} aria-current={t.id === page ? 'page' : undefined} className={pill(t.id === page)}>{t.label}</a>)}
          </div>
          <div ref={box} className="relative shrink-0">
            <button type="button" aria-expanded={open} onClick={() => setOpen(!open)} className={`${pill(!!inMore)} cursor-pointer`}>{inMore?.label ?? 'More'} <span aria-hidden>▾</span></button>
            {open && <div className="card absolute right-0 top-full mt-1.5 grid min-w-40 p-1.5">{MORE.map((t) => <a key={t.id} href={BASE + t.path} className="rounded-lg px-3 py-1.5 text-sm text-ink-700 hover:bg-ink-100">{t.label}</a>)}</div>}
          </div>
        </nav>
      </div>
    </header>
  );
}

export function Footer() {
  return (
    <footer className="border-t border-ink-200 bg-white">
      <div className="mx-auto grid max-w-6xl gap-2 px-5 py-8 text-[13px] leading-relaxed text-ink-500">
        <p>The scans belong to the libraries that made them, the <a className="lien" href="https://scholarlycommons.pacific.edu/euler/">Euler Archive</a>, the Internet Archive and the Bayerische Staatsbibliothek among them, and are shown from their own servers. Titles, dates and subjects are those of the Euler Archive.</p>
        <p><a className="lien" href={REPO}>Transcriptions</a> · <a className="lien" href={PROOFS}>Lean proofs</a> · <a className="lien" href="https://grothendieck.commutator.io/">Grothendieck Archives</a></p>
      </div>
    </footer>
  );
}

export function Title({ over, title, children }: { over?: string; title: string; children?: React.ReactNode }) {
  return (
    <div className="mb-8 border-b border-ink-200 pb-8">
      {over && <p className="mb-2 text-xs font-semibold uppercase tracking-widest text-brand-700">{over}</p>}
      <h1 className="titre max-w-3xl text-[34px] leading-tight sm:text-[40px]">{title}</h1>
      {children && <div className="mt-4 max-w-3xl text-[17px] leading-relaxed text-ink-700">{children}</div>}
    </div>
  );
}
export const Stat = ({ n, children }: { n: string; children: React.ReactNode }) => <div className="flex items-baseline gap-2"><b className="titre text-[26px]">{n}</b><span className="text-sm text-ink-500">{children}</span></div>;

/** A list too long to draw at once. */
export function More({ shown, total, more }: { shown: number; total: number; more: () => void }) {
  if (shown >= total) return null;
  return <div className="mt-5 text-center"><button type="button" className="bouton" onClick={more}>Show more ({(total - shown).toLocaleString('en-US')} left)</button></div>;
}

/** A bubble that follows the pointer or the focus over marks carrying data-tip. */
export function Tips({ children, className }: { children: React.ReactNode; className?: string }) {
  const [t, set] = useState<{ x: number; y: number; s: string } | null>(null);
  const at = (el: EventTarget, x: number, y: number) => { const m = (el as Element).closest?.('[data-tip]'); set(m ? { x, y, s: m.getAttribute('data-tip')! } : null); };
  return (
    <div className={className} onPointerMove={(e) => at(e.target, e.clientX, e.clientY)} onPointerLeave={() => set(null)}
      onFocus={(e) => { const r = e.target.getBoundingClientRect(); at(e.target, r.left + r.width / 2, r.top); }} onBlur={() => set(null)}>
      {children}
      {t && <div className="bulle" role="status" style={{ left: Math.min(t.x + 14, innerWidth - 320), top: t.y > innerHeight - 130 ? t.y - 90 : t.y + 16, whiteSpace: 'pre-line' }}>{t.s}</div>}
    </div>
  );
}

/** The text of a docstring, its `code` set apart and its **labels** in bold. */
export const Code = ({ s }: { s: string }) => <>{s.split(/(`[^`]+`|\*\*[^*]+\*\*)/).map((t, i) => (t[0] === '`' ? <code key={i} className="rounded bg-ink-100 px-1 font-mono text-[0.88em]">{t.slice(1, -1)}</code> : t.startsWith('**') ? <b key={i}>{t.slice(2, -2)}</b> : t))}</>;
