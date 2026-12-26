import { memo, useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { type Proofs, REPO, type Text, type Work, load, num, short, useData } from '../lib/data.ts';
import { Html, useMath } from '../lib/math.tsx';
import { Facsimile } from './Facsimile.tsx';
import { Lean, onPage as names } from './Lean.tsx';

/** One work: the transcription on the left, the scan of the same page on the right. */
export function Reader({ work, page, english, onClose, onPage }: { work: Work; page: string | null; english: boolean; onClose: () => void; onPage: (p: string, english: boolean) => void }) {
  const [part, setPart] = useState<number | null>(work.parts.length === 1 || !page ? 0 : null);
  const [want, setWant] = useState(page);
  const [i, setI] = useState(0);
  const [pane, setPane] = useState<'both' | 'text' | 'scan'>(innerWidth < 900 ? 'text' : 'both');
  const [bubble, setBubble] = useState<{ h: string; x: number; y: number } | null>(null);
  const box = useRef<HTMLDivElement>(null), body = useRef<HTMLDivElement>(null);
  const [wantEn, setEn] = useState(english), [lean, setLean] = useState(false);
  const tr = part != null && !!work.parts[part].tr, en = tr && wantEn;
  const text = useData<Text>(part == null ? null : `t/${en ? 'en/' : ''}${work.parts[part].id}.json`);
  const proofs = useData<Proofs>(work.proofs ? `l/${work.e}.json` : null);

  // A page asked for in a book: find the part that has it.
  useEffect(() => {
    const page = want;
    if (part != null || !page) return;
    let on = true;
    (async () => {
      for (let k = 0; k < work.parts.length; k++) { const t = await load<Text>(`t/${work.parts[k].id}.json`).catch(() => null); if (!on) return; if (t?.pages.some((p) => p[0] === page)) return setPart(k); }
      setPart(0);
    })();
    return () => { on = false; };
  }, [part, want, work]);

  useMath(body, text, box);
  const go = useCallback((k: number) => {
    const el = body.current?.querySelector<HTMLElement>(`#p${k}`), b = box.current;
    if (el && b) b.scrollTop += el.getBoundingClientRect().top - b.getBoundingClientRect().top - 14;
    setI(k);
  }, []);
  // Formulas above the place change height as they are set, so the place is taken again a few times.
  useLayoutEffect(() => {
    if (!text) return;
    const k = want ? Math.max(0, text.pages.findIndex((p) => p[0] === want)) : 0;
    if (k === 0) { if (box.current) box.current.scrollTop = 0; setI(0); return; }
    go(k);
    const ts = [60, 250, 700].map((ms) => setTimeout(() => go(k), ms));
    const stop = () => ts.forEach(clearTimeout);
    box.current?.addEventListener('wheel', stop, { once: true });
    return stop;
  }, [text, want, go]);

  const cur = text?.pages[Math.min(i, text.pages.length - 1)];
  useEffect(() => { if (cur) onPage(cur[0], en); }, [cur, onPage, en]);
  useEffect(() => { body.current?.querySelectorAll('.pg.ici').forEach((x) => x.classList.remove('ici')); body.current?.querySelector(`#p${i}`)?.classList.add('ici'); }, [i, text]);

  const frame = useRef(0);
  const onScroll = () => {
    setBubble(null);
    cancelAnimationFrame(frame.current);
    frame.current = requestAnimationFrame(() => {
      if (!box.current || !body.current) return;
      const top = box.current.getBoundingClientRect().top + 110;
      let k = 0;
      for (const el of body.current.querySelectorAll<HTMLElement>('.pg')) { if (el.getBoundingClientRect().top > top) break; k = Number(el.dataset.i); }
      setI(k);
    });
  };
  const step = useCallback((d: number) => {
    if (!text || part == null) return;
    const k = i + d;
    if (k >= 0 && k < text.pages.length) return go(k);
    const q = part + Math.sign(d);
    if (q >= 0 && q < work.parts.length) { setWant(null); setPart(q); }
  }, [text, part, i, go, work]);
  useEffect(() => {
    const f = (e: KeyboardEvent) => {
      if ((e.target as Element).closest?.('input,select,textarea')) return;
      if (e.key === 'Escape') onClose(); else if (e.key === 'ArrowRight') step(1); else if (e.key === 'ArrowLeft') step(-1);
    };
    addEventListener('keydown', f);
    document.body.style.overflow = 'hidden';
    return () => { removeEventListener('keydown', f); document.body.style.overflow = ''; };
  }, [onClose, step]);

  const click = (e: React.MouseEvent) => {
    const t = e.target as HTMLElement, call = t.closest<HTMLElement>('.call'), pg = t.closest<HTMLElement>('.pg');
    if (pg) return go(Number(pg.dataset.i));
    const k = call && Number(call.textContent?.replace(/\D/g, ''));
    const note = k && text?.notes.find((x) => x.k === k);
    if (note) { const r = call!.getBoundingClientRect(); setBubble({ h: note.h, x: Math.max(12, Math.min(r.left, innerWidth - 380)), y: r.bottom + 6 }); } else setBubble(null);
  };
  const report = useMemo(() => {
    const f = part == null ? '' : work.parts[part].f;
    if (en) return `${REPO}/issues/new?title=${encodeURIComponent(`English version of ${short(work.e)}, p. ${cur?.[0] ?? ''}`)}&body=${encodeURIComponent(`File: translations/${f}\nPage: ${cur?.[0] ?? ''}\n\nNow:\nBetter:\n`)}`;
    return `${REPO}/issues/new?title=${encodeURIComponent(`Reading in ${short(work.e)}, p. ${cur?.[0] ?? ''}`)}&body=${encodeURIComponent(`File: transcripts/${f}\nPage: ${cur?.[0] ?? ''}\n\nPrinted:\nTranscribed:\n`)}`;
  }, [work, part, cur, en]);
  const goTo = (p: string) => { const k = text?.pages.findIndex((x) => x[0] === p) ?? -1; if (k >= 0) go(k); else { setWant(p); setPart(null); } };
  const here = cur && proofs ? proofs.l.filter((d) => names(d.p, cur[0])).length : 0;

  return (
    <div role="dialog" aria-modal="true" aria-label={work.title} className="fixed inset-0 z-50 flex flex-col bg-white">
      <div className="flex flex-wrap items-center gap-x-3 gap-y-1.5 border-b border-ink-200 px-4 py-2">
        <button type="button" className="bouton" onClick={onClose}>← The works</button>
        <div className="min-w-0 flex-1 basis-60">
          <p className="truncate font-serif text-[16px] font-semibold" title={work.title}><span className="mr-2 text-brand-700">{short(work.e)}</span>{work.title}</p>
          <p className="truncate text-[12.5px] text-ink-500">{work.en ? `${work.en} · ` : ''}{work.source}{work.oo ? ` · Opera Omnia ${work.oo}` : ''}</p>
        </div>
        {work.parts.length > 1 && (
          <select className="champ" aria-label="Part" value={part ?? 0} onChange={(e) => { setWant(null); setPart(Number(e.target.value)); }}>
            {work.parts.map((p, k) => <option key={p.id} value={k}>{p.id.endsWith('-de') ? 'German original' : `Part ${k + 1}`}: pp. {p.first}–{p.last}</option>)}
          </select>
        )}
        <span className="flex items-center gap-1 text-sm">
          <button type="button" className="bouton !px-2.5" onClick={() => step(-1)} aria-label="Previous page">‹</button>
          <select className="champ tabular !px-2" aria-label="Page" value={i} onChange={(e) => go(Number(e.target.value))}>{text?.pages.map((p, k) => <option key={k} value={k}>p. {p[0]}</option>)}</select>
          <button type="button" className="bouton !px-2.5" onClick={() => step(1)} aria-label="Next page">›</button>
        </span>
        <span className="flex rounded-lg border border-ink-200 p-0.5 text-[13px]">
          {(['both', 'text', 'scan'] as const).map((p) => <button key={p} type="button" aria-pressed={pane === p} onClick={() => setPane(p)} className={`rounded-md px-2.5 py-1 ${pane === p ? 'bg-ink-900 text-white' : 'text-ink-600'} ${p === 'both' ? 'max-[900px]:hidden' : ''}`}>{{ both: 'Both', text: 'Text', scan: 'Scan' }[p]}</button>)}
        </span>
      </div>
      <div className={`grid min-h-0 flex-1 ${pane === 'both' ? 'grid-cols-2' : 'grid-cols-1'}`}>
        <div className={`flex min-h-0 min-w-0 flex-col ${pane === 'scan' ? 'hidden' : ''} ${pane === 'both' ? 'border-r border-ink-200' : ''}`}>
          <div className="flex flex-wrap items-center gap-x-3 border-b border-ink-200 px-4 py-1.5 text-[13px] text-ink-500">
            {tr && (
              <span className="flex rounded-md border border-ink-200 p-0.5" role="group" aria-label="Version">
                {([false, true] as const).map((v) => <button key={String(v)} type="button" aria-pressed={en === v} onClick={() => { if (cur) setWant(cur[0]); setEn(v); }} className={`rounded px-2 py-0.5 ${en === v ? 'bg-ink-900 text-white' : 'text-ink-600'}`}>{v ? 'English' : 'Original'}</button>)}
              </span>
            )}
            <span>{en ? 'English, in modern notation: a machine translation, not checked by a person' : 'Transcription, not checked by a person'}</span>
            <span className="ml-auto flex gap-3">
              {proofs && <button type="button" aria-expanded={lean} onClick={() => setLean((x) => !x)} className="rounded-full border border-relu-200 bg-relu-50 px-2 text-[12px] font-medium text-relu-700">Lean: {here ? `${here} on this page` : `${num(proofs.l.length)} in this work`}</button>}
              {part != null && <a className="lien" href={`${REPO}/blob/main/${en ? 'translations' : 'transcripts'}/${work.parts[part].f}`} target="_blank" rel="noreferrer">LaTeX</a>}
              <a className="lien" href={report} target="_blank" rel="noreferrer">Report a reading</a>
            </span>
          </div>
          <div ref={box} onScroll={onScroll} onClick={click} className="min-h-0 flex-1 overflow-y-auto px-5 py-6 sm:px-8" tabIndex={0}>
            {text ? (
              <div ref={body} className="texte mx-auto max-w-[44em]"><Content text={text} of={en ? 'translation' : 'transcription'} /></div>
            ) : <p className="text-sm text-ink-500">Loading the text…</p>}
          </div>
          {lean && proofs && cur && <Lean proofs={proofs} page={cur[0]} onGo={goTo} onClose={() => setLean(false)} />}
        </div>
        {pane !== 'text' && cur && <Facsimile work={work} printed={cur[0]} n={cur[1] == null ? null : Number(cur[1])} />}
      </div>
      {bubble && <div className="bulle !pointer-events-auto max-h-60 overflow-auto" style={{ left: bubble.x, top: Math.min(bubble.y, innerHeight - 180) }}><NoteText h={bubble.h} /></div>}
    </div>
  );
}

/** Kept apart, so that a change of page does not write the text again and undo its formulas. */
const NoteText = ({ h }: { h: string }) => <Html h={h} />;
export const Content = memo(function Content({ text, of }: { text: Text; of: string }) {
  const notes = useMemo(() => (text.notes.length ? `<hr style="margin:2em 0 1em"><p style="font:600 13px var(--font-sans)">Notes of the ${of} (${num(text.notes.length)})</p><ol class="notes">${text.notes.map((n) => `<li value="${n.k}">${n.h}</li>`).join('')}</ol>` : ''), [text, of]);
  const html = useMemo(() => ({ __html: text.html + notes }), [text, notes]);
  return <div dangerouslySetInnerHTML={html} />;
});
