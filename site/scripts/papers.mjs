// The articles not yet submitted, and the next version of those already on Hexagon, compiled with tectonic into public/papers/<folder>.pdf, so that the
// Built page can show them. The PDFs are not versioned: they are made here, locally and in the Site workflow.
import { execFileSync } from 'node:child_process';
import { copyFileSync, existsSync, mkdirSync, readFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';

const ROOT = resolve(import.meta.dirname, '..'), OUT = resolve(ROOT, 'public/papers');
const { articles, surveys, geometry } = JSON.parse(readFileSync(resolve(ROOT, 'data/articles.json'), 'utf8'));
mkdirSync(OUT, { recursive: true });
let made = 0;
for (const src of [...articles, ...surveys, ...geometry].flatMap((x) => [x.draft, x.next]).filter(Boolean)) {
  const tex = resolve(ROOT, '..', src), dir = dirname(tex), name = dir.split('/').pop();
  try {
    execFileSync('tectonic', ['-X', 'compile', 'article.tex'], { cwd: dir, stdio: 'ignore' });
    copyFileSync(resolve(dir, 'article.pdf'), resolve(OUT, `${name}.pdf`)); made++;
  } catch (e) {
    console.warn(`papers: ${src} not compiled (${e.code === 'ENOENT' ? 'no tectonic' : 'error'})`);
    if (process.env.CI) process.exit(1);
  }
}
console.log(`papers: ${made} PDFs in public/papers/`);
