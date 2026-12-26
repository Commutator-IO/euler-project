import { lazy, StrictMode, Suspense } from 'react';
import { createRoot } from 'react-dom/client';
import { Footer, Header } from './components/Frame.tsx';
import './index.css';

/** A page of one's own, in site/desk, which is not in the repository: on the development server only. */
const LOCAL = import.meta.env.DEV ? Object.values(import.meta.glob<{ default: React.ComponentType }>('../desk/Desk.tsx'))[0] : undefined;
const PAGES = {
  corpus: lazy(() => import('./pages/Corpus.tsx')), index: lazy(() => import('./pages/Names.tsx')), timeline: lazy(() => import('./pages/Timeline.tsx')),
  findings: lazy(() => import('./pages/Findings.tsx')), print: lazy(() => import('./pages/Print.tsx')), figures: lazy(() => import('./pages/Figures.tsx')),
  formulas: lazy(() => import('./pages/Formulas.tsx')), maps: lazy(() => import('./pages/Maps.tsx')), built: lazy(() => import('./pages/Built.tsx')),
  review: lazy(() => import('./pages/Review.tsx')),
  ...(LOCAL ? { desk: lazy(LOCAL) } : {}),
};
const page = (document.body.dataset.page ?? 'corpus') as Exclude<keyof typeof PAGES, 'desk'>;
const Page = PAGES[page];
createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <Header page={page} />
    <main className="mx-auto min-h-[70vh] max-w-6xl px-5 pb-20 pt-10"><Suspense fallback={<Loading />}><Page /></Suspense></main>
    <Footer />
  </StrictMode>,
);
function Loading() { return <p className="text-sm text-ink-500">Loading…</p>; }
