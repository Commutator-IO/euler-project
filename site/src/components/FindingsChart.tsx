import { Tips } from './Frame.tsx';

/** One segment of a bar: what it counts, and the findings it keeps in the list when chosen (none: it leads elsewhere). */
export type Part = { key: string; label: string; note: string; color: string; n: number; href?: string };
const pct = (k: number, all: number) => (all ? Math.round((100 * k) / all) : 0);

function Bar({ title, unit, parts, picked, onPick }: { title: string; unit: string; parts: Part[]; picked: string | null; onPick: (p: Part) => void }) {
  const shown = parts.filter((p) => p.n), all = shown.reduce((s, p) => s + p.n, 0);
  const own = shown.some((p) => p.key === picked);
  const act = (p: Part) => (p.href ? document.querySelector(p.href)?.scrollIntoView({ behavior: 'smooth' }) : onPick(p));
  return (
    <figure className="mt-7">
      <figcaption className="text-[14px] font-semibold">{title} <span className="font-normal text-ink-500">({all} {unit})</span></figcaption>
      <div className="mt-2 flex h-8 w-full gap-[2px]" aria-hidden="true">
        {shown.map((p, i) => <div key={p.key} data-tip={`${p.label}: ${p.n} (${pct(p.n, all)}%)\n${p.note}`} onClick={() => act(p)} style={{ flexGrow: p.n, flexBasis: 0, background: p.color, opacity: own && picked !== p.key ? 0.35 : 1 }} className={`min-w-[4px] cursor-pointer ${i ? '' : 'rounded-l-[4px]'} ${i === shown.length - 1 ? 'rounded-r-[4px]' : ''}`} />)}
      </div>
      <ul className="mt-3 grid gap-x-6 gap-y-1 text-[13.5px] sm:grid-cols-2">
        {shown.map((p) => <li key={p.key}><button type="button" aria-pressed={p.href ? undefined : picked === p.key} data-tip={p.note} onClick={() => act(p)} className="flex items-baseline gap-2 text-left hover:underline"><i className="size-2.5 shrink-0 translate-y-[1px] rounded-[2px]" style={{ background: p.color }} /><span className={picked === p.key ? 'font-semibold' : ''}>{p.label} <span className="font-normal text-ink-500">· {p.n} ({pct(p.n, all)}%)</span></span></button></li>)}
      </ul>
    </figure>
  );
}

export type Row = { title: string; unit: string; parts: Part[] };
export function FindingsChart({ bars, picked, onPick }: { bars: Row[]; picked: string | null; onPick: (p: Part) => void }) {
  return (
    <section className="mb-10" aria-label="The findings in figures">
      <Tips>{bars.map((b) => <Bar key={b.title} {...b} picked={picked} onPick={onPick} />)}</Tips>
      <details className="mt-5 text-[13.5px] text-ink-600"><summary className="cursor-pointer text-ink-500 hover:text-brand-700">The figures as a table</summary>
        <table className="mt-2 w-full max-w-2xl border-collapse"><tbody>{bars.flatMap((b) => [
          <tr key={b.title}><th colSpan={3} scope="colgroup" className="pt-3 pb-1 text-left font-semibold text-ink-800">{b.title}, {b.unit}</th></tr>,
          ...b.parts.filter((p) => p.n).map((p) => <tr key={p.key} className="border-t border-ink-100"><td className="py-1 pr-3 text-ink-800">{p.label}</td><td className="tabular py-1 pr-4 text-right">{p.n}</td><td className="py-1 text-ink-500">{p.note}</td></tr>),
        ])}</tbody></table>
      </details>
    </section>
  );
}
