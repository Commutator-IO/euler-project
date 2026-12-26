/** Where a passage of the transcription stands on the scan: the page's text and the words recognised on the image are aligned, letter by letter. */
export type Word = [text: string, line: number, x: number, y: number, w: number, h: number];
export type Box = { x: number; y: number; w: number; h: number };
export type Place = { boxes: Box[]; sure: boolean; call?: number };
type Stream = { s: string; raw: string; at: number[]; marks: Map<number, [number, number]>; calls: Map<number, number>; displays: [number, number][] };

/** One letter for those that recognition takes for each other in old type: long s and f, u and v, i, j, l and 1. */
const same = (c: string) => (/[sfſ]/.test(c) ? 's' : /[uv]/.test(c) ? 'u' : /[ijl1|]/.test(c) ? 'i' : c === '0' ? 'o' : c);
export const letters = (t: string) => [...t.normalize('NFD').toLowerCase().replace(/æ/g, 'ae').replace(/œ/g, 'oe').replace(/ß/g, 'ss')].filter((c) => /[a-zſ0-9|]/.test(c)).map(same).join('');
const entity = (t: string) => t.replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&amp;/g, '&');
const OPEN = '\u0001', SHUT = '\u0002';
/** A formula as the letters and figures one sees, the doubtful ones between two signs. */
function formula(x: string): string {
  let s = entity(x);
  for (let a: number; (a = s.search(/\\htmlClass\{(unc|ill)\}\{/)) >= 0;) {
    const b = s.indexOf('}{', a) + 2; let d = 1, j = b;
    for (; j < s.length && d; j++) { if (s[j] === '\\') j++; else if (s[j] === '{') d++; else if (s[j] === '}') d--; }
    s = s.slice(0, a) + OPEN + s.slice(b, j - 1) + SHUT + s.slice(j);
  }
  return s.replace(/\\def\\arraystretch\{[^}]*\}|\\(?:begin|end)\{[a-z*]+\}(?:\{[lcr|]+\})?|\\htmlClass\{[a-z]+\}|\\(?:h|v)space\*?\{[^}]*\}/g, ' ').replace(/\\(log|sin|cos|tang?|cot|sec|arc|exp|lim|max|min)(?![A-Za-z])/g, ' $1 ').replace(/\\[A-Za-z]+/g, ' ');
}
/** The text of page `k` of a part. The marks are numbered through the part, as the list of doubtful readings numbers them. */
function stream(html: string, k: number): Stream {
  const out: Stream = { s: '', raw: '', at: [], marks: new Map(), calls: new Map(), displays: [] };
  let page = 0, mark = 0, depth: { tag: string; mark: number; at: number; n: number }[] = [];
  const add = (t: string) => { for (const c of t) { const l = letters(c); if (page === k) { out.raw += c; for (let i = 0; i < c.length; i++) out.at.push(out.s.length); out.s += l; } } };
  for (const m of html.matchAll(/<a class="pg" id="p(\d+)"[^>]*>.*?<\/a>|<sup class="call" data-n="(\d+)"[^>]*>.*?<\/sup>|<span class="m( d)?[^"]*" data-x="([^"]*)"><\/span>|<span class="(unc|ill)"[^>]*>|<(\/?)span[^>]*>|<[^>]*>|[^<]+/gs)) {
    if (m[1] != null) { page = Number(m[1]); if (page > k) break; } else if (m[2]) { if (page === k) out.calls.set(Number(m[2]), out.s.length); } else if (m[4] != null) {
      const x = formula(m[4]), from = out.s.length, has = x.includes(OPEN);
      add(' ');
      let a = -1, b = -1;
      for (const c of x) { if (c === OPEN) { if (a < 0) a = out.s.length; } else if (c === SHUT) b = out.s.length; else add(c); }
      add(' ');
      if (has) { if (page === k) out.marks.set(mark, [a, b]); mark++; }
      if (m[3] && page === k) out.displays.push([from, out.s.length]);
    } else if (m[5]) depth.push({ tag: 'mark', mark: mark++, at: out.s.length, n: page });
    else if (m[6] === '') depth.push({ tag: '', mark: -1, at: 0, n: page });
    else if (m[6] === '/') { const d = depth.pop(); if (d?.tag && page === k) out.marks.set(d.mark, [d.n === k ? d.at : 0, out.s.length]); } else if (m[0][0] === '<') add(' ');
    else add(entity(m[0]));
  }
  return out;
}

/** For each letter of `a`, its place in `b`, or -1. */
function align(a: string, b: string): Int32Array {
  const n = a.length, m = b.length, to = new Int32Array(n).fill(-1), step = new Uint8Array((n + 1) * (m + 1));
  let prev = new Int32Array(m + 1), row = new Int32Array(m + 1);
  for (let j = 1; j <= m; j++) step[j] = 2;
  for (let i = 1; i <= n; i++) {
    row[0] = -i; step[i * (m + 1)] = 1;
    for (let j = 1; j <= m; j++) {
      const d = prev[j - 1] + (a[i - 1] === b[j - 1] ? 2 : -1), u = prev[j] - 1, l = row[j - 1] - 1;
      const v = Math.max(d, u, l);
      row[j] = v; step[i * (m + 1) + j] = v === d ? 0 : v === u ? 1 : 2;
    }
    [prev, row] = [row, prev];
  }
  for (let i = n, j = m; i > 0;) { const t = step[i * (m + 1) + j]; if (t === 0) { i--; j--; if (a[i] === b[j]) to[i] = j; } else if (t === 1) i--; else j--; }
  return to;
}

function matcher(st: Stream, words: Word[]) {
  let s = ''; const owner: number[] = [];
  words.forEach((w, k) => { for (const c of letters(w[0])) { s += c; owner.push(k); } });
  const to = align(st.s, s), hit = words.map(() => [] as number[]), size = words.map((w) => letters(w[0]).length);
  let found = 0;
  to.forEach((j, i) => { if (j >= 0) { found++; hit[owner[j]].push(i); } });
  // A word one can rely on: most of its letters are found, close together in the text.
  const good = words.map((_, k) => size[k] >= 3 && hit[k].length >= 0.65 * size[k] && hit[k].at(-1)! - hit[k][0] <= size[k] + 2);
  const boxes = (list: number[]) => {
    const by = new Map<number, Box>();
    for (const k of list) {
      const [, line, x, y, w, h] = words[k], o = by.get(line);
      if (!o) by.set(line, { x, y, w, h });
      else { const r = Math.max(o.x + o.w, x + w), d = Math.max(o.y + o.h, y + h); o.x = Math.min(o.x, x); o.y = Math.min(o.y, y); o.w = r - o.x; o.h = d - o.y; }
    }
    return [...by.values()];
  };
  const range = (a: number, b: number): { boxes: Box[]; sure: boolean } | null => {
    if (st.s.length < 20 || found / st.s.length < 0.35) return null;
    let before = -1, after = words.length;
    const inside: number[] = [];
    words.forEach((_, k) => { if (!good[k]) return; const f = hit[k][0], l = hit[k].at(-1)! + 1; if (l <= a) before = Math.max(before, k); else if (f >= b) after = Math.min(after, k); else inside.push(k); });
    if (inside.length && Math.min(...inside.map((k) => hit[k][0])) <= a + 1 && Math.max(...inside.map((k) => hit[k].at(-1)!)) >= b - 2) return { boxes: boxes(inside), sure: true };
    if (after <= before) return null;
    // What is left between the reliable words before and after it.
    const list = words.map((_, k) => k).filter((k) => k > before && k < after);
    if (list.length) {
      const found = boxes(list), top = Math.min(...found.map((q) => q.y)), foot = Math.max(...found.map((q) => q.y + q.h)), left = Math.min(...found.map((q) => q.x));
      if (found.length <= 4 + (b - a) / 40) return { boxes: found, sure: list.length <= 4 + (b - a) / 4 };
      // A tall formula: one box round all of it.
      return foot - top < 0.4 ? { boxes: [{ x: left, y: top, w: Math.max(...found.map((q) => q.x + q.w)) - left, h: foot - top }], sure: false } : null;
    }
    const p = words[before], q = words[after];
    if (!p || !q) return null;
    if (Math.abs(p[3] - q[3]) < p[5] / 2 && q[2] > p[2]) { const x = p[2] + p[4] - 0.01, y = Math.min(p[3], q[3]); return { boxes: [{ x, y, w: Math.max(0.03, q[2] + 0.01 - x), h: Math.max(p[5], q[5]) }], sure: true }; }
    // A formula that was not recognised at all: the space between the two lines, or the end of one and the start of the next.
    const top = p[3] + p[5], foot = q[3], left = Math.min(...words.map((w) => w[2])), right = Math.max(...words.map((w) => w[2] + w[4]));
    return foot - top > 0.4 || foot < p[3] ? null : foot - top > p[5] * 0.6 ? { boxes: [{ x: left, y: top, w: right - left, h: foot - top }], sure: false } : { boxes: boxes([before, after]), sure: false };
  };
  return { range, rate: found / Math.max(1, st.s.length) };
}

export const around = (b: Box[]): Box => { const x = Math.min(...b.map((q) => q.x)), y = Math.min(...b.map((q) => q.y)); return { x, y, w: Math.max(...b.map((q) => q.x + q.w)) - x, h: Math.max(...b.map((q) => q.y + q.h)) - y }; };

const STOP = new Set('the and that this with from for not but are was its one two said has have which read here there than then when they would should value formula euler number true false wrong print printed page line also only into does same first second'.split(' '));
/** The figures, words and short formulas of a sentence, to compare two of them. */
const tokens = (t: string) => new Set((t.normalize('NFKC').toLowerCase().match(/\d+(?:[.,]\d+)*|\p{L}{3,}/gu) ?? []).map((x) => x.replace(/,/g, '.')).filter((x) => !STOP.has(x)));
const weight = (x: string) => (/^\d/.test(x) ? (x.length >= 4 ? 4 : x.length >= 2 ? 2 : 0.5) : 1);
const shared = (a: Set<string>, b: Set<string>) => [...a].reduce((n, x) => n + (b.has(x) ? weight(x) : 0), 0);

type Page = { html: string; notes: { k: number; h: string }[] };
/** `i` is the number of a doubtful reading; without it, the passage is looked for with the words of the claim. */
export function locate(text: Page, k: number, words: Word[], q: { i?: number; claim: string }): Place | null {
  const st = stream(text.html, k), m = matcher(st, words);
  if (q.i != null) { const r = st.marks.get(q.i); return r ? m.range(...r) : null; }
  const plain = st.raw.toLowerCase();
  const span = (a: number, b: number, call?: number): Place | null => { const r = m.range(a, Math.max(b, a + 1)); return r ? { boxes: r.boxes.length > 1 ? [around(r.boxes)] : r.boxes, sure: false, call } : call != null ? { boxes: [], sure: false, call } : null; };
  // The words the claim quotes.
  for (const c of q.claim.matchAll(/[«"“]\s*([^»"”]{6,}?)\s*[»"”]/g)) { const s = letters(c[1]), at = s.length >= 6 ? st.s.indexOf(s) : -1; if (at >= 0) return span(at, at + s.length); }
  const want = tokens(q.claim);
  // A note of the transcription that speaks of the same thing: the passage ends where the note is called.
  let best: [number, number] | null = null;
  for (const n of text.notes) if (st.calls.has(n.k)) { const v = shared(want, tokens(entity(n.h.replace(/<span class="m[^"]*" data-x="([^"]*)"><\/span>/g, (_, x: string) => ` ${formula(x)} `).replace(/<[^>]*>/g, ' ')))) / Math.sqrt(4 + tokens(n.h).size / 8); if (!best || v > best[0]) best = [v, n.k]; }
  if (best && best[0] >= 0.9) {
    const end = st.calls.get(best[1])!, d = st.displays.find(([a, b]) => b <= end && b >= end - 1 && b - a > 3);
    return d ? span(Math.max(d[0], d[1] - 160), d[1], best[1]) : span(Math.max(0, end - 70), end, best[1]);
  }
  // The place with most of the claim's figures close together: one of three digits or more, or two smaller ones.
  const seen = [...plain.matchAll(/\d+(?:[.,]\d+)*/g)].map((x) => ({ v: x[0].replace(/,/g, '.'), a: x.index, b: x.index + x[0].length })).filter((x) => x.v.length >= 2 && want.has(x.v));
  let top: { v: number; a: number; b: number } | null = null;
  for (const x of seen) { const set = seen.filter((y) => y.a >= x.a && y.b <= x.a + 140), v = [...new Set(set.map((y) => y.v))].reduce((n, y) => n + (y.length >= 3 ? 4 : 2), 0); if (!top || v > top.v) top = { v, a: x.a, b: set.at(-1)!.b }; }
  if (top && top.v >= 4) return span(st.at[top.a], st.at[top.b - 1] + 1);
  const sec = /§+\s*(\d+)/.exec(q.claim), at = sec ? plain.search(new RegExp(`(§\\.?\\s*|^|\\s)${sec[1]}\\.\\s`)) : -1;
  return at >= 0 ? span(st.at[at], Math.min(st.s.length, st.at[at] + 60)) : null;
}
