import { useMemo, useState } from 'react';
import { Stat, Tips, Title } from '../components/Frame.tsx';
import { type Work, num, read, short, useData } from '../lib/data.ts';

const FROM = 1725, TO = 1865, W = 1100, H = 150, X = (y: number) => ((y - FROM) / (TO - FROM + 1)) * W, B = W / (TO - FROM + 1);
const PLACES = [{ a: 1727, b: 1741, t: 'St Petersburg' }, { a: 1741, b: 1766, t: 'Berlin' }, { a: 1766, b: 1783, t: 'St Petersburg' }];

function Bars({ title, by, pick, onPick, color }: { title: string; by: Map<number, Work[]>; pick: number | null; onPick: (y: number) => void; color: string }) {
  const max = Math.max(1, ...[...by.values()].map((l) => l.length)), Y = (n: number) => (n / max) * (H - 16);
  return (
    <figure className="card mb-4 overflow-x-auto p-4">
      <figcaption className="mb-2 text-sm font-semibold">{title}</figcaption>
      <svg viewBox={`0 -4 ${W} ${H + 26}`} className="w-full min-w-[640px]" role="img" aria-label={title}>
        {PLACES.map((p, i) => <g key={i}><rect x={X(p.a)} y={-4} width={X(p.b) - X(p.a) - 1} height={H + 4} fill={i % 2 ? '#f1efe8' : '#f8f7f3'} /><text x={X(p.a) + 4} y={8} fontSize="11" fill="#726d5f">{p.t}</text></g>)}
        <line x1={X(1783.7)} x2={X(1783.7)} y1={-4} y2={H} stroke="#9d9787" strokeDasharray="3 3" /><text x={X(1784) + 4} y={8} fontSize="11" fill="#726d5f">Euler dies, 18 September 1783</text>
        {[...by].filter(([y]) => y >= FROM && y <= TO).map(([y, l]) => (
          <g key={y} tabIndex={0} role="button" aria-label={`${y}: ${l.length} works`} data-tip={`${y}: ${l.length} ${l.length === 1 ? 'work' : 'works'}`} onClick={() => onPick(y)} onKeyDown={(e) => e.key === 'Enter' && onPick(y)} className="cursor-pointer outline-none [&:focus-visible>rect:last-child]:stroke-ink-900">
            <rect x={X(y)} y={0} width={B} height={H} fill="transparent" /><rect x={X(y) + 0.75} y={H - Y(l.length)} width={B - 1.5} height={Y(l.length)} rx="2" fill={pick === y ? '#131210' : color} />
          </g>
        ))}
        <line x1="0" x2={W} y1={H} y2={H} stroke="#cbc5b5" />
        {Array.from({ length: 14 }, (_, i) => 1730 + 10 * i).map((y) => <text key={y} x={X(y) + B / 2} y={H + 16} textAnchor="middle" fontSize="11" fill="#726d5f">{y}</text>)}
      </svg>
    </figure>
  );
}
const group = (l: Work[], f: (w: Work) => number | null) => { const m = new Map<number, Work[]>(); for (const w of l) { const y = f(w); if (y) (m.get(y) ?? m.set(y, []).get(y)!).push(w); } return m; };

export default function Timeline() {
  const works = useData<Work[]>('d/corpus.json');
  const [pick, setPick] = useState<{ k: 'written' | 'year'; y: number } | null>({ k: 'year', y: 1748 });
  const written = useMemo(() => group(works ?? [], (w) => w.written), [works]), printed = useMemo(() => group(works ?? [], (w) => w.year), [works]);
  if (!works) return <p className="text-sm text-ink-500">Loading…</p>;
  const both = works.filter((w) => w.written && w.written <= w.year), gaps = both.map((w) => w.year - w.written!).sort((a, b) => a - b), late = works.filter((w) => w.year > 1783);
  const worst = both.filter((w) => w.year <= 1830).sort((a, b) => b.year - b.written! - (a.year - a.written!)).slice(0, 6);
  const list = pick ? ((pick.k === 'written' ? written : printed).get(pick.y) ?? []) : [];
  const most = [...written].sort((a, b) => b[1].length - a[1].length)[0];
  return (
    <>
      <Title title="Written, then printed"><p>The Academy in St Petersburg could not print as fast as Euler wrote. Papers read to it in the 1770s were still coming out of its presses in the 1820s.</p></Title>
      <div className="mb-8 flex flex-wrap gap-x-9 gap-y-3">
        <Stat n={num(late.length)}>works printed after his death</Stat><Stat n={`${gaps[Math.floor(gaps.length / 2)]} years`}>between writing and print, in the middle of the list</Stat><Stat n={num(most[1].length)}>works dated {most[0]}, the fullest year</Stat>
      </div>
      <Tips>
        <Bars title="Works by the year they were written" by={written} pick={pick?.k === 'written' ? pick.y : null} onPick={(y) => setPick({ k: 'written', y })} color="#257de0" />
        <Bars title="Works by the year they were printed" by={printed} pick={pick?.k === 'year' ? pick.y : null} onPick={(y) => setPick({ k: 'year', y })} color="#257de0" />
      </Tips>
      <p className="mb-8 text-[13px] text-ink-500">Dates of the Euler Archive. The date of writing is for many papers the day they were presented to an academy; {num(works.filter((w) => !w.written).length)} works have none. {num(works.filter((w) => w.year > TO).length)} works printed after {TO} are not drawn. Choose a bar to see its works.</p>
      {pick && <section className="mb-10"><h2 className="titre mb-3 text-[22px]">{pick.k === 'written' ? 'Written in' : 'Printed in'} {pick.y}</h2><List l={list} /></section>}
      <section><h2 className="titre mb-3 text-[22px]">The longest waits, up to 1830</h2><List l={worst} /></section>
    </>
  );
}
const List = ({ l }: { l: Work[] }) => (
  <ul className="card divide-y divide-ink-100">{l.map((w) => <li key={w.e} className="grid grid-cols-[3.4rem_1fr_auto] gap-3 px-4 py-2 text-sm"><a className="lien tabular" href={read(w.e)}>{short(w.e)}</a><span className="min-w-0 truncate font-serif text-[15.5px]" title={w.title}>{w.title}</span><span className="tabular whitespace-nowrap text-ink-500">{w.written ?? '?'} → {w.year}</span></li>)}</ul>
);
