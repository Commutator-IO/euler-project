import type { PDFDocumentProxy, RenderTask } from 'pdfjs-dist';
import { useEffect, useRef, useState } from 'react';
import { BASE, type Scan, type Work, catalogue } from '../lib/data.ts';

/** Where the PDFs of the Euler Archive can be read from: this origin while developing, a relay once deployed. */
const RELAY: string | null = import.meta.env.DEV ? '/scan/' : import.meta.env.VITE_RELAY ? `${String(import.meta.env.VITE_RELAY).replace(/\/$/, '')}/scan/` : null;
const EA = (e: string) => `http://eulerarchive.maa.org/docs/originals/${e}.pdf`;
/** Browsers turn http into https, where that server has nothing: a link has to go to the copy kept by the Wayback Machine. */
const kept = (w: Work) => (w.scan.k === 'ea' && w.scan.at ? `https://web.archive.org/web/${w.scan.at}id_/${EA(w.e)}` : null);

/** The address of a page's image at the library, or null where there is none. */
function image(s: Scan, printed: string, n: number | null, w: number): string | null {
  if (s.k === 'dta') return n == null ? null : `https://www.deutschestextarchiv.de/media/images/${s.id}/${s.id}_${String(n).padStart(4, '0')}_1600px.jpg`;
  if (s.k !== 'ia' && s.k !== 'bsb') return null;
  if (n == null && s.printed == null) return null;
  if (s.max && n! > s.max) return null;
  if (s.k === 'bsb') return `https://api.digitale-sammlungen.de/iiif/image/v2/${s.id}_${String(n! + (s.off ?? 0)).padStart(5, '0')}/full/${w},/0/default.jpg`;
  const k = s.map ? s.map[n! - 1] : s.printed != null ? Number(printed) + s.printed : n! + (s.off ?? 0);
  return Number.isInteger(k) && k >= 0 ? `https://archive.org/download/${s.id}/page/n${k}_w${w}.jpg` : null;
}
function origin(w: Work, n: number | null): { label: string; href: string } {
  const s = w.scan;
  if (s.k === 'ia') return { label: 'Internet Archive', href: `https://archive.org/details/${s.id}` };
  if (s.k === 'bsb') return { label: 'Bayerische Staatsbibliothek', href: `https://www.digitale-sammlungen.de/en/view/${s.id}?page=${(n ?? 1) + (s.off ?? 0)}` };
  if (s.k === 'dta') return { label: 'Deutsches Textarchiv, SUB Göttingen', href: `https://www.deutschestextarchiv.de/book/view/${s.id}?p=${n ?? 1}` };
  if (s.k === 'ea') return { label: 'Euler Archive', href: catalogue(w.n) };
  return { label: 'the library’s site', href: s.k === 'link' ? s.url : '' };
}

/** `local`: the scan is on this computer, and the development server gives it. */
export function Facsimile({ work, printed, n, local = false, over }: { work: Work; printed: string; n: number | null; local?: boolean; over?: React.ReactNode }) {
  const [zoom, setZoom] = useState(1);
  const src = image(work.scan, printed, n, 1200);
  const from = origin(work, n);
  return (
    <div className="flex h-full min-h-0 flex-col bg-ink-100">
      <div className="flex items-center gap-2 border-b border-ink-200 bg-white px-3 py-1.5 text-[13px] text-ink-500">
        <span className="min-w-0 truncate">Scan: <a className="lien" href={from.href} target="_blank" rel="noreferrer">{from.label}</a>{n != null && work.scan.k === 'ea' && <span>, PDF page {n}</span>}</span>
        <span className="ml-auto flex gap-1">
          <button type="button" className="bouton !px-2.5 !py-0.5" onClick={() => setZoom((z) => Math.max(0.5, z - 0.25))} aria-label="Smaller">−</button>
          <button type="button" className="bouton !px-2.5 !py-0.5" onClick={() => setZoom((z) => Math.min(3, z + 0.25))} aria-label="Larger">+</button>
        </span>
      </div>
      <div className="min-h-0 flex-1 overflow-auto p-3">
        {src ? <Leaf key={src} src={src} alt={`Scan of page ${printed}`} zoom={zoom} over={over} />
          : (local || work.scan.k === 'ea') && RELAY && n != null ? <Pdf url={`${RELAY}${work.e}.pdf`} direct={kept(work) ? `${kept(work)}#page=${n}` : catalogue(work.n)} n={n} zoom={zoom} over={over} />
          : <Elsewhere href={kept(work) ? `${kept(work)}#page=${n ?? 1}` : from.href} other={kept(work) ? from.href : null} n={work.scan.k === 'ea' ? n : null} printed={printed} />}
      </div>
    </div>
  );
}

function Leaf({ src, alt, zoom, over }: { src: string; alt: string; zoom: number; over?: React.ReactNode }) {
  const [state, set] = useState<'wait' | 'ok' | 'no'>('wait');
  return (
    <>
      {state === 'wait' && <p className="p-6 text-center text-sm text-ink-500">Loading the scan from the library…</p>}
      {state === 'no' && <p className="p-6 text-center text-sm text-ink-600">The library did not send this page. <a className="lien" href={src} target="_blank" rel="noreferrer">Try it directly</a></p>}
      <div className="relative mx-auto" style={{ width: `${zoom * 100}%`, display: state === 'no' ? 'none' : undefined }}><img src={src} alt={alt} onLoad={() => set('ok')} onError={() => set('no')} className="w-full max-w-none bg-white shadow" />{state === 'ok' && over}</div>
    </>
  );
}

function Elsewhere({ href, other, n, printed }: { href: string; other: string | null; n: number | null; printed: string }) {
  return (
    <div className="mx-auto mt-10 max-w-sm text-center text-sm leading-relaxed text-ink-600">
      <p>This scan cannot be shown inside the page: its server does not allow it.</p>
      <p className="mt-4"><a className="bouton" href={href} target="scan" rel="noreferrer">{other ? `Open the scan at p. ${printed}` : n != null ? 'Open its page at the Euler Archive' : 'Open the scan'} ↗</a></p>
      {other && <p className="mt-3 text-[13px] text-ink-500">The copy kept by the Wayback Machine, which is sometimes slow. The same PDF is at the <a className="lien" href={other} target="_blank" rel="noreferrer">Euler Archive</a>{n != null && `, where this is its page ${n}`}.</p>}
      {!other && n != null && <p className="mt-3">Download the PDF there: p. {printed} is its page {n}.</p>}
      <p className="mt-3 text-[13px] text-ink-500">It opens in a window of its own, which can be kept beside this one.</p>
    </div>
  );
}

/** A page as a picture of its own: the address of its image, or a canvas drawn from the PDF. */
export async function picture(work: Work, printed: string, n: number | null, local: boolean): Promise<{ src: string } | { canvas: HTMLCanvasElement } | null> {
  const src = image(work.scan, printed, n, 1200);
  if (src) return { src };
  if (!(local || work.scan.k === 'ea') || !RELAY || n == null) return null;
  const doc = await pdf(`${RELAY}${work.e}.pdf`), page = await doc.getPage(Math.min(n, doc.numPages));
  const viewport = page.getViewport({ scale: 1500 / page.getViewport({ scale: 1 }).width }), canvas = document.createElement('canvas');
  canvas.width = viewport.width; canvas.height = viewport.height;
  await page.render({ canvas, viewport }).promise;
  return { canvas };
}

const docs = new Map<string, Promise<PDFDocumentProxy>>();
/** The last two PDFs are kept open. */
function pdf(url: string): Promise<PDFDocumentProxy> {
  let p = docs.get(url);
  if (!p) { for (const k of [...docs.keys()].slice(0, -1)) docs.delete(k); p = open(url); p.catch(() => docs.delete(url)); docs.set(url, p); }
  return p;
}
async function open(url: string) {
  const pdfjs = await import('pdfjs-dist');
  pdfjs.GlobalWorkerOptions.workerSrc = (await import('pdfjs-dist/build/pdf.worker.min.mjs?url')).default;
  const dir = `${BASE}pdfjs/`;
  return pdfjs.getDocument({ url, disableAutoFetch: true, disableStream: true, wasmUrl: `${dir}wasm/`, iccUrl: `${dir}iccs/`, standardFontDataUrl: `${dir}standard_fonts/` }).promise;
}

function Pdf({ url, direct, n, zoom, over }: { url: string; direct: string; n: number; zoom: number; over?: React.ReactNode }) {
  const box = useRef<HTMLDivElement>(null), canvas = useRef<HTMLCanvasElement>(null);
  const [state, set] = useState<'wait' | 'ok' | 'no'>('wait');
  useEffect(() => {
    let on = true, task: RenderTask | null = null;
    set('wait');
    pdf(url).then(async (doc) => {
      const page = await doc.getPage(Math.min(n, doc.numPages));
      if (!on || !box.current || !canvas.current) return;
      const v1 = page.getViewport({ scale: 1 }), width = (box.current.clientWidth || 600) * zoom, ratio = Math.min(devicePixelRatio || 1, 2);
      const viewport = page.getViewport({ scale: (width * ratio) / v1.width });
      canvas.current.width = viewport.width; canvas.current.height = viewport.height; canvas.current.style.width = `${width}px`;
      task = page.render({ canvas: canvas.current, viewport });
      await task.promise;
      if (on) set('ok');
    }).catch((e) => { if (on && e?.name !== 'RenderingCancelledException') set('no'); });
    return () => { on = false; task?.cancel(); };
  }, [url, n, zoom]);
  return (
    <div ref={box}>
      {state === 'wait' && <p className="p-6 text-center text-sm text-ink-500">Loading the scan from the Euler Archive…</p>}
      {state === 'no' && <p className="p-6 text-center text-sm text-ink-600">The scan did not load. <a className="lien" href={direct} target="scan" rel="noreferrer">Open it directly</a></p>}
      <div className="relative mx-auto w-fit"><canvas ref={canvas} hidden={state === 'no'} className="bg-white shadow" />{state === 'ok' && over}</div>
    </div>
  );
}
