/**
 * The findings the site marks with a red lozenge, as the Grothendieck site marks its major open findings.
 *
 * Not every finding: only those of the weight of an article, chosen by hand from the rated list of
 * the project's issue 2 (eleven out of twenty and over). Three are the subject of an article on
 * Hexagon; for the others, whether the error is already known in the literature is still being searched.
 * Keyed by work and page as in data/findings.json.
 */
export type Major = { note: string; hexagon?: string };
export const MAJOR = new Map<string, Major>([
  ['E025/80', { note: 'The four-factor partial fractions', hexagon: '2612.01717' }],
  ['E445/64', { note: 'Theorem VI, false exactly for the primes 2, 3 and 5', hexagon: '2612.06781' }],
  ['E735/25', { note: 'One parabola too many', hexagon: '2612.07035' }],
  ['E098/134', { note: 'Corollaries on a⁴ + kb⁴, false exactly for k = 4t⁴' }],
  ['E098/139', { note: 'Corollaries on a⁴ + kb⁴, false exactly for k = 4t⁴' }],
  ['E098/144', { note: 'Corollaries on a⁴ + kb⁴, false exactly for k = 4t⁴' }],
  ['E120/107', { note: 'Saturn: the error of sign Euler looked for' }],
  ['E522/', { note: 'Continued fractions that converge, but not to the integral' }],
  ['E594/', { note: 'Continued fractions that converge, but not to the integral' }],
  ['E595/233', { note: 'Continued fractions that converge, but not to the integral' }],
  ['E730/', { note: 'Quartering a triangle: the limits are too narrow' }],
]);
export const major = (e: string, p: string) => MAJOR.get(`${e}/${p}`);
/** The works with at least one marked finding. */
export const MAJOR_WORKS = new Map<string, Major>([...MAJOR].map(([k, v]) => [k.split('/')[0], v]));

/** The red lozenge, drawn as on the Grothendieck mosaic. */
export const LOZENGE = '#d9532f';
export const Lozenge = ({ size = 12 }: { size?: number }) => (
  <svg viewBox="0 0 10 10" width={size} height={size} aria-hidden="true" className="inline-block shrink-0">
    <path d="M5 0.6 9.4 5 5 9.4 0.6 5Z" fill={LOZENGE} stroke="#fff" strokeWidth="1" />
  </svg>
);
