import { useEffect, useState } from 'react';

export type Scan =
  | { k: 'ea'; at?: string }
  | { k: 'ia' | 'bsb'; id: string; off?: number; map?: number[]; printed?: number; max?: number }
  | { k: 'dta'; id: string }
  | { k: 'link'; url: string };
export type Part = { id: string; first?: string; last?: string; f: string; tr?: boolean };
export type Work = {
  e: string; n: number; title: string; en: string | null; source: string; year: number; written: number | null; lang: string | null; topics: string[]; oo: string | null;
  scan: Scan; lean: string[]; proofs: number; parts: Part[]; pages: number; words: number; sic: number; unc: number; sup: number; ill: number; notes: number; displays: number; inline: number; figs: number; pass: string | null;
};
export type Text = { html: string; notes: { k: number; h: string; page: number }[]; pages: [string, number | null][] };

/** A declaration of EulerArchivesProofs that names a page: pages, name, docstring, theorem or definition, file, line. */
export type Proof = { p: string; n: string; t: string; k: 't' | 'd'; f: string; l: number };
export type Proofs = { commit: string; l: Proof[] };

export const BASE = import.meta.env.BASE_URL;
export const REPO = 'https://github.com/Commutator-IO/euler-project';
export const PROOFS = 'https://github.com/Commutator-IO/EulerArchivesProofs';

const cache = new Map<string, Promise<unknown>>();
export function load<T>(f: string): Promise<T> {
  let p = cache.get(f);
  if (!p) {
    p = fetch(`${BASE}${f}`).then((r) => { if (!r.ok) throw new Error(`${f}: ${r.status}`); return r.json(); });
    p.catch(() => cache.delete(f));
    cache.set(f, p);
  }
  return p as Promise<T>;
}
export function useData<T>(f: string | null): T | null {
  const [v, set] = useState<{ f: string; d: T } | null>(null);
  useEffect(() => {
    if (!f) return;
    let on = true;
    load<T>(f).then((d) => on && set({ f, d }), () => undefined);
    return () => { on = false; };
  }, [f]);
  return v && v.f === f ? v.d : null;
}

/** "E026" as Eneström writes it: E26. */
export const short = (e: string) => e.replace(/^E0*/, 'E');
export const num = (n: number) => n.toLocaleString('en-US');
export const read = (e: string, p?: string | null) => `${BASE}?e=${short(e).slice(1)}${p ? `&p=${encodeURIComponent(p)}` : ''}`;
export const partOf = (id: string) => id.replace(/-.*/, '');
export const catalogue = (n: number) => `https://scholarlycommons.pacific.edu/euler-works/${n}/`;

/** Lower case, without accents, and with the Latin u/v and i/j as one: "serierum" finds "SERIERVM". */
export const fold = (s: string) => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/æ/g, 'ae').replace(/œ/g, 'oe').replace(/v/g, 'u').replace(/j/g, 'i');
