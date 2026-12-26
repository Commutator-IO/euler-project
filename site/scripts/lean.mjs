/**
 * What is proved in Lean, read off the sources of EulerArchivesProofs:
 *   node scripts/lean.mjs ../../EulerArchivesProofs [ref]   → data/lean.json, data/lean-pages.json
 */
import { execFileSync } from 'node:child_process';
import { writeFileSync } from 'node:fs';
const [repo, ref = 'origin/main'] = process.argv.slice(2);
const git = (...a) => execFileSync('git', ['-C', repo, ...a], { encoding: 'utf8', maxBuffer: 1 << 28 });
const commit = git('rev-parse', ref).trim();
const files = [];
// By work, the declarations that carry @[euler "E26, 105"]: pages, name, what the docstring says, file, line.
const refs = {};
for (const path of git('ls-tree', '-r', '--name-only', ref).split('\n').filter((f) => /^Euler\/.*\.lean$/.test(f))) {
  const s = git('show', `${ref}:${path}`);
  const doc = /\/-!([\s\S]*?)-\//.exec(s)?.[1].trim() ?? '';
  const title = (/^#\s+([\s\S]*?)(?:\n\s*\n|$)/.exec(doc)?.[1] ?? '').replace(/\s+/g, ' ');
  const sec = (re) => { const m = re.exec(doc); return m ? m[1].replace(/\s+/g, ' ').trim() : null; };
  const until = '([\\s\\S]*?)(?=\\n\\s*\\n\\*\\*|\\n## |$)';
  const decls = [...s.replace(/\/-[\s\S]*?-\//g, (c) => c.replace(/[^\n]/g, ' ')).matchAll(/^(?:@\[[^\]]*\]\s*)*(?:(?:private|protected|noncomputable|public|scoped|local)\s+)*(theorem|lemma|def|abbrev|structure|inductive|instance|class)\s+([^\s:({[]+)?/gm)].map((m) => [m[1], m[2] ?? '']);
  if (!path.endsWith('/Attr.lean')) for (const m of s.matchAll(/(?:\/--((?:(?!-\/)[\s\S])*)-\/\s*)?@\[([^\]]*\beuler "[^\]]*)\]\s*(?:@\[[^\]]*\]\s*)*((?:(?:private|protected|noncomputable|public|scoped|local)\s+)*(?:theorem|lemma|def|abbrev|structure|inductive|instance|class)\s+)([^\s:({[]+)/g)) {
    const line = s.slice(0, m.index + m[0].length).split('\n').length;
    for (const r of m[2].matchAll(/euler "E(\d+), ([^"]+)"/g)) (refs[`E${r[1].padStart(3, '0')}`] ??= []).push({ p: r[2], n: m[4], t: (m[1] ?? '').replace(/\s+/g, ' ').trim(), k: /\b(theorem|lemma)\b/.test(m[3]) ? 't' : 'd', f: path, l: line });
  }
  files.push({
    path, dir: path.split('/')[1].replace('.lean', ''), e: /\/(E\d{3})\.lean$/.exec(path)?.[1] ?? null, title, lines: s.split('\n').length,
    proves: sec(new RegExp(`\\*\\*What this file proves\\.?\\*\\*${until}`)), wrong: sec(new RegExp(`\\*\\*(?:Where the page[s]? go(?:es)? wrong|Where Euler (?:is|goes) wrong|The (?:error|slip|mistake)[^*]*)\\.?\\*\\*${until}`)),
    states: sec(new RegExp(`\\*\\*What the pages? states?\\.?\\*\\*${until}`)), known: sec(new RegExp(`\\*\\*Already known\\.?\\*\\*${until}`)), marks: (s.match(/@\[euler "/g) ?? []).length, decls,
  });
}
writeFileSync(new URL('../data/lean-pages.json', import.meta.url), JSON.stringify({ commit, works: refs }));
writeFileSync(new URL('../data/lean.json', import.meta.url), JSON.stringify({ commit, files }, null, 1));
const all = files.flatMap((f) => f.decls);
console.log(commit.slice(0, 9), files.length, 'files', files.reduce((n, f) => n + f.lines, 0), 'lines', all.length, 'declarations', files.filter((f) => f.wrong).length, 'with a section on errors', files.filter((f) => !f.title).length, 'untitled');
