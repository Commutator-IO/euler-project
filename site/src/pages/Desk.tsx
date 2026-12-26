import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import findings from '../../data/findings.json';
import review from '../../data/review.json';
import { Facsimile, picture } from '../components/Facsimile.tsx';
import { Content } from '../components/Reader.tsx';
import { PROOFS, type Text, type Work, fold, load, read, short, useData } from '../lib/data.ts';
import { type Place, type Word, around, locate } from '../../desk/locate.ts';
import { Html, useMath } from '../lib/math.tsx';

/** The local review tab: one question at a time, beside the text and the scan. The answers go to docs/review/answers.json. */
type Group = 'key' | 'proved' | 'recomputed' | 'doubt';
type Item = { id: string; g: Group; e: string; p: string; sec?: string; claim: string; ask: string; yes: string; no: string; h?: string; before?: string; after?: string; part?: string; i?: number };
type Verdict = 'yes' | 'no' | 'unsure';
type Answer = { v?: Verdict; note?: string; date?: string; e?: string; p?: string; g?: Group; claim?: string; said?: string };
type Doubt = { e: string; part: string; p: string; i: number; ill: boolean; before: string; h: string; after: string };

const GROUP: Record<Group, string> = { key: 'Key passages', proved: 'Findings proved in Lean', recomputed: 'Findings only recomputed', doubt: 'Doubtful readings' };
const MARKS = '.unc:not(.m *), .ill:not(.m *), .m[data-x*="htmlClass{unc}"], .m[data-x*="htmlClass{ill}"]';
/** A short name for a text: the question comes back if the text it is about has changed. */
const hash = (s: string) => { let h = 5381; for (const c of s) h = ((h * 33) ^ c.codePointAt(0)!) >>> 0; return h.toString(36); };
const GRAVITY = ['false', 'missing', 'slip'];
const FIXED: Item[] = [
  ...(review as { e: string; p: string; sec: string; look: string }[]).map((x): Item => ({ id: `key/${x.e}/${x.p}/${hash(x.sec + x.look)}`, g: 'key', e: x.e, p: x.p, sec: x.sec, claim: x.look, ask: 'Is the transcription right here?', yes: 'As on the scan', no: 'It differs' })),
  ...(findings as string[][]).toSorted((a, b) => GRAVITY.indexOf(a[2]) - GRAVITY.indexOf(b[2])).map(([e, p, , t, c]): Item => ({ id: `finding/${e}/${p}/${hash(t)}`, g: c ? 'recomputed' : 'proved', e, p, claim: t, ask: 'Does the page say what this finding says it does?', yes: 'Yes, it does', no: 'No' })),
];
const ofDoubt = (d: Doubt): Item => ({ id: `doubt/${d.part}/${d.p}/${hash(d.before + d.h + d.after)}`, g: 'doubt', e: d.e, p: d.p, claim: '', ask: d.ill ? 'What is the word that could not be read?' : 'Is this doubtful reading right?', yes: d.ill ? 'Cannot be read' : 'Right', no: d.ill ? 'It reads…' : 'Wrong, it reads…', h: d.h, before: d.before, after: d.after, part: d.part, i: d.i });
const api = async <T,>(f: string, body?: unknown): Promise<T> => {
  const r = await fetch(`/desk/api/${f}`, body === undefined ? undefined : { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) });
  if (!r.ok) throw new Error(`${f}: ${r.status}`);
  return r.json() as Promise<T>;
};

/** The text of a question's page, and its place on the scan with the picture of the page. Kept for the last few, so that the next question is ready. */
type Found = { text: Text | null; k: number; missing: boolean; place: Place | null; image: CanvasImageSource | null; size: [number, number]; why: string };
const near = (w: Work, local: Set<string>) => local.has(w.e) && (w.scan.k === 'ea' || w.scan.k === 'link');
const texts = new Map<string, Promise<{ text: Text | null; k: number; missing: boolean }>>(), founds = new Map<string, Promise<Found>>();
const last = <T,>(m: Map<string, T>, id: string, size: number, make: () => T): T => { let v = m.get(id); if (!v) { v = make(); m.set(id, v); for (const k of [...m.keys()].slice(0, -size)) m.delete(k); } return v; };
const textOf = (w: Work, x: Item) => last(texts, x.id, 12, async () => {
  let head: Text | null = null;
  for (const p of x.part ? w.parts.filter((q) => q.id === x.part) : w.parts) {
    const t = await load<Text>(`t/${p.id}.json`).catch(() => null), k = t ? t.pages.findIndex((y) => y[0] === x.p) : -1;
    head ??= t;
    if (t && k >= 0) return { text: t, k, missing: false };
    if (!x.p) break;
  }
  return { text: head, k: 0, missing: true };
});
const find = (w: Work, x: Item, local: boolean) => last(founds, x.id, 6, async (): Promise<Found> => {
  const t = await textOf(w, x), out: Found = { ...t, place: null, image: null, size: [1, 1], why: '' };
  if (!t.text || t.missing) return { ...out, why: x.p ? `Page ${x.p} was not found in the text.` : 'This finding is about the whole work, not one page.' };
  try {
    const [printed, n] = t.text.pages[t.k], pic = await picture(w, printed, n == null ? null : Number(n), local);
    if (!pic) return { ...out, why: 'This scan opens only at its library, so no box can be drawn.' };
    let words: Word[];
    if ('src' in pic) {
      const im = new Image(); im.src = pic.src;
      const [list] = await Promise.all([api<Word[]>(`words?u=${encodeURIComponent(pic.src)}`), im.decode()]);
      words = list; out.image = im; out.size = [im.naturalWidth, im.naturalHeight];
    } else {
      const blob = await new Promise<Blob | null>((ok) => pic.canvas.toBlob(ok, 'image/jpeg', 0.85)), r = await fetch('/desk/api/words', { method: 'POST', body: blob });
      if (!r.ok) throw new Error(`words: ${r.status}`);
      words = await r.json() as Word[]; out.image = pic.canvas; out.size = [pic.canvas.width, pic.canvas.height];
    }
    out.place = locate(t.text, t.k, words, { i: x.i, claim: `${x.sec ?? ''} ${x.claim}` });
    if (!out.place?.boxes.length) out.why = x.g === 'doubt' ? 'The place could not be found on this scan.' : 'The exact place on the page is not known.';
  } catch (e) { out.why = `No box: ${e instanceof Error ? e.message : e}`; founds.delete(x.id); }
  return out;
});

/** The passage cut out of the scan, enlarged, under the question. */
function Crop({ found }: { found: Found }) {
  const ref = useRef<HTMLCanvasElement>(null), { place, image, size: [W, H] } = found;
  useEffect(() => {
    const c = ref.current;
    if (!c || !place?.boxes.length || !image) return;
    const b = around(place.boxes), line = Math.min(...place.boxes.map((q) => q.h)), w = Math.min(1, Math.max(b.w + 0.06, 0.42)), x = Math.min(1 - w, Math.max(0, b.x + b.w / 2 - w / 2)), y = Math.max(0, b.y - line * 1.1), h = Math.min(1 - y, b.h + line * 2.2);
    c.width = 900; c.height = Math.round((900 * h * H) / (w * W));
    const g = c.getContext('2d')!, k = 900 / (w * W);
    g.drawImage(image, x * W, y * H, w * W, h * H, 0, 0, c.width, c.height);
    g.strokeStyle = '#c2620c'; g.lineWidth = 4; g.setLineDash(place.sure ? [] : [14, 9]);
    for (const q of place.boxes) g.strokeRect((q.x - x) * W * k - 4, (q.y - y) * H * k - 3, q.w * W * k + 8, q.h * H * k + 6);
  }, [found, place, image, W, H]);
  return <canvas ref={ref} className="mt-3 max-h-72 w-full rounded border border-ink-200 object-contain" role="img" aria-label="The passage on the scan" />;
}

export default function Desk() {
  const works = useData<Work[]>('d/corpus.json');
  const by = useMemo(() => new Map(works?.map((w) => [w.e, w])), [works]);
  const [answers, setAnswers] = useState<Record<string, Answer> | null>(null), [doubts, setDoubts] = useState<Item[]>([]), [local, setLocal] = useState(new Set<string>()), [ready, setReady] = useState(false);
  const [error, setError] = useState(''), [group, setGroup] = useState<Group>('key'), [q, setQ] = useState(''), [all, setAll] = useState(false);
  const [id, setId] = useState(() => decodeURIComponent(location.hash.slice(1)));
  useEffect(() => {
    api<Record<string, Answer>>('answers').then(setAnswers, (e) => setError(`The answers could not be read: ${e}`));
    api<string[]>('scans').then((l) => setLocal(new Set(l)), () => undefined).finally(() => setReady(true));
    api<Doubt[]>('doubts').then((l) => setDoubts(l.map(ofDoubt)), (e) => setError(`The doubtful readings could not be read: ${e}`));
  }, []);
  const items = useMemo(() => [...FIXED, ...doubts], [doubts]);
  const answered = useCallback((x: Item) => !!answers?.[x.id]?.v, [answers]);
  const list = useMemo(() => {
    const k = fold(q.trim()), e = /^e?\d+$/.test(k) ? `E${k.replace(/\D/g, '').replace(/^0+/, '')}` : null;
    return items.filter((x) => x.g === group && (!k || (e ? short(x.e) === e : fold(`${x.claim} ${x.before ?? ''} ${x.after ?? ''} ${by.get(x.e)?.title ?? ''}`).includes(k))));
  }, [items, group, q, by]);
  const left = useMemo(() => list.filter((x) => !answered(x)), [list, answered]);
  const item = items.find((x) => x.id === id && x.g === group) ?? left[0] ?? list[0];
  // A link to one question opens its group.
  const first = useRef(true);
  useEffect(() => { if (!first.current || !id) return; const x = items.find((y) => y.id === id); if (x) { first.current = false; setGroup(x.g); } }, [items, id]);
  const go = useCallback((x: Item | undefined) => { first.current = false; if (x) { setId(x.id); history.replaceState(null, '', `#${encodeURIComponent(x.id)}`); } }, []);
  const step = useCallback((d: number) => {
    if (!item) return;
    const at = list.indexOf(item), order = d > 0 ? [...list.slice(at + 1), ...list.slice(0, Math.max(0, at))] : [...list.slice(0, Math.max(0, at)).reverse(), ...list.slice(at + 1).reverse()];
    go(order.find((x) => all || !answered(x)));
  }, [item, list, all, answered, go]);
  const put = useCallback((x: Item, a: Answer | null) => {
    setAnswers((o) => { const n = { ...o }; if (a) n[x.id] = a; else delete n[x.id]; return n; });
    api('answers', { id: x.id, answer: a }).then(() => setError(''), (e) => setError(`The last answer was not saved: ${e}`));
  }, []);
  const [note, setNote] = useState('');
  const saved = item ? answers?.[item.id] : undefined;
  useEffect(() => { setNote(item ? answers?.[item.id]?.note ?? '' : ''); }, [item?.id, answers === null]); // eslint-disable-line
  const say = useCallback((v: Verdict) => {
    if (!item || !answers) return;
    if (saved?.v === v && (saved.note ?? '') === note.trim()) return step(1);
    put(item, { v, ...(note.trim() ? { note: note.trim() } : {}), date: new Date().toISOString(), e: item.e, p: item.p, g: item.g, said: v === 'yes' ? item.yes : v === 'no' ? item.no : 'Cannot tell', claim: item.claim || `${item.before} [${(item.h ?? '').replace(/<span class="m[^"]*" data-x="([^"]*)"><\/span>/g, '$1').replace(/<[^>]*>/g, '')}] ${item.after}` });
    step(1);
  }, [item, answers, saved, note, put, step]);
  useEffect(() => {
    const f = (e: KeyboardEvent) => {
      if (e.metaKey || e.ctrlKey || e.altKey || (e.target as Element).closest?.('input,select,textarea')) return;
      const v = ({ 1: 'yes', 2: 'no', 3: 'unsure' } as Record<string, Verdict>)[e.key];
      if (v) say(v); else if (e.key === 'ArrowRight') step(1); else if (e.key === 'ArrowLeft') step(-1);
    };
    addEventListener('keydown', f); document.body.style.overflow = 'hidden';
    return () => { removeEventListener('keydown', f); document.body.style.overflow = ''; };
  }, [say, step]);
  const w = item && by.get(item.e);
  const [found, setFound] = useState<Found | null>(null);
  useEffect(() => {
    setFound(null);
    if (!item || !w || !ready) return;
    let on = true;
    find(w, item, near(w, local)).then((f) => {
      if (!on) return;
      setFound(f);
      // The next question, while this one is being answered.
      const at = list.indexOf(item), next = [...list.slice(at + 1), ...list.slice(0, at)].find((x) => all || !answered(x)), v = next && by.get(next.e);
      if (next && v) void find(v, next, near(v, local));
    });
    return () => { on = false; };
  }, [item?.id, w, ready]); // eslint-disable-line
  const total = (g: Group) => items.filter((x) => x.g === g), side = all ? list : left;
  return (
    <div className="fixed inset-x-0 bottom-0 top-[53px] z-20 grid grid-cols-[330px_1fr_1fr] bg-white max-[1000px]:grid-cols-1 max-[1000px]:overflow-auto">
      <aside className="flex min-h-0 flex-col border-r border-ink-200 max-[1000px]:border-b">
        <div className="space-y-2 border-b border-ink-200 p-3">
          <select className="champ w-full" aria-label="Questions" value={group} onChange={(e) => { first.current = false; setGroup(e.target.value as Group); setId(''); history.replaceState(null, '', location.pathname); }}>
            {(Object.keys(GROUP) as Group[]).map((g) => { const t = total(g); return <option key={g} value={g}>{GROUP[g]}: {t.filter((x) => !answered(x)).length.toLocaleString('en-US')} left of {t.length.toLocaleString('en-US')}</option>; })}
          </select>
          <div className="flex items-center gap-3"><input className="champ min-w-0 flex-1" type="search" placeholder="E445, pendulum…" aria-label="Search the questions" value={q} onChange={(e) => setQ(e.target.value)} /><label className="flex items-center gap-1.5 text-[13px] text-ink-600"><input type="checkbox" checked={all} onChange={(e) => setAll(e.target.checked)} />Answered too</label></div>
        </div>
        {error && <p role="alert" className="border-b border-alerte-200 bg-alerte-50 px-4 py-2 text-[13px] text-alerte-700">{error}</p>}
        {item ? (
          <div className="overflow-auto border-b border-ink-200 p-4">
            <p className="text-[12.5px] text-ink-500"><b className="mr-1.5 text-sm text-brand-700">{short(item.e)}</b>{item.p && `p. ${item.p}`}{item.sec && `, ${item.sec}`}{w && ` · ${w.year}`}</p>
            <p className="truncate font-serif text-[13.5px] italic text-ink-500" title={w?.title}>{w?.title}</p>
            {item.h ? <p className="mt-3 text-[15px] leading-relaxed text-ink-600">…{item.before}<Html key={item.id} h={item.h} className="rounded bg-encours-100 px-1 font-semibold text-ink-900" />{item.after}…</p> : <p className="mt-3 text-[15px] leading-relaxed">{item.claim}</p>}
            {found?.place?.boxes.length ? <Crop found={found} /> : <p className="mt-3 text-[13px] text-ink-500">{found ? found.why : 'Looking for the place on the scan…'}</p>}
            {!!found?.place?.boxes.length && !found.place.sure && <p className="mt-1 text-[12.5px] text-ink-500">Dashed: the probable place.</p>}
            <p className="mt-4 text-[14px] font-semibold">{item.ask}</p>
            <textarea className="champ mt-2 w-full" rows={2} placeholder={item.g === 'doubt' ? 'What the scan has, if it is not that' : 'What the page has, or a remark'} aria-label="Note" value={note} onChange={(e) => setNote(e.target.value)} />
            <div className="mt-2 grid gap-1.5">
              {([['yes', item.yes], ['no', item.no], ['unsure', 'I cannot tell']] as [Verdict, string][]).map(([v, t], k) => <button key={v} type="button" disabled={!answers} aria-pressed={saved?.v === v} onClick={() => say(v)} className={`bouton !justify-start !text-left ${saved?.v === v ? { yes: '!border-relu-600 !bg-relu-50 !text-relu-700', no: '!border-alerte-600 !bg-alerte-50 !text-alerte-700', unsure: '!border-ink-500 !bg-ink-100' }[v] : ''}`}><kbd className="mr-2 text-[12px] text-ink-500">{k + 1}</kbd>{t}</button>)}
            </div>
            <p className="mt-3 flex flex-wrap gap-x-4 gap-y-1 text-[13px]"><button type="button" className="lien" onClick={() => step(-1)}>‹ Previous</button><button type="button" className="lien" onClick={() => step(1)}>Next ›</button>{saved && <button type="button" className="lien" onClick={() => { put(item, null); setNote(''); }}>Take back</button>}<a className="lien" href={read(item.e, item.p)} target="_blank" rel="noreferrer">In the reader</a>{item.g === 'proved' && w?.lean.map((f) => <a key={f} className="lien" href={`${PROOFS}/blob/main/${f}`} target="_blank" rel="noreferrer">Lean ↗</a>)}</p>
          </div>
        ) : <p className="p-4 text-sm text-ink-500">{items.length ? 'Nothing with these words.' : 'Loading…'}</p>}
        <ul className="min-h-40 flex-1 overflow-auto text-[13px]">
          {side.slice(0, 300).map((x) => { const a = answers?.[x.id]?.v; return <li key={x.id}><button type="button" aria-current={x.id === item?.id || undefined} onClick={() => go(x)} className={`flex w-full gap-2 px-4 py-1.5 text-left hover:bg-ink-100 ${x.id === item?.id ? 'bg-ink-100 font-medium' : ''}`}><span className="w-20 shrink-0 text-brand-700">{short(x.e)}{x.p && <span className="text-ink-500"> {x.p}</span>}</span><span className="min-w-0 flex-1 truncate text-ink-600">{x.claim || `${x.before!.slice(-24)}[ ]${x.after}`}</span>{a && <span className={{ yes: 'text-relu-700', no: 'text-alerte-700', unsure: 'text-ink-500' }[a]}>{{ yes: '✓', no: '✗', unsure: '?' }[a]}</span>}</button></li>; })}
          {side.length > 300 && <li className="px-4 py-2 text-ink-500">and {(side.length - 300).toLocaleString('en-US')} more: search for a work to shorten the list</li>}
          {!side.length && !!list.length && <li className="px-4 py-2 text-ink-600">All answered here.</li>}
        </ul>
      </aside>
      {item && w ? <Beside key={`${w.e}/${item.part ?? item.p}`} work={w} item={item} local={near(w, local)} found={found} /> : <p className="p-6 text-sm text-ink-500">Loading…</p>}
    </div>
  );
}

/** Brings the first box into view when it is drawn. */
const show = (el: HTMLDivElement | null) => el?.scrollIntoView({ block: 'center', inline: 'nearest' });

/** The text at the page of the question, and the scan of the page one is reading. */
function Beside({ work, item, local, found }: { work: Work; item: Item; local: boolean; found: Found | null }) {
  const [text, setText] = useState<Text | null>(null), [at, setAt] = useState(0), [missing, setMissing] = useState(false);
  const box = useRef<HTMLDivElement>(null), body = useRef<HTMLDivElement>(null);
  useEffect(() => {
    let on = true;
    textOf(work, item).then((t) => { if (on) { setText(t.text); setMissing(t.missing); } });
    return () => { on = false; };
  }, [work, item]);
  useMath(body, text, box);
  const call = found?.place?.call, boxes = found && at === found.k ? found.place?.boxes : undefined;
  const over = boxes?.length ? <>{boxes.map((b, k) => <div key={k} ref={k ? undefined : show} className={`pointer-events-none absolute rounded-sm border-2 border-[#c2620c] bg-[#f59e0b]/15 ${found!.place!.sure ? '' : 'border-dashed'}`} style={{ left: `${(b.x - 0.006) * 100}%`, top: `${(b.y - 0.003) * 100}%`, width: `${(b.w + 0.012) * 100}%`, height: `${(b.h + 0.006) * 100}%` }} />)}</> : null;
  useEffect(() => {
    if (!text || !body.current || !box.current) return;
    const b = box.current, root = body.current, mark = item.i != null ? root.querySelectorAll<HTMLElement>(MARKS)[item.i] : call != null ? root.querySelector<HTMLElement>(`.call[data-n="${call}"]`) : null;
    const k = Math.max(0, text.pages.findIndex((x) => x[0] === item.p)), page = root.querySelector<HTMLElement>(`#p${k}`), el = mark ?? page;
    setAt(k);
    mark?.classList.add('cible');
    page?.classList.add('ici');
    const go = () => { if (el) b.scrollTop += el.getBoundingClientRect().top - b.getBoundingClientRect().top - (mark ? b.clientHeight / 3 : 14); };
    go();
    // Formulas above the place change height as they are set.
    const ts = [60, 250, 700].map((ms) => setTimeout(go, ms)), stop = () => ts.forEach(clearTimeout);
    b.addEventListener('wheel', stop, { once: true });
    return () => { stop(); mark?.classList.remove('cible'); page?.classList.remove('ici'); };
  }, [text, item.id, call]); // eslint-disable-line
  const cur = text?.pages[at];
  const turn = (d: number) => setAt((k) => Math.min(Math.max(0, k + d), (text?.pages.length ?? 1) - 1));
  return (
    <>
      <div className="flex min-h-0 min-w-0 flex-col border-r border-ink-200 max-[1000px]:h-[70vh]">
        <p className="border-b border-ink-200 px-4 py-2 text-[13px] text-ink-500">{missing ? `Page ${item.p} was not found in the text: this is its beginning` : 'Transcription'}</p>
        <div ref={box} className="min-h-0 flex-1 overflow-y-auto px-6 py-5" tabIndex={0}>{text ? <div ref={body} className="texte"><Content text={text} of="transcription" /></div> : <p className="text-sm text-ink-500">Loading the text…</p>}</div>
      </div>
      <div className="flex min-h-0 min-w-0 flex-col max-[1000px]:h-[80vh]">
        <p className="flex items-center gap-2 border-b border-ink-200 px-3 py-1 text-[13px] text-ink-500"><button type="button" className="bouton !px-2.5 !py-0.5" onClick={() => turn(-1)} aria-label="Previous page of the scan">‹</button><span>p. {cur?.[0]}{local && ', from this computer'}</span><button type="button" className="bouton !px-2.5 !py-0.5" onClick={() => turn(1)} aria-label="Next page of the scan">›</button></p>
        <div className="min-h-0 flex-1">{cur && <Facsimile work={work} printed={cur[0]} n={cur[1] == null ? null : Number(cur[1])} local={local} over={over} />}</div>
      </div>
    </>
  );
}
