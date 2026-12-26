import katex from 'katex';
import 'katex/dist/katex.min.css';
import { useEffect, useRef } from 'react';

const OPTIONS = { strict: false, trust: true, throwOnError: false, errorColor: '#726d5f' } as const;
// Asked for at once: the browser keeps a formula blank until its fonts are there.
for (const f of ['400 1em KaTeX_Main', 'italic 400 1em KaTeX_Math', '400 1em KaTeX_Size1', '400 1em KaTeX_Size2', '400 1em KaTeX_Script']) document.fonts.load(f).catch(() => undefined);

export function set(el: HTMLElement) {
  if (el.classList.contains('on')) return;
  el.classList.add('on');
  katex.render(el.dataset.x ?? '', el, { ...OPTIONS, displayMode: el.classList.contains('d') });
}

/** Typesets the formulas under `root` as they come near the screen: a work can have ten thousand of them. */
export function useMath(root: React.RefObject<HTMLElement | null>, key: unknown, scroller?: React.RefObject<HTMLElement | null>) {
  useEffect(() => {
    if (!root.current) return;
    const io = new IntersectionObserver((es) => { for (const e of es) if (e.isIntersecting) { io.unobserve(e.target); set(e.target as HTMLElement); } }, { root: scroller?.current ?? null, rootMargin: '900px 0px' });
    root.current.querySelectorAll<HTMLElement>('.m:not(.on)').forEach((x) => io.observe(x));
    return () => io.disconnect();
  }, [root, key, scroller]);
}

export function Html({ h, className }: { h: string; className?: string }) {
  const r = useRef<HTMLSpanElement>(null);
  useEffect(() => { r.current?.querySelectorAll<HTMLElement>('.m').forEach(set); }, [h]);
  return <span ref={r} className={className} dangerouslySetInnerHTML={{ __html: h }} />;
}

export function Tex({ x }: { x: string }) {
  const r = useRef<HTMLDivElement>(null);
  useEffect(() => { if (r.current) katex.render(x, r.current, { ...OPTIONS, displayMode: true }); }, [x]);
  return <div ref={r} className="overflow-x-auto overflow-y-hidden text-[15px]" />;
}
