/**
 * The modules of Mathlib that each Lean file uses, for the map (scripts/city.mjs):
 *   node scripts/mathlib.mjs ../../EulerArchivesProofs   → data/mathlib.json
 * Every file imports the whole of Mathlib, so the imports say nothing: Lean reads the declarations and
 * their proofs. Needs lake on the path and the proofs built at the commit to be drawn.
 */
import { execFileSync } from 'node:child_process';
import { statSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
const repo = resolve(process.argv[2]);
const run = (c, a) => execFileSync(c, a, { cwd: repo, encoding: 'utf8', maxBuffer: 1 << 28 });
if (run('git', ['status', '--porcelain', '--untracked-files=no']).trim()) throw new Error('uncommitted changes in the proofs');
const pairs = run('lake', ['env', 'lean', new URL('mathlib-uses.lean', import.meta.url).pathname]).split('\n').map((l) => l.split(' ')).filter((p) => p[0].startsWith('Euler.') && p[0] !== 'Euler.Attr');
const mods = [...new Set(pairs.map((p) => p[1]))].sort(), at = new Map(mods.map((m, i) => [m, i])), files = {};
for (const [f, m] of pairs) (files[`${f.slice(6).replaceAll('.', '/')}.lean`] ??= []).push(at.get(m));
for (const f in files) files[f].sort((a, b) => a - b);
const lib = `${repo}/.lake/packages/mathlib`;
const all = run('git', ['-C', lib, 'ls-files', 'Mathlib/*.lean']).trim().split('\n').length;
writeFileSync(new URL('../data/mathlib.json', import.meta.url), `${JSON.stringify({ commit: run('git', ['rev-parse', 'HEAD']).trim(), rev: run('git', ['-C', lib, 'rev-parse', 'HEAD']).trim(), all, mods: Object.fromEntries(mods.map((m) => [m, statSync(`${lib}/${m.replaceAll('.', '/')}.lean`).size])), files })}\n`);
console.log(mods.length, 'modules of', all, 'used by', Object.keys(files).length, 'files;', pairs.length, 'pairs');
