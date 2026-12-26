/**
 * The Lean files as a treemap or a city, beside the modules of Lean Pool they use or gave:
 *   node scripts/city.mjs ../../EulerArchivesProofs [ref]   → public/built/map/index.html (template: scripts/city.html)
 * After the map of the Grothendieck Archives. Needs `gh`, for the sizes of the modules of Lean Pool.
 */
import { execFileSync } from 'node:child_process';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
const [repo, ref = 'origin/main'] = process.argv.slice(2);
const run = (c, a) => execFileSync(c, a, { encoding: 'utf8', maxBuffer: 1 << 28 });
const git = (...a) => run('git', ['-C', repo, ...a]);
const POOL = 'LeanPool/lean-pool';
const raw = (r, m, at) => run('gh', ['api', `repos/${r}/contents/${m.replaceAll('.', '/')}.lean?ref=${at}`, '-H', 'Accept: application/vnd.github.raw']);
const bytes = (s) => Buffer.byteLength(s);
const imports = (s) => [...s.matchAll(/^(?:public )?import ((?:LeanPool|TauCeti)\.\S+)/gm)].map((m) => m[1]);

/** What went from these proofs to Lean Pool and is not imported back: the work, the modules, the pull request. */
const GIVEN = [
  { e: 'E735', pr: 1508, mods: ['CharacteristicFunction', 'Curve', 'Extremals', 'Gluing', 'LeastAction', 'LocalMinima'].map((m) => `LeanPool.LeastActionProjectile.${m}`) },
  { e: 'E445', pr: 1565, mods: ['LeanPool.NumberTheoryToolkit.DiagonalTernaryForms'] },
  { e: 'E587', pr: 1575, mods: ['LeanPool.LinearAlgebraCombinatoricsAndAnalysis.EulerCosineProduct'] },
  { e: 'E099', pr: 1576, mods: ['Curve', 'Elastica', 'Existence', 'Extremals', 'LocalMaximum', 'Unbounded'].map((m) => `LeanPool.CurvaturePower.${m}`) },
];

const commit = git('rev-parse', ref).trim();
const DECL = /^(?:@\[[^\]]*\]\s*)*(?:(?:private|protected|noncomputable|public|scoped|local)\s+)*(theorem|lemma|def|abbrev|structure|inductive|instance|class)\s+([^\s:({[]+)?/gm;
const files = [];
let total = 0;
for (const path of git('ls-tree', '-r', '--name-only', ref).split('\n').filter((f) => /^Euler\/.*\.lean$/.test(f) && f !== 'Euler/Attr.lean')) {
  const s = git('show', `${ref}:${path}`), t = s.replace(/\/-[\s\S]*?-\//g, (c) => c.replace(/[^\n]/g, ' '));
  total += bytes(s);
  const title = (/\/-!\s*#\s+([\s\S]*?)(?:\n\s*\n|-\/)/.exec(s)?.[1] ?? '').replace(/\s+/g, ' ').trim();
  const line = (i) => t.slice(0, i).split('\n').length, all = [...t.matchAll(DECL)], rows = t.split('\n');
  const decls = all.map((m, i) => {
    const l = line(m.index); let end = i + 1 < all.length ? line(all[i + 1].index) - 1 : rows.length;
    while (end > l && !rows[end - 1].trim()) end--;
    return { k: m[1] === 'lemma' ? 'theorem' : m[1], n: m[2] ?? '', l, len: end - l + 1 };
  });
  const g = GIVEN.find((x) => path.endsWith(`/${x.e}.lean`));
  files.push({ path: path.slice(6), lines: rows.length, title, decls, st: imports(s), gv: g ? g.mods : [] });
}
for (const g of GIVEN) if (!files.some((f) => f.gv === g.mods)) throw new Error(`no file for ${g.e}`);

const pin = /name = "lean-pool"[\s\S]*?rev = "([0-9a-f]+)"/.exec(git('show', `${ref}:lakefile.toml`))[1];
const tau = JSON.parse(git('show', `${ref}:lake-manifest.json`)).packages.find((p) => p.name === 'TauCeti').rev;
const main = run('gh', ['api', `repos/${POOL}/commits/main`, '-q', '.sha']).trim();
const pool = {}, open = {}, tc = {}, via = [], url = {};
for (const m of new Set(files.flatMap((f) => f.st))) {
  const s = raw(POOL, m, pin); pool[m] = bytes(s); url[m] = `https://github.com/${POOL}/blob/${pin}/${m.replaceAll('.', '/')}.lean`;
  for (const d of imports(s)) if (d.startsWith('TauCeti.')) { tc[d] ??= bytes(raw('TauCetiProject/TauCeti', d, tau)); url[d] = `https://github.com/TauCetiProject/TauCeti/blob/${tau}/${d.replaceAll('.', '/')}.lean`; via.push([m, d]); }
}
for (const g of GIVEN) {
  const p = JSON.parse(run('gh', ['api', `repos/${POOL}/pulls/${g.pr}`])), at = p.merged_at ? main : p.head.sha;
  if (!p.merged_at && p.state !== 'open') throw new Error(`pull request ${g.pr} is closed`);
  for (const m of g.mods) { (p.merged_at ? pool : open)[m] = bytes(raw(POOL, m, at)); url[m] = p.merged_at ? `https://github.com/${POOL}/blob/${at}/${m.replaceAll('.', '/')}.lean` : `https://github.com/${POOL}/pull/${g.pr}`; }
}
const data = { commit: commit.slice(0, 7), full: commit, bytes: total, url, via, files, libs: [{ name: 'Lean Pool', rev: main.slice(0, 7), mods: pool }, { name: 'Lean Pool, under review', rev: '', mods: open }, { name: 'Tau Ceti', rev: tau.slice(0, 7), mods: tc }] };
const here = (f) => new URL(f, import.meta.url), tpl = readFileSync(here('city.html'), 'utf8');
if (tpl.split('/*DATA*/null').length !== 2) throw new Error('the template has no single place for the data');
mkdirSync(here('../public/built/map/'), { recursive: true });
writeFileSync(here('../public/built/map/index.html'), tpl.replace('/*DATA*/null', () => JSON.stringify(data).replaceAll('</', '<\\/')));
// The figures the page Built gives beside the picture.
const used = new Set(files.flatMap((f) => f.st));
writeFileSync(here('../data/city.json'), `${JSON.stringify({ commit: data.commit, files: files.length, lines: files.reduce((n, f) => n + f.lines, 0), decls: files.reduce((n, f) => n + f.decls.length, 0), uses: used.size, given: GIVEN.flatMap((g) => g.mods).filter((m) => pool[m]).length, review: Object.keys(open).length })}\n`);
console.log(commit.slice(0, 7), files.length, 'files', files.reduce((n, f) => n + f.decls.length, 0), 'declarations;', data.libs.map((l) => `${Object.keys(l.mods).length} ${l.name}`).join(', '));
