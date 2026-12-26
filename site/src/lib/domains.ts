import type { Work } from './data.ts';

/** The Euler Archive files the works under some thirty subjects; eight groups of them, in a fixed order of colour. */
export const DOMAINS: { name: string; color: string; topics: string[] }[] = [
  { name: 'Number theory and algebra', color: '#257de0', topics: ['Number Theory', 'Theory of Equations', 'Algebra', 'Basic School Arithmetic'] },
  { name: 'Analysis', color: '#f47230', topics: ['Infinite Series', 'Integration', 'Differential Equations', 'Elliptic Integrals', 'Differential Calculus', 'Calculus of Variations'] },
  { name: 'Geometry and combinatorics', color: '#00b894', topics: ['Geometry', 'Combinatorics and Probability'] },
  { name: 'Mechanics', color: '#f2a600', topics: ['General Mechanics', 'Mechanics of Rigid Bodies', 'Mechanics of Elastic Bodies'] },
  { name: 'Fluids, ships and machines', color: '#ee7fac', topics: ['Fluid Mechanics', 'Naval Science', 'Theory of Machines', 'Tides and Geophysics'] },
  { name: 'Astronomy', color: '#008a17', topics: ['Eclipses and Parallax', 'Motion of Planets and Comets', 'Solar and Lunar Motion', 'Astronomical Perturbation', 'Astronomical Precession and Nutation', 'Astrophysics'] },
  { name: 'Optics and physics', color: '#6a4ce2', topics: ['Optics', 'Acoustics', 'Heat, Electricity, and Magnetism', 'General Physics and Astronomy'] },
  { name: 'Letters and philosophy', color: '#ec4647', topics: ['Letters', 'Philosophy/Theology'] },
];
const BY = new Map(DOMAINS.flatMap((d, i) => d.topics.map((t) => [t, i] as const)));
export const domainOf = (w: Work) => BY.get(w.topics[0] ?? '') ?? 7;
export const language = (w: Work) => (w.lang ?? 'Not stated').replace(/\?/g, '').split(',')[0].trim();
