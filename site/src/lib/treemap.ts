export type Rect<T> = { x: number; y: number; w: number; h: number; d: T };
/** Squarified treemap (Bruls, Huizing, van Wijk): `items` by falling value, laid out in the box. */
export function treemap<T>(items: { v: number; d: T }[], x: number, y: number, w: number, h: number): Rect<T>[] {
  const out: Rect<T>[] = [], l = items.filter((i) => i.v > 0).sort((a, b) => b.v - a.v);
  let left = l.reduce((s, i) => s + i.v, 0), k = 0;
  while (k < l.length && w > 0 && h > 0) {
    const side = Math.min(w, h), scale = (w * h) / left;
    let n = 1, sum = l[k].v;
    const worst = (s: number, a: number, b: number) => Math.max((side * side * a * scale) / (s * scale) ** 2, (s * scale) ** 2 / (side * side * b * scale));
    let best = worst(sum, l[k].v, l[k].v);
    while (k + n < l.length) { const s = sum + l[k + n].v, r = worst(s, l[k].v, l[k + n].v); if (r > best) break; sum = s; best = r; n++; }
    const depth = (sum * scale) / side;
    let o = 0;
    for (let i = k; i < k + n; i++) { const len = (l[i].v / sum) * side; out.push(w >= h ? { x, y: y + o, w: depth, h: len, d: l[i].d } : { x: x + o, y, w: len, h: depth, d: l[i].d }); o += len; }
    if (w >= h) { x += depth; w -= depth; } else { y += depth; h -= depth; }
    left -= sum; k += n;
  }
  return out;
}
