import { useEffect, useMemo, useState } from 'react';
import review from '../../data/review.json';
import { Stat, Title } from '../components/Frame.tsx';
import { PROOFS, REPO, type Work, read, short, useData } from '../lib/data.ts';

/** `done`: the day a person found the passage to be as on the scan. */
type Item = { e: string; p: string; sec: string; for: string; look: string; done?: string };
type Answer = { v?: 'same' | 'differs'; note?: string };
const LIST = (review as Item[]).filter((x) => !x.done), DONE = (review as Item[]).filter((x) => x.done);
const GROUPS = [
  { id: 'open-problems', title: 'For the article on the open problems', what: 'What Euler asks or believes. The article says of these statements that they are false, or that something is missing.' },
  { id: 'calculation-tricks', title: 'For the article on the calculation tricks', what: 'Numbers and rules as they are printed, the slips among them.' },
  { id: 'lean', title: 'For the errors proved in Lean', what: 'Each proof says that the page is wrong. It is worth something only if the page has been read rightly.' },
];
const KEY = 'euler-review';
const id = (x: Item) => `${x.e}-${x.p}-${x.sec}`;
const kept = (): Record<string, Answer> => { try { return JSON.parse(localStorage.getItem(KEY) ?? '{}'); } catch { return {}; } };
const WORD = { same: 'as on the scan', differs: 'DIFFERS' };

export default function Review() {
  const works = useData<Work[]>('d/corpus.json');
  const by = useMemo(() => new Map(works?.map((w) => [w.e, w])), [works]);
  const [answers, setAnswers] = useState(kept), [left, setLeft] = useState(false), [copied, setCopied] = useState(false);
  useEffect(() => { try { localStorage.setItem(KEY, JSON.stringify(answers)); } catch { /* the answers last as long as the page */ } }, [answers]);
  const put = (x: Item, a: Answer) => { setCopied(false); setAnswers((o) => ({ ...o, [id(x)]: { ...o[id(x)], ...a } })); };
  const done = LIST.filter((x) => answers[id(x)]?.v);
  const text = LIST.filter((x) => answers[id(x)]?.v || answers[id(x)]?.note)
    .map((x) => { const a = answers[id(x)]; return `- ${short(x.e)}, p. ${x.p}, ${x.sec}: ${a.v ? WORD[a.v] : 'not decided'}${a.note ? `. ${a.note}` : ''}`; }).join('\n');
  return (
    <>
      {LIST.length ? <Title title="To compare with the scan first"><p>No person has checked the transcriptions in full. These are the passages on which most depends: a statement called false, a number called wrong. Open each beside its scan and say whether the reading is right.</p></Title>
        : <Title title="Compared with the scan"><p>No person has checked the transcriptions in full. The {DONE.length} passages on which most depends, a statement called false, a number called wrong, have been compared with the scan by a person: they are as printed.</p></Title>}
      {!!LIST.length && <>
      <div className="mb-6 flex flex-wrap items-center gap-x-9 gap-y-3">
        <Stat n={`${done.length} / ${LIST.length}`}>compared here</Stat>
        <Stat n={String(DONE.length)}>already checked</Stat>
        <Stat n={String(done.filter((x) => answers[id(x)].v === 'differs').length)}>that differ</Stat>
        <label className="flex items-center gap-2 text-sm text-ink-600"><input type="checkbox" checked={left} onChange={(e) => setLeft(e.target.checked)} />Only those left</label>
      </div>
      <div className="mb-10 flex max-w-3xl flex-wrap items-center gap-3 text-[14.5px] text-ink-600">
        <p className="basis-full">The answers stay in this browser until you send them.</p>
        <button type="button" className="bouton" disabled={!text} onClick={() => navigator.clipboard.writeText(text).then(() => setCopied(true), () => undefined)}>{copied ? 'Copied' : 'Copy the answers'}</button>
        {text && <a className="bouton" target="_blank" rel="noreferrer" href={`${REPO}/issues/new?title=${encodeURIComponent('Passages compared with the scan')}&body=${encodeURIComponent(text)}`}>Send them as an issue ↗</a>}
      </div>
      </>}
      {GROUPS.map((g) => {
        const l = LIST.filter((x) => x.for === g.id && !(left && answers[id(x)]?.v));
        if (!l.length) return null;
        return (
          <section key={g.id} className="mb-12">
            <h2 className="titre mb-1 text-[22px]">{g.title}</h2>
            <p className="mb-4 max-w-3xl text-[14.5px] text-ink-600">{g.what}</p>
            <ul className="grid gap-4 md:grid-cols-2">
              {l.map((x) => {
                const w = by.get(x.e), a = answers[id(x)] ?? {};
                return (
                  <li key={id(x)} className={`card flex flex-col p-5 ${a.v === 'same' ? '!border-relu-200' : a.v === 'differs' ? '!border-alerte-200' : ''}`}>
                    <p className="mb-2 text-[12.5px] text-ink-500"><b className="mr-2 text-sm text-brand-700">{short(x.e)}</b>p. {x.p}, {x.sec}</p>
                    <p className="flex-1 text-[15px] leading-relaxed">{x.look}</p>
                    <p className="mt-2 truncate font-serif text-[13.5px] italic text-ink-500" title={w?.title}>{w?.title}</p>
                    <p className="mt-2 flex flex-wrap gap-x-4 text-sm"><a className="lien" href={read(x.e, x.p)} target="_blank" rel="noreferrer">Text and scan, p. {x.p}</a>{w?.lean.map((f) => <a key={f} className="lien" href={`${PROOFS}/blob/main/${f}`} target="_blank" rel="noreferrer">Lean proof ↗</a>)}</p>
                    <div className="mt-4 flex flex-wrap gap-2 text-sm">
                      <button type="button" aria-pressed={a.v === 'same'} className={`bouton ${a.v === 'same' ? '!border-relu-600 !bg-relu-50 !text-relu-700' : ''}`} onClick={() => put(x, { v: a.v === 'same' ? undefined : 'same' })}>As on the scan</button>
                      <button type="button" aria-pressed={a.v === 'differs'} className={`bouton ${a.v === 'differs' ? '!border-alerte-600 !bg-alerte-50 !text-alerte-700' : ''}`} onClick={() => put(x, { v: a.v === 'differs' ? undefined : 'differs' })}>Differs</button>
                      <input className="champ min-w-40 flex-1" placeholder="What the scan has" aria-label={`Note on ${short(x.e)}, p. ${x.p}, ${x.sec}`} value={a.note ?? ''} onChange={(e) => put(x, { note: e.target.value })} />
                    </div>
                  </li>
                );
              })}
            </ul>
          </section>
        );
      })}
      {left && !!LIST.length && done.length === LIST.length && <p className="text-sm text-ink-600">All of them have been compared.</p>}
      {!!DONE.length && (
        <section>{!!LIST.length && <><h2 className="titre mb-1 text-[22px]">Already checked</h2>
          <p className="mb-4 max-w-3xl text-[14.5px] text-ink-600">A person has compared these passages with the scan, and these only. They are as printed.</p></>}
          <ul className="card divide-y divide-ink-100">{DONE.map((x) => <li key={id(x)} className="grid gap-x-4 gap-y-1 px-4 py-3 text-sm sm:grid-cols-[8rem_1fr_auto]"><a className="lien justify-self-start" href={read(x.e, x.p)}>{short(x.e)}, p. {x.p}</a><span className="text-ink-700">{x.look}</span><span className="tabular text-relu-700">✓ {x.done}</span></li>)}</ul>
        </section>
      )}
    </>
  );
}
