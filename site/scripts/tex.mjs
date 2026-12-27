/**
 * From a transcription (.tex) to HTML, with the formulas left as TeX for KaTeX.
 *
 * Three steps. `definitions` takes out the macros and environments a file defines for itself;
 * `expand` writes them out; `toHtml` reads what remains, text on one side, formulas on the other.
 * Formulas go out as <span class="m" data-x="…">, set by KaTeX in the browser when they come near
 * the window: a book has tens of thousands of them.
 */

const esc = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
const attr = (s) => esc(s).replace(/"/g, '&quot;');

/** Index just past the group that opens at i, `{` by default. Escaped braces do not count. */
export function closing(s, i, open = '{', close = '}') {
  let d = 0;
  for (let k = i; k < s.length; k++) {
    const c = s[k];
    if (c === '\\') {
      k++;
      continue;
    }
    if (open === '[' && c === '{') {
      k = closing(s, k) - 1;
      continue;
    }
    if (c === open) d++;
    else if (c === close && --d === 0) return k + 1;
  }
  return s.length;
}

const skipSpace = (s, i) => {
  while (i < s.length && /\s/.test(s[i])) i++;
  return i;
};

/** One argument, a group, a command or a character: [text, index after]. */
function argument(s, i) {
  i = skipSpace(s, i);
  if (i >= s.length) return ['', i];
  if (s[i] === '{') {
    const e = closing(s, i);
    return [s.slice(i + 1, e - 1), e];
  }
  if (s[i] === '\\') {
    const m = /^\\(?:[A-Za-z]+|[\s\S])/.exec(s.slice(i, i + 60));
    return [m[0], i + m[0].length];
  }
  const c = String.fromCodePoint(s.codePointAt(i));
  return [c, i + c.length];
}

function optional(s, i) {
  const j = skipSpace(s, i);
  if (s[j] !== '[') return [null, i];
  const e = closing(s, j, '[', ']');
  return [s.slice(j + 1, e - 1), e];
}

export const stripComments = (s) => s.replace(/(^|[^\\])((?:\\\\)*)%[^\n]*(?:\n[ \t]*|$)/g, (_, a, b) => a + b)
  // a comment that follows another one directly
  .replace(/(^|[^\\])((?:\\\\)*)%[^\n]*(?:\n[ \t]*|$)/g, (_, a, b) => a + b);

// The macros of preamble/euler.sty and of LaTeX that toHtml reads itself: a file's own
// redefinition of them only changes how they look on paper.
const OURS = new Set(
  `page pagetab note sic uncertain supplied ill figureplace footnote footnotemark footnotetext arraystretch thefootnote
   tabcolsep arraycolsep baselinestretch enestrom worktitle source pages eulersign textsc tfrac frac dfrac sqrt
   S P Aries Libra Node thempfootnote marginpar marginparwidth headrulewidth footnoterule par large sum int`.split(/\s+/),
);

/** Takes the definitions out of s. Returns the rest; fills `macros` and `envs`. */
export function definitions(s, macros, envs) {
  for (const m of s.matchAll(/\\@tfor\\(\w+):=([A-Za-z]+)\\do\s*\{\\expandafter\\[egx]?def\\csname\s+(\w*)\\\1\\endcsname\{([^\n]*)\}\}/g))
    for (const c of m[2]) macros.set(m[3] + c, { n: 0, opt: null, body: m[4].replace(/\\noexpand/g, '').replaceAll(`\\${m[1]}`, c) });
  const re =
    /\\(newcommand|renewcommand|providecommand|DeclareRobustCommand|DeclareMathOperator|newenvironment|renewenvironment|NewDocumentCommand|RenewDocumentCommand|newcolumntype|protected\\def|def|let)(\*?)(?![A-Za-z])/g;
  let out = '';
  let at = 0;
  let m;
  while ((m = re.exec(s))) {
    out += s.slice(at, m.index);
    let i = re.lastIndex;
    const kind = m[1].replace('protected\\', '');
    if (kind === 'def' || kind === 'let') {
      const n = /^\s*\\([A-Za-z@]+|[^A-Za-z])/.exec(s.slice(i, i + 80));
      if (!n) {
        at = i;
        continue;
      }
      i += n[0].length;
      if (kind === 'let') {
        const t = /^\s*=?\s*(\\(?:[A-Za-z@]+|.)|.)/.exec(s.slice(i, i + 80));
        i += t[0].length;
        if (!OURS.has(n[1]) && t[1].startsWith('\\')) macros.set(n[1], macros.get(t[1].slice(1)) ?? { n: 0, opt: null, body: t[1] });
      } else {
        const b = s.indexOf('{', i);
        const params = s.slice(i, b);
        const e = closing(s, b);
        if (!OURS.has(n[1]) && /^(#\d)*$/.test(params.trim())) macros.set(n[1], { n: params.trim().length / 2, opt: null, body: s.slice(b + 1, e - 1) });
        i = e;
      }
    } else if (kind === 'newenvironment' || kind === 'renewenvironment') {
      let name, n, opt, a, b;
      [name, i] = argument(s, i);
      [n, i] = optional(s, i);
      [opt, i] = optional(s, i);
      [a, i] = argument(s, i);
      [b, i] = argument(s, i);
      envs.set(name.trim(), { n: Number(n ?? 0), opt, a, b });
    } else if (kind === 'newcolumntype') {
      let n;
      [, i] = argument(s, i);
      [n, i] = optional(s, i);
      [n, i] = argument(s, i);
    } else {
      let name, n = null, opt = null, body;
      [name, i] = argument(s, i);
      name = name.trim().replace(/^\\/, '');
      if (kind.endsWith('DocumentCommand')) {
        let spec;
        [spec, i] = argument(s, i);
        [body, i] = argument(s, i);
        const o = /^\s*O\{((?:[^{}]|\{[^{}]*\})*)\}/.exec(spec);
        n = (spec.replace(/\{[^}]*\}/g, '').match(/[mOo]/g) ?? []).length;
        opt = o ? o[1] : /^\s*o/.test(spec) ? '' : null;
      } else if (kind === 'DeclareMathOperator') {
        [body, i] = argument(s, i);
        body = `\\operatorname{${body}}`;
      } else {
        [n, i] = optional(s, i);
        [opt, i] = optional(s, i);
        [body, i] = argument(s, i);
      }
      // E33 sets the names of its sounds with expl3: the letters are kept as they were typed
      if (/\\tl_set/.test(body)) body = /ensuremath/.test(body) ? '\\ensuremath{#1}' : '#1';
      if (!OURS.has(name)) macros.set(name, { n: Number(n ?? 0), opt, body });
    }
    at = re.lastIndex = i;
  }
  return out + s.slice(at);
}

const fill = (body, args) =>
  body.replace(/##/g, '#').replace(/(\\[A-Za-z]+)?#(\d)(?=([A-Za-z])?)/g, (_, c, d, next) => {
    let a = args[d - 1] ?? '';
    if (next && /\\[A-Za-z]+$/.test(a)) a += ' ';
    // \int#1 with the letter e is \int e, not \inte
    return c ? c + (/^[A-Za-z]/.test(a) ? ' ' : '') + a : a;
  });

/** The tests the files make on their own arguments. */
const conditions = (s) => {
  if (!s.includes('\\if')) return s;
  // is there room left on the page: nothing to a page without a foot
  for (let k = 0; k < 4; k++) s = s.replace(/\\(?:ifdim|ifkeep|ifkapnr|ifvmode|ifhmode)(?![A-Za-z])(?:(?!\\if|\\fi)[\s\S])*\\fi(?![A-Za-z])/g, '');
  const pick = (yes, body) => {
    const [a, b] = body.split('\\else');
    return (yes ? a : b) ?? '';
  };
  return s
    .replace(/\\ifx\\relax\s*((?:(?!\\relax)[\s\S])*)\\relax((?:(?!\\if|\\fi)[\s\S])*)\\fi/g, (_, a, b) => pick(!a.trim(), b))
    .replace(/\\ifx\\(?:\\|empty)\s*((?:(?!\\\\|\\empty)[\s\S])*)(?:\\\\|\\empty)((?:(?!\\if|\\fi)[\s\S])*)\\fi/g, (_, a, b) => pick(!a.trim(), b))
    .replace(/\\def\\(\w+)\{([^{}]*)\}\s*\\ifx\\\1\s*(\S)((?:(?!\\if|\\fi)[\s\S])*)\\fi/g, (_, n, a, c, b) => pick(a === c, b));
};

/** \ifcase3\or…\fi with a number written out. */
const cases = (s) =>
  s.replace(/\\ifcase\s*(\d+)\s*((?:(?!\\ifcase|\\fi)[\s\S])*)\\fi/g, (_, n, b) => {
    const [list, other] = b.split('\\else');
    return list.split('\\or')[Number(n)] ?? other ?? '';
  });

/** Writes out the file's own macros and environments, innermost last. */
export function expand(s, macros, envs, depth = 0) {
  if (depth > 12) return s;
  let out = '';
  let i = 0;
  const re = /\\([A-Za-z@]+)\*?|\\[^A-Za-z]/g;
  let m;
  while (((re.lastIndex = i), (m = re.exec(s)))) {
    out += s.slice(i, m.index);
    const name = m[1];
    i = m.index + (name ? name.length + 1 : m[0].length);
    if (name === 'begin' || name === 'end') {
      const [e, j] = argument(s, i);
      const env = envs.get(e.trim());
      if (!env) {
        out += s.slice(m.index, j);
        i = j;
        continue;
      }
      i = j;
      if (name === 'end') {
        out += expand(env.b, macros, envs, depth + 1);
        continue;
      }
      const args = [];
      let k = 0;
      if (env.opt !== null && env.n) {
        const [o, e2] = optional(s, i);
        args.push(o ?? env.opt);
        i = e2;
        k = 1;
      }
      for (; k < env.n; k++) {
        const [a, e2] = argument(s, i);
        args.push(a);
        i = e2;
      }
      out += expand(fill(env.a, args), macros, envs, depth + 1);
      continue;
    }
    const mac = name ? macros.get(name) : macros.get(m[0][1]);
    if (!mac) {
      out += s.slice(m.index, i);
      continue;
    }
    const args = [];
    let k = 0;
    if (mac.opt !== null && mac.n) {
      const [o, e] = optional(s, i);
      args.push(o ?? mac.opt);
      i = e;
      k = 1;
    }
    for (; k < mac.n; k++) {
      const [a, e] = argument(s, i);
      args.push(a);
      i = e;
    }
    let filled = conditions(fill(mac.body, args));
    const next = /^([\s\S]*)\\@ifnextchar\s*(.)\s*(?=\{)/.exec(filled);
    if (next) {
      const [yes, k1] = argument(filled, next[0].length);
      const [no] = argument(filled, k1);
      const is = s[i] === next[2];
      if (is && /\\@gobble/.test(yes)) i++;
      filled = next[1] + (is ? yes.replace(/\\@gobble/, '') : no);
    }
    const body = expand(filled, macros, envs, depth + 1);
    // \frac1\rP: one letter of an alphabet stays one argument
    if (/\\[A-Za-z]+$/.test(out) && /^[A-Za-z]/.test(body)) out += ' ';
    out += /^\\math(?:frak|rm|it|bf|cal|scr|sf|normal)\s*(?:\{[^{}]*\}|[A-Za-z])$/.test(body) && !mac.n ? `{${body}}` : body;
    // a macro that ends in a command name, before a letter
    if (/\\[A-Za-z]+$/.test(body) && /[A-Za-z]/.test(s[i] ?? '')) out += ' ';
  }
  return out + s.slice(i);
}

/* ------------------------------------------------------------------ formulas */

const SIGNS = {
  saturn: '♄', jupiter: '♃', mars: '♂', male: '♂', venus: '♀', female: '♀', mercury: '☿', earth: '♁', uranus: '♅',
  leftmoon: '☾', rightmoon: '☽', sun: '☉', astrosun: '☉', ascnode: '☊', descnode: '☋', aries: '♈', taurus: '♉',
  gemini: '♊', cancer: '♋', leo: '♌', virgo: '♍', libra: '♎', scorpio: '♏', sagittarius: '♐', capricornus: '♑',
  Aries: '♈', Libra: '♎', Node: '☊', aquarius: '♒', pisces: '♓', textdegree: '°', degree: '°',
};

/** Replaces \name followed by n groups by f(groups). */
function command(s, name, n, f, opts = 0) {
  const re = new RegExp(`\\\\${name}\\*?(?![A-Za-z])`, 'g');
  let out = '';
  let at = 0;
  let m;
  while ((m = re.exec(s))) {
    let i = re.lastIndex;
    const o = [];
    for (let k = 0; k < opts; k++) {
      const [x, e] = optional(s, i);
      if (x === null) break;
      o.push(x);
      i = e;
    }
    const a = [];
    for (let k = 0; k < n; k++) {
      const [x, e] = argument(s, i);
      a.push(x);
      i = e;
    }
    out += s.slice(at, m.index) + f(a, o);
    // what f writes may hold the same command again: read the arguments first
    at = re.lastIndex = i;
  }
  return out + s.slice(at);
}
const nested = (s, name, n, f, opts = 0) => {
  for (let k = 0; k < 6; k++) {
    const t = command(s, name, n, f, opts);
    if (t === s) return s;
    s = t;
  }
  return s;
};

function columns(spec) {
  for (let k = 0; k < 4; k++)
    spec = spec.replace(/\*\s*\{?(\d+)\}?\s*\{((?:[^{}]|\{[^{}]*\})*)\}/g, (_, n, c) => c.repeat(Number(n)));
  let out = '';
  for (let i = 0; i < spec.length; i++) {
    const c = spec[i];
    if ('@!><'.includes(c)) {
      const j = skipSpace(spec, i + 1);
      if (spec[j] === '{') i = closing(spec, j) - 1;
    } else if ('pmb'.includes(c)) {
      out += 'l';
      const j = skipSpace(spec, i + 1);
      if (spec[j] === '{') i = closing(spec, j) - 1;
    } else if ('lcr|:'.includes(c)) out += c;
    else if (/[A-Za-z]/.test(c)) out += 'r';
  }
  return out || 'l';
}

/** Splits at a top-level separator: `&` or `\\`. */
function cut(s, sep) {
  const out = [];
  let d = 0, from = 0;
  for (let i = 0; i < s.length; i++) {
    const c = s[i];
    if (c === '\\') {
      if (sep === '\\\\' && s[i + 1] === '\\' && !d) { out.push(s.slice(from, i)); from = i + 2; i++; continue; }
      i++;
      continue;
    }
    if (c === '{') d++;
    else if (c === '}') d--;
    else if (c === sep && !d) { out.push(s.slice(from, i)); from = i + 1; }
  }
  out.push(s.slice(from));
  return out;
}

/** An array whose @{…} between columns prints something (= or +) gets that sign as a column of its own, in the rows where both sides are filled. */
function separators(s) {
  let at = 0;
  for (;;) {
    const i = s.indexOf('\\begin{array}{', at);
    if (i < 0) return s;
    const b = i + 13, e = closing(s, b), spec = s.slice(b + 1, e - 1);
    const end = s.indexOf('\\end{array}', e), body = end < 0 ? '' : s.slice(e, end);
    at = e;
    if (end < 0 || !/@/.test(spec) || body.includes('\\begin{array}')) continue;
    // columns, and after each the visible part of the @{…} that follows it
    const cols = [], after = [];
    for (let k = 0; k < spec.length; k++) {
      const c = spec[k];
      if (c === '@' || c === '!') {
        const j = skipSpace(spec, k + 1);
        if (spec[j] !== '{') continue;
        const q = closing(spec, j), x = spec.slice(j + 1, q - 1);
        k = q - 1;
        const seen = x.replace(/\\(?:[;,:! ]|quad|qquad|enspace|thinspace)|\\hspace\*?\{[^{}]*\}|\\kern\s*-?[\d.]+\w*|\{\}|\s/g, '');
        if (cols.length && seen && c === '@') after[cols.length - 1] = (after[cols.length - 1] ?? '') + x;
      } else if ('lcr'.includes(c)) cols.push(c);
      else if ('pmb'.includes(c)) { cols.push('l'); const j = skipSpace(spec, k + 1); if (spec[j] === '{') k = closing(spec, j) - 1; }
      else if (c === '|') cols.push('|');
    }
    if (!after.some(Boolean)) continue;
    let ns = '', n = 0;
    for (const c of cols) {
      ns += c;
      if (c === '|') continue;
      if (after[n]) ns += 'c';
      n++;
    }
    const rows = cut(body, '\\\\').map((r) => {
      if (!r.trim()) return r;
      const cells = cut(r, '&');
      const o = [];
      let col = 0;
      for (let k = 0; k < cells.length; k++) {
        o.push(cells[k]);
        if (after[col] !== undefined && after[col]) {
          const filled = (x) => x !== undefined && x.replace(/\\hline|\\cline\{[^}]*\}|\s/g, '') !== '';
          o.push(filled(cells[k]) && filled(cells[k + 1]) ? `{${after[col]}}` : '');
        }
        col++;
      }
      return o.join('&');
    });
    const t = `\\begin{array}{${ns}}${rows.join('\\\\')}`;
    s = s.slice(0, i) + t + s.slice(end);
    at = i + t.length;
  }
}

const marked = (cls) => ([a]) => (/\$/.test(a) ? `\\htmlClass{${cls}}{\\text{${a}}}` : `\\htmlClass{${cls}}{${a}}`);

/** A formula as KaTeX reads it. Pages and notes met inside go to `ctx`. */
export function math(x, ctx) {
  let s = x;
  s = command(s, 'page(?:tab)?', 1, ([p], [n]) => (ctx.page(p, n), ''), 1);
  s = command(s, '(?:note|footnote)', 1, ([t]) => `\\raisebox{0.4em}{\\htmlClass{call}{\\text{${ctx.note(t)}}}}`, 1);
  s = command(s, 'footnotemark', 0, (_, [n]) => `\\raisebox{0.4em}{\\htmlClass{call}{\\text{${n ?? '*'}}}}`, 1);
  s = command(s, 'figureplace', 1, ([t]) => (ctx.figure(t), ''));
  s = nested(s, 'sic', 1, marked('sic'));
  s = nested(s, 'uncertain', 1, marked('unc'));
  s = nested(s, 'supplied', 1, marked('sup'));
  s = s.replace(/\\ill(?![A-Za-z])(\{\})?/g, '\\htmlClass{ill}{\\text{[…]}}');
  s = cases(s);
  s = command(s, 'footnotetext', 1, ([t], [n]) => ((ctx.notes[Number(ctx.note(t)) - 1].mark = n ?? '*'), ''), 1);
  s = nested(s, '(?:reflectbox|rotatebox)', 1, ([a]) => `{\\text{${a}}}`, 1).replace(/\\hrule(?:\s*height\s*[\d.]+pt)?/g, '');
  for (const [n, a] of ctx.mm ?? []) s = s.replace(new RegExp(`\\\\${n}(?![A-Za-z])`, 'g'), () => `{${a}}`);
  s = s.replace(/\\(?:oufont|ouf|unskip|gdef|vrule(?:\s*(?:width|height|depth)\s*-?[\d.]+\s*(?:pt|em|ex|cm|mm))*|fboxsep\s*=?\s*[\d.]+pt|fboxrule\s*=?\s*[\d.]+pt|finalhyphendemerits\s*=?\d*)(?![A-Za-z])/g, '');
  s = s.replace(/\\fam0(?!\d)/g, '\\rm ').replace(/\\mathcode`\\?.\s*=?\s*"[0-9A-F]+/g, '').replace(/\\mathchar\s*"710([0-9A])/g, (_, k) => `\\${['Gamma', 'Delta', 'Theta', 'Lambda', 'Xi', 'Pi', 'Sigma', 'Upsilon', 'Phi', 'Psi', 'Omega'][parseInt(k, 16)]} `);
  s = s.replace(/\\ooalign\s*\{(?:[^{}]|\{(?:[^{}]|\{[^{}]*\})*\})*\}/g, '\\neq ');
  s = command(s, 'sideset', 2, ([a, b]) => `{}${a.trim()}\\!`);
  s = nested(s, 'textsuperscript', 1, ([a]) => `\\raisebox{0.35em}{\\text{\\scriptsize ${a}}}`);
  s = s.replace(/\\([A-Za-z]+)(?![A-Za-z])/g, (m0, n) => (SIGNS[n] ? `\\text{${SIGNS[n]}}` : m0));
  s = command(s, 'eulersign', 1, ([n]) => `\\text{${String.fromCodePoint(Number(n) || 63)}}`);
  s = s.replace(/\\eulersymbols(?![A-Za-z])\s*/g, '');
  s = s.replace(/\\(?:eulersymbols|normalfont|nolinebreak|nopagebreak|allowbreak|noindent|centering|raggedright|relax|ignorespaces|unskip|leavevmode|strut|displaylimits|protect|notag|frenchspacing|itshape|upshape|scshape|mdseries|bfseries|rmfamily|selectfont|quad\s*\\hfill|hfill|hfil|hss|hrulefill|null|allowdisplaybreaks|displaybreak|break|goodbreak|nobreak|medskip|bigskip|smallskip|par|newline)(?![A-Za-z])(?:\[\d\])?/g, ' ');
  s = s.replace(/\\(?:setlength|addtolength)\s*(?:\{[^{}]*\}|\\[A-Za-z]+)\s*\{[^{}]*\}/g, '');
  s = s.replace(/\\renewcommand\*?\s*\{?\\[A-Za-z]+\}?\s*\{[^{}]*\}/g, '');
  s = s.replace(/\\(?:thickmuskip|medmuskip|thinmuskip|arraycolsep|tabcolsep|jot|extrarowheight|baselineskip|lineskip|abovedisplayskip|belowdisplayskip|everymath|mathsurround|nulldelimiterspace|delimitershortfall|mathcode)[^\\{}$&]*?(?:pt|em|ex|mu|cm|mm|fil+|\d(?=\D|$))(?:\s*(?:plus|minus)\s*[\d.]+(?:pt|em|mu|fil+))*/g, '');
  s = nested(s, '(?:mbox|hbox|textup|textsc|textnormal|fbox|textsl)', 1, ([a]) => `\\text{${a}}`);
  s = nested(s, 'emph', 1, ([a]) => `\\textit{${a}}`);
  s = nested(s, '(?:makebox|framebox)', 1, ([a]) => `\\text{${a}}`, 2);
  s = nested(s, 'parbox', 2, ([, a]) => `\\text{${a}}`, 3);
  s = nested(s, 'foreignlanguage', 2, ([, a]) => a);
  s = nested(s, 'selectlanguage', 1, () => '');
  s = nested(s, '(?:label|vspace|vskip)', 1, () => '');
  s = nested(s, 'color', 1, () => '');
  s = nested(s, 'textcolor', 2, ([, a]) => a);
  s = nested(s, 'uline', 1, ([a]) => `\\underline{${a}}`);
  s = nested(s, 'shortstack', 1, ([a]) => `\\begin{array}{c}${a}\\end{array}`, 1);
  s = nested(s, 'intertext', 1, ([a]) => `\\text{${a}}\\\\`);
  s = nested(s, 'multicolumn', 3, ([n, , a]) => `{${a}}${'&'.repeat(Math.max(0, Number(n) - 1))}`);
  s = nested(s, 'cline', 1, () => '');
  s = nested(s, '(?:smash|resizebox)', 1, ([a]) => `{${a}}`, 1);
  s = s.replace(/\\noalign\s*\{(?:[^{}]|\{[^{}]*\})*\}/g, '');
  s = s.replace(/\\surd(?=\s*\\(?:overline|vphantom))/g, '\\surd ');
  s = s.replace(/\\mathchoice/g, '');
  s = s.replace(/\\ensuremath/g, '');
  s = s.replace(/\\smallint(?![A-Za-z])/g, '\\int ').replace(/\\varPi(?![A-Za-z])/g, '\\varPi ');
  s = s.replace(/\\begin\{tabular\*?\}/g, '\\begin{array}').replace(/\\end\{tabular\*?\}/g, '\\end{array}');
  s = separators(s);
  // column specifications KaTeX does not read
  s = s.replace(/\\begin\{array\}\s*(\[[tcb]\])?\s*(?=\{)/g, '\\begin{array}');
  let at = 0;
  for (;;) {
    const i = s.indexOf('\\begin{array}{', at);
    if (i < 0) break;
    const b = i + 13;
    const e = closing(s, b);
    const c = `{${columns(s.slice(b + 1, e - 1))}}`;
    s = s.slice(0, b) + c + s.slice(e);
    at = b + c.length;
  }
  s = s.replace(/\\begin\{multlined\}(\[[^\]]*\])?/g, '\\begin{gathered}').replace(/\\end\{multlined\}/g, '\\end{gathered}');
  s = s.replace(/\\begin\{(?:gathered|aligned|alignedat|cases)\}\[[tcb]\]/g, (y) => y.replace(/\[.\]$/, ''));
  s = s.replace(/\\\\\s*\*/g, '\\\\').replace(/\n\s*\n/g, '\n');
  s = s.replace(/ȣ/g, '\\text{ȣ}');
  // KaTeX has ℳ as a mathematical sign only, and no fraction inside a text unless it is put between dollars.
  s = s.replace(/\\text\{\s*ℳ\s*\}/g, '\\mathscr{M}').replace(/ℳ/g, '$\\mathscr{M}$$');
  s = nested(s, 'text', 1, ([a]) => `\\text{${a.includes('$') ? a : a.replace(/\{(\\frac\{[^{}]*\}\{[^{}]*\})\}/g, (_, f) => `$${f}$`)}}`);
  // Small fractions in the rows of a sum: a little room, or they touch.
  if (/\\begin\{array\}/.test(s) && /\\frac/.test(s) && !/arraystretch/.test(s)) s = `\\def\\arraystretch{1.3}${s}`;
  return arcs(s).trim();
}

/** Degrees, minutes and seconds typed as ° ′ ″ are not math signs to KaTeX: set them as ^\circ and primes, outside \text. */
function arcs(s) {
  if (!/[°′″‴]/.test(s)) return s;
  const sign = { '°': '{}^{\\circ}', '′': '{}^{\\prime}', '″': '{}^{\\prime\\prime}', '‴': '{}^{\\prime\\prime\\prime}' };
  let out = '';
  let at = 0;
  const re = /\\text(?:it|bf|rm|sf|tt|up)?\s*\{/g;
  for (let m; (m = re.exec(s)); ) {
    const b = m.index + m[0].length - 1;
    const e = closing(s, b);
    out += s.slice(at, m.index).replace(/[°′″‴]/g, (c) => sign[c]) + s.slice(m.index, e);
    at = re.lastIndex = e;
  }
  return out + s.slice(at).replace(/[°′″‴]/g, (c) => sign[c]);
}

/** A display environment as one KaTeX formula. */
function display(env, body, ctx) {
  const e = env.replace('*', '');
  if (e === 'multline') {
    // first line to the left, last to the right: a short step stands for the width of the page
    const b = math(body, ctx);
    const rows = splitRows(b);
    return `\\begin{aligned}${rows.map((r, i) => `&${i ? '\\qquad' : ''}${r}`).join('\\\\')}\\end{aligned}`;
  }
  if (e === 'gather') return `\\begin{gathered}${math(body, ctx)}\\end{gathered}`;
  if (e === 'align' || e === 'flalign' || e === 'eqnarray' || e === 'split') return `\\begin{aligned}${math(body, ctx)}\\end{aligned}`;
  if (e === 'alignat') {
    const [, i] = argument(body, 0);
    return `\\begin{aligned}${math(body.slice(i), ctx)}\\end{aligned}`;
  }
  return math(body, ctx);
}

/** Splits at the \\ (or at &) that no group and no inner environment holds. */
function split(s, what) {
  const out = [];
  let d = 0;
  let e = 0;
  let at = 0;
  for (let i = 0; i < s.length; i++) {
    const c = s[i];
    if (c === '\\') {
      if (s.startsWith('\\begin{', i)) e++;
      else if (s.startsWith('\\end{', i)) e--;
      if (what === '\\\\' && s[i + 1] === '\\' && !d && !e) {
        out.push(s.slice(at, i));
        i += 1;
        const m = /^\*?\s*\[[^\]&\\]*\]/.exec(s.slice(i + 1, i + 40));
        if (m) i += m[0].length;
        at = i + 1;
        continue;
      }
      i++;
    } else if (c === '{') d++;
    else if (c === '}') d--;
    else if (c === '&' && what === '&' && !d && !e) {
      out.push(s.slice(at, i));
      at = i + 1;
    }
  }
  out.push(s.slice(at));
  return out;
}
const splitRows = (s) => split(s, '\\\\').filter((r) => r.trim());

/* ---------------------------------------------------------------------- text */

const ACCENTS = { "'": '\u0301', '`': '\u0300', '^': '\u0302', '"': '\u0308', '~': '\u0303', '=': '\u0304', '.': '\u0307', c: '\u0327', v: '\u030c', u: '\u0306', H: '\u030b', d: '\u0323', b: '\u0331', r: '\u030a', k: '\u0328' };
const LETTERS = {
  ss: 'ß', oe: 'œ', OE: 'Œ', ae: 'æ', AE: 'Æ', o: 'ø', O: 'Ø', aa: 'å', AA: 'Å', l: 'ł', L: 'Ł', i: 'ı', j: 'ȷ', S: '§', P: '¶',
  dag: '†', ddag: '‡', ldots: '…', dots: '…', textellipsis: '…', textbackslash: '\\', textasciitilde: '~', textbar: '|',
  textemdash: '—', textendash: '–', guillemotleft: '«', guillemotright: '»', og: '« ', fg: ' »', glqq: '„', grqq: '“',
  copyright: '©', pounds: '£', textdegree: '°', LaTeX: 'LaTeX', quad: '\u2003', qquad: '\u2003\u2003', enspace: '\u2002',
  enskip: '\u2002', thinspace: '\u2009', textasteriskcentered: '∗', textperiodcentered: '·', slash: '/', textquotedbl: '"',
  textexclamdown: '¡', textquestiondown: '¿', textless: '&lt;', textgreater: '&gt;', textemdash_: '—', ...SIGNS,
};
const STYLE = {
  textit: 'i', emph: 'em', textsl: 'i', textbf: 'b', textsuperscript: 'sup', textsubscript: 'sub', underline: 'u', uline: 'u',
  textsc: 'span class="sc"', textup: 'span class="up"', textnormal: 'span class="up"', textrm: 'span', texttt: 'code', textlatin: 'span',
  mbox: 'span', hbox: 'span', fbox: 'span', text: 'span', so: 'span class="ls"', textls: 'span class="ls"', textgreek: 'span', textsf: 'span',
  MakeUppercase: 'span', centerline: 'div class="center"', leftline: 'div', rightline: 'div class="right"', textlf: 'span', sout: 's', url: 'span', nolinkurl: 'span', textmd: 'span',
};
/** Declarations: they hold to the end of the group. */
const DECL = {
  itshape: 'i', it: 'i', em: 'i', sl: 'i', slshape: 'i', bfseries: 'b', bf: 'b', scshape: 'span class="sc"', sc: 'span class="sc"', upshape: 'span class="up"', normalfont: 'span class="up"', rm: 'span class="up"', rmfamily: 'span class="up"',
  tiny: 'span class="s-s"', scriptsize: 'span class="s-s"', footnotesize: 'span class="s-s"', small: 'span class="s-s"', normalsize: 'span', large: 'span class="s-l"', Large: 'span class="s-xl"', LARGE: 'span class="s-xl"', huge: 'span class="s-xxl"', Huge: 'span class="s-xxl"',
  centering: 'span class="center"', raggedleft: 'span class="right"',
};
/** Commands that say how paper is filled: name → [optional arguments, arguments] to drop. */
const DROP = {
  vspace: [0, 1], addvspace: [0, 1], addpenalty: [0, 1], hspace: [0, 1], setlength: [0, 2], addtolength: [0, 2], setcounter: [0, 2], addtocounter: [0, 2], stepcounter: [0, 1], refstepcounter: [0, 1],
  color: [1, 1], selectlanguage: [0, 1], label: [0, 1], thispagestyle: [0, 1], pagestyle: [0, 1], rule: [1, 2], fontsize: [0, 2], phantom: [0, 1], hphantom: [0, 1], vphantom: [0, 1],
  enlargethispage: [0, 1], pagebreak: [1, 0], nopagebreak: [1, 0], linebreak: [1, 0], nolinebreak: [1, 0], hypertarget: [0, 1], renewcommand: [0, 2], newlength: [0, 1], settowidth: [0, 2], needspace: [0, 1], Needspace: [0, 1],
  addcontentsline: [0, 3], markboth: [0, 2], markright: [0, 1], usepackage: [1, 1], cline: [0, 1], extracolsep: [0, 1], looseness: [0, 0], columnbreak: [0, 0], newgeometry: [0, 1], geometry: [0, 1], hyphenation: [0, 1], AtBeginDocument: [0, 1], discretionary: [0, 3], savebox: [2, 2], newsavebox: [0, 1], usebox: [0, 1], includegraphics: [1, 1],
};
const BLOCK = { center: 'div class="center"', quote: 'blockquote', quotation: 'blockquote', verse: 'blockquote', flushright: 'div class="right"', flushleft: 'div', itemize: 'ul', enumerate: 'ol', list: 'div', trivlist: 'div', minipage: 'div', sloppypar: 'div', otherlanguage: 'div', spacing: 'div', multicols: 'div', adjustwidth: 'div', figure: 'div', table: 'div', small: 'div class="s-s"', footnotesize: 'div class="s-s"', scriptsize: 'div class="s-s"', large: 'div class="s-l"', itshape: 'div class="it"', raggedright: 'div', german: 'div', landscape: 'div', description: 'div', tabbing: 'div', titlepage: 'div', wrapfigure: 'div', samepage: 'div', abstract: 'div', center_: 'div' };
const MATHENV = /^(align|gather|multline|alignat|flalign|equation|displaymath|math|eqnarray)\*?$/;

const QUIET = new Set('nobreak relax fi else leavevmode ignorespaces unskip null selectfont finalhyphendemerits raggedright allowbreak global omit protect frenchspacing sloppy strut addfontfeature displaystyle textstyle hss break goodbreak indent noindent @afterheading @afterindenttrue kapnrfalse kapnrtrue keepfalse keeptrue eulersymbols'.split(' '));

const tag = (t) => t.split(' ')[0];

export class Reader {
  constructor() {
    this.pages = [];
    this.notes = [];
    this.figures = [];
    this.displays = [];
    this.inline = 0;
    this.unknown = new Map();
    this.pending = '';
    this.quiet = false;
  }
  page(p, n) {
    const id = this.pages.length;
    const label = p.replace(/\$|\\[a-zA-Z]+|[{}]/g, '').trim();
    this.pages.push({ p: label, n: n ? Number(String(n).replace(/\D.*$/, '')) || null : null });
    this.pending += `<a class="pg" id="p${id}" data-i="${id}">${esc(label)}</a>`;
  }
  note(t) {
    const k = this.notes.length + 1;
    this.notes.push(null);
    const n = this.notes.length - 1;
    this.notes[n] = { raw: t, page: this.pages.length - 1 };
    this.calls = (this.calls ?? []).concat(k);
    return String(k);
  }
  figure(t) {
    this.figures.push({ t: new Reader().text(t).replace(/<sup class="call".*?<\/sup>/g, '').replace(/[\u0002\u0003]/g, ' ').replace(/<\/?p>/g, ' ').replace(/\s+/g, ' ').trim(), page: this.pages.length - 1 });
  }
  plain(t) {
    const r = new Reader();
    return r.text(t).replace(/<span class="m" data-x="([^"]*)"><\/span>/g, (_, x) => `$${x}$`).replace(/<[^>]+>/g, '').replace(/&quot;/g, '"').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&').replace(/\s+/g, ' ').trim();
  }
  flush() {
    const p = this.pending;
    this.pending = '';
    return p;
  }
  formula(x, shown, env) {
    const s = env ? display(env, x, this) : math(x, this);
    if (!s) return this.flush();
    if (shown) this.displays.push({ x: s, page: this.pages.length - 1 });
    else this.inline++;
    const call = '';
    return `${this.flush()}<span class="m${shown ? ' d' : ''}" data-x="${attr(s)}"></span>${call}`;
  }

  /** Text to HTML; paragraphs are cut later, at the \u0001 a blank line leaves. */
  text(s) {
    let out = '';
    let i = 0;
    const stack = [];
    const endDecl = () => stack.splice(0).reverse().map((t) => `</${tag(t)}>`).join('');
    while (i < s.length) {
      const c = s[i];
      if (c === '\\') {
        if (s[i + 1] === '[' || s[i + 1] === '(') {
          const shut = s[i + 1] === '[' ? '\\]' : '\\)';
          let e = s.indexOf(shut, i + 2);
          // \\[2pt] inside a display is not its end, and \\] neither
          while (e > 0 && s[e - 1] === '\\' && s[e - 2] !== '\\') e = s.indexOf(shut, e + 1);
          if (e < 0) e = s.length;
          out += this.formula(s.slice(i + 2, e), s[i + 1] === '[');
          i = e + 2;
          continue;
        }
        const m = /^\\([A-Za-z@]+)\*?/.exec(s.slice(i, i + 60));
        if (!m) {
          const x = s[i + 1] ?? '';
          if (x in ACCENTS && !/[A-Za-z]/.test(x)) {
            const [a, e] = argument(s, i + 2);
            const b = a.replace(/^\\([ij])\s*$/, '$1');
            out += /^[A-Za-zæœ]/.test(b) ? (b[0] + ACCENTS[x] + b.slice(1)).normalize('NFC') : esc(b);
            i = e;
            continue;
          }
          if (x === '\\') {
            i += 2;
            const o = /^\*?\s*\[[^\]]*\]/.exec(s.slice(i, i + 40));
            if (o) i += o[0].length;
            out += '<br>';
            continue;
          }
          if (x === ' ' || x === '\n') out += ' ';
          else if (x === ',' || x === ';' || x === ':') out += '\u2009';
          else if ('&%$#_{}'.includes(x)) out += esc(x);
          i += 2;
          continue;
        }
        const name = m[1];
        i += m[0].length;
        if (name === 'begin') {
          let env;
          [env, i] = argument(s, i);
          env = env.trim();
          // the matching \end
          let d = 1;
          const re = new RegExp(`\\\\(begin|end)\\s*\\{${env.replace(/\*/g, '\\*')}\\}`, 'g');
          re.lastIndex = i;
          let q;
          let e = s.length;
          let after = s.length;
          while ((q = re.exec(s))) {
            d += q[1] === 'begin' ? 1 : -1;
            if (!d) {
              e = q.index;
              after = re.lastIndex;
              break;
            }
          }
          let body = s.slice(i, e);
          i = after;
          if (MATHENV.test(env)) {
            out += this.formula(body, true, env);
          } else if (/^(tabular|longtable|tabularx|array)\*?$/.test(env)) {
            out += env === 'array' ? this.formula(`\\begin{array}${body}\\end{array}`, true) : this.table(env, body);
          } else {
            const t = BLOCK[env];
            const skip = { minipage: [3, 1], multicols: [0, 1], list: [0, 2], otherlanguage: [0, 1], adjustwidth: [0, 2], spacing: [0, 1], enumerate: [1, 0], itemize: [1, 0], figure: [1, 0], table: [1, 0], wrapfigure: [1, 2] }[env.replace('*', '')];
            if (skip) {
              let k = 0;
              for (let a = 0; a < skip[0]; a++) [, k] = optional(body, k);
              for (let a = 0; a < skip[1]; a++) [, k] = argument(body, k);
              body = body.slice(k);
            }
            const tg = t ?? 'div';
            if (!t) this.unknown.set(`{${env}}`, (this.unknown.get(`{${env}}`) ?? 0) + 1);
            out += `\u0002<${tg}>${this.text(body)}</${tag(tg)}>\u0003`;
          }
          continue;
        }
        if (name === 'end') {
          [, i] = argument(s, i);
          continue;
        }
        if (name === 'page' || name === 'pagetab') {
          let n, p;
          [n, i] = optional(s, i);
          [p, i] = argument(s, i);
          this.page(p, n);
          out += this.flush();
        } else if (name === 'note' || name === 'footnote' || name === 'pnote') {
          let t;
          [, i] = optional(s, i);
          [t, i] = argument(s, i);
          const k = this.note(t);
          out += `<sup class="call" data-n="${k}">${k}</sup>`;
        } else if (name === 'footnotemark') {
          let n;
          [n, i] = optional(s, i);
          out += `<sup class="call">${esc(n ?? '*')}</sup>`;
        } else if (name === 'footnotetext') {
          let n, t;
          [n, i] = optional(s, i);
          [t, i] = argument(s, i);
          const k = this.note(t);
          this.notes[k - 1].mark = n ?? '*';
        } else if (name === 'figureplace') {
          let t;
          [t, i] = argument(s, i);
          this.figure(t);
          out += `\u0002<div class="fig">Figure: ${this.text(t)}</div>\u0003`;
        } else if (name === 'sic' || name === 'uncertain' || name === 'supplied') {
          let t;
          [t, i] = argument(s, i);
          out += `<span class="${{ sic: 'sic', uncertain: 'unc', supplied: 'sup' }[name]}">${this.text(t)}</span>`;
        } else if (name === 'ill') {
          if (s.startsWith('{}', i)) i += 2;
          out += '<span class="ill">[…]</span>';
        } else if (name === 'ensuremath') {
          let t;
          [t, i] = argument(s, i);
          out += this.formula(t, false);
        } else if (name === 'reflectbox' || name === 'llap' || name === 'rlap' || name === 'clap') {
          let t;
          [t, i] = argument(s, i);
          out += this.text(t);
        } else if (name === 'rotatebox') {
          let t;
          [, i] = optional(s, i);
          [, i] = argument(s, i);
          [t, i] = argument(s, i);
          out += this.text(t);
        } else if (name === 'marginpar') {
          let t;
          [, i] = optional(s, i);
          [t, i] = argument(s, i);
          out += `<span class="marg">${this.text(t)}</span>`;
        } else if (name === 'eulersign') {
          let t;
          [t, i] = argument(s, i);
          out += String.fromCodePoint(Number(t) || 63);
        } else if (name in STYLE) {
          let t;
          [t, i] = argument(s, i);
          out += `<${STYLE[name]}>${this.text(t)}</${tag(STYLE[name])}>`;
        } else if (name in DECL) {
          stack.push(DECL[name]);
          out += `<${DECL[name]}>`;
          if (s[i] === ' ' || s[i] === '\n') i++;
        } else if (name in ACCENTS) {
          const [a, e] = argument(s, i);
          i = e;
          out += (a.replace(/^\\([ij])\s*$/, '$1')[0] + ACCENTS[name] + a.slice(1)).normalize('NFC');
        } else if (name === 'foreignlanguage' || name === 'textcolor' || name === 'href') {
          let t;
          [, i] = argument(s, i);
          [t, i] = argument(s, i);
          out += this.text(t);
        } else if (name === 'raisebox' || name === 'parbox' || name === 'resizebox') {
          let t;
          [, i] = argument(s, i);
          for (let k = 0; k < 3; k++) [, i] = optional(s, i);
          if (name === 'parbox' || name === 'raisebox') [t, i] = argument(s, i);
          else {
            [, i] = argument(s, i);
            [t, i] = argument(s, i);
          }
          out += this.text(t);
        } else if (name === 'makebox' || name === 'framebox' || name === 'shortstack' || name === 'smash') {
          let t;
          for (let k = 0; k < 2; k++) [, i] = optional(s, i);
          [t, i] = argument(s, i);
          out += `<span class="nb">${this.text(t)}</span>`;
        } else if (name === 'multicolumn') {
          let t;
          [, i] = argument(s, i);
          [, i] = argument(s, i);
          [t, i] = argument(s, i);
          out += this.text(t);
        } else if (name === 'item') {
          let t;
          [t, i] = optional(s, i);
          out += t ? `\u0001${this.text(t)} ` : '<li>';
        } else if (name === 'par' || name === 'bigskip' || name === 'medskip' || name === 'smallskip' || name === 'newpage' || name === 'clearpage') out += '\u0001';
        else if (name === 'hfill' || name === 'dotfill' || name === 'hrulefill' || name === 'hfil') out += name === 'dotfill' ? ' . . . . ' : '\u2003';
        else if (name === 'hrule' || name === 'hline') out += '';
        else if (name === 'newline') out += '<br>';
        else if (name === 'verb') {
          const q = s[i];
          const e = s.indexOf(q, i + 1);
          out += `<code>${esc(s.slice(i + 1, e))}</code>`;
          i = e + 1;
        } else if (name in LETTERS) {
          out += LETTERS[name];
          if (s.startsWith('{}', i)) i += 2;
          else if (/^\s/.test(s[i] ?? '') && !name.endsWith('quad')) i = skipSpace(s, i);
        } else if (name in DROP) {
          const [o, n] = DROP[name];
          for (let k = 0; k < o; k++) [, i] = optional(s, i);
          for (let k = 0; k < n; k++) [, i] = argument(s, i);
        } else if (/^(section|subsection|chapter|paragraph|part)$/.test(name)) {
          let t;
          [, i] = optional(s, i);
          [t, i] = argument(s, i);
          out += `\u0002<h3>${this.text(t)}</h3>\u0003`;
        } else {
          // a length set by hand: \parskip=3pt, \leftskip 1em plus 1fil
          const g = /^\s*=?\s*-?[\d.]*\s*(?:\\(?!(?:page|note|sic)\b)[A-Za-z]+|pt|em|ex|cm|mm|in|sp)?(?:\s*(?:plus|minus)\s*-?[\d.]+\s*(?:fil+|pt|em|ex|mm|cm))*/.exec(s.slice(i, i + 60));
          if (!QUIET.has(name) && /skip$|indent$|sep$|stretch$|penalty$|tolerance$|width$|height$|space$|rulewidth$|badness$|fuzz$|surround$|hbadness|hangafter|looseness|count\d*|kern$|advance|catcode|lccode|numexpr|^dimen|dimexpr|pagegoal|pagetotal|maxdimen/.test(name)) i += g ? g[0].length : 0;
          else if (!QUIET.has(name)) this.unknown.set(name, (this.unknown.get(name) ?? 0) + 1);
          if (s.startsWith('{}', i)) i += 2;
        }
        continue;
      }
      if (c === '$') {
        const two = s[i + 1] === '$';
        let e = i + (two ? 2 : 1);
        let d = 0;
        for (; e < s.length; e++) {
          if (s[e] === '\\') e++;
          else if (s[e] === '{') d++;
          else if (s[e] === '}') d--;
          else if (s[e] === '$' && d <= 0) break;
        }
        out += this.formula(s.slice(i + (two ? 2 : 1), e), two);
        i = e + (two ? 2 : 1);
        continue;
      }
      if (c === '{') {
        const e = closing(s, i);
        out += this.text(s.slice(i + 1, e - 1));
        i = e;
        continue;
      }
      if (c === '}') {
        i++;
        continue;
      }
      if (c === '~') out += '\u00a0';
      else if (c === '`' && s[i + 1] === '`') (out += '“'), i++;
      else if (c === "'" && s[i + 1] === "'") (out += '”'), i++;
      else if (c === '`') out += '‘';
      else if (c === "'") out += '’';
      else if (c === '-' && s.startsWith('---', i)) (out += '—'), (i += 2);
      else if (c === '-' && s[i + 1] === '-') (out += '–'), i++;
      else if (c === '\n') {
        const b = /^\n[ \t]*\n\s*/.exec(s.slice(i, i + 200));
        if (b) {
          out += '\u0001';
          i += b[0].length;
          continue;
        }
        out += '\n';
      } else if (c === '&') out += ' ';
      else out += esc(c);
      i++;
    }
    return out + endDecl();
  }

  table(env, body) {
    let i = 0;
    if (/x|\*/.test(env.slice(-1))) [, i] = argument(body, i);
    [, i] = optional(body, i);
    let spec;
    [spec, i] = argument(body, i);
    const cols = columns(spec).replace(/[|:]/g, '');
    const rows = split(body.slice(i).replace(/\\(?:endfirsthead|endhead|endfoot|endlastfoot|toprule|midrule|bottomrule)(?![A-Za-z])/g, '\\hline '), '\\\\');
    let h = '';
    for (const r of rows) {
      const line = /\\hline/.test(r);
      const t = r.replace(/\\hline/g, '').replace(/\\cline\s*\{[^}]*\}/g, '').replace(/\\noalign\s*\{(?:[^{}]|\{[^{}]*\})*\}/g, '');
      if (!t.trim()) continue;
      let k = 0;
      h += `<tr${line ? ' class="hl"' : ''}>`;
      for (const cell of split(t, '&')) {
        const q = /^\s*\\multicolumn/.exec(cell);
        let span = 1;
        let al = cols[k] ?? 'l';
        let txt = cell;
        if (q) {
          let a, b, j;
          [a, j] = argument(cell, q[0].length);
          [b, j] = argument(cell, j);
          [txt, j] = argument(cell, j);
          txt += cell.slice(j);
          span = Number(a) || 1;
          al = columns(b).replace(/[|:]/g, '')[0] ?? 'c';
        }
        h += `<td${span > 1 ? ` colspan="${span}"` : ''}${al === 'l' ? '' : ` class="${al}"`}>${this.text(txt).replace(/[\u0001-\u0003]/g, ' ')}</td>`;
        k += span;
      }
      h += '</tr>';
    }
    return `\u0002<div class="tw"><table>${h}</table></div>\u0003`;
  }

  /** The whole body, cut in paragraphs. */
  body(s) {
    let h = this.text(s);
    h = h.replace(/\u0002/g, '\u0001\u0002').replace(/\u0003/g, '\u0003\u0001');
    // inside a block the paragraph marks are line breaks
    let d = 0;
    let out = '';
    for (const c of h) {
      if (c === '\u0002') d++;
      else if (c === '\u0003') d--;
      else if (c === '\u0001' && d > 0) out += '<br>';
      else out += c;
    }
    return out
      .split('\u0001')
      .map((p) => p.trim())
      .filter(Boolean)
      .map((p) => (/^<(div|blockquote|ul|ol|h3)\b/.test(p) ? p.replace(/(<br>\s*)+(?=<\/)/g, '').replace(/(<div[^>]*>)(\s*<br>)+/g, '$1') : `<p>${p}</p>`))
      .join('\n');
  }

  notesHtml() {
    const out = [];
    for (let k = 0; k < this.notes.length; k++) {
      const n = this.notes[k];
      out.push({ k: k + 1, h: this.text(n.raw).replace(/[\u0001-\u0003]/g, ' '), page: n.page });
    }
    return out;
  }
}

export function read(source) {
  const [head, ...rest] = source.split('\\begin{document}');
  const macros = new Map();
  const envs = new Map();
  definitions(stripComments(head), macros, envs);
  let body = rest.join('\\begin{document}').split('\\end{document}')[0];
  body = definitions(stripComments(body), macros, envs);
  body = expand(body, macros, envs).replace(/\\(?:begingroup|endgroup|bgroup|egroup|makeatletter|makeatother|ignorespacesafterend)(?![A-Za-z])/g, '');
  const r = new Reader();
  // \\protected\\def\\S{\\ifmmode\\mathrm S\\else…\\fi}: another sign in a formula
  r.mm = [...source.matchAll(/\\def\\([A-Za-z]+)\s*\{\\ifmmode([\s\S]*?)\\else/g)].map((m) => [m[1], m[2]]);
  const html = r.body(body);
  const notes = r.notesHtml();
  return { head, body, html, notes, reader: r };
}
