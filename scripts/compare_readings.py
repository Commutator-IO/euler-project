#!/usr/bin/env python3
"""List every place where two independent readings of the same pages differ.

    scripts/compare_readings.py FIRST.tex SECOND.tex [--context 6]

Both files mark pages with \\page{N}. What prints the same is made equal first (spaces, the
notes, \\sic, \\uncertain, \\supplied, delimiter sizes); the rest is compared token by token,
page by page. Each line gives the page and the two readings, called X and Y: look at the scan
before choosing, and do not assume that the first reading is right. Exit status 1 if they differ.
"""
import argparse
import difflib
import re
import sys


def drop(s, name):
    """Remove \\name{...} with its balanced argument."""
    out, i, key = [], 0, "\\" + name + "{"
    while (j := s.find(key, i)) >= 0:
        out.append(s[i:j])
        k, depth = j + len(key), 1
        while k < len(s) and depth:
            if s[k] == "\\":
                k += 1
            elif s[k] in "{}":
                depth += 1 if s[k] == "{" else -1
            k += 1
        i = k
    return "".join(out) + s[i:]


def pages(path):
    s = open(path, encoding="utf-8").read()
    s = s.split("\\begin{document}", 1)[-1].split("\\end{document}", 1)[0]
    s = re.sub(r"(?<!\\)%.*", "", s)
    s = drop(drop(s, "note"), "figureplace")
    s = re.sub(r"\\(sic|uncertain|supplied|text|textrm|mathrm)\b", "", s)
    s = re.sub(r"\\(left|right|[bB]igg?[lr]?|displaystyle|quad|qquad|noindent|medskip|smallskip|bigskip)(?![A-Za-z])", " ", s)
    s = re.sub(r"\\[,;:! ]|~", " ", s).replace("\\dfrac", "\\frac").replace("\\tfrac", "\\frac")
    parts = re.split(r"\\page(?:\[[^\]]*\])?\{([^}]*)\}", s)
    out = {"(start)": parts[0]}
    for n, body in zip(parts[1::2], parts[2::2]):
        out[n] = out.get(n, "") + body
    tok = re.compile(r"\\[A-Za-z]+|\\.|[^\W\d_]+|\d+|[^\s{}$]")
    return {n: tok.findall(b) for n, b in out.items()}


def main():
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("first")
    ap.add_argument("second")
    ap.add_argument("--context", type=int, default=6)
    a = ap.parse_args()
    x, y = pages(a.first), pages(a.second)
    count = 0
    for n in list(x) + [n for n in y if n not in x]:
        if n not in x or n not in y:
            if x.get(n) or y.get(n):
                count += 1
                print(f"p. {n}: only in {'X' if n in x else 'Y'}")
            continue
        p, q = x[n], y[n]
        for op, i, j, k, l in difflib.SequenceMatcher(None, p, q, autojunk=False).get_opcodes():
            if op != "equal":
                count += 1
                before = " ".join(p[max(0, i - a.context):i])
                print(f"p. {n}: … {before} [X: {' '.join(p[i:j]) or '∅'} | Y: {' '.join(q[k:l]) or '∅'}]")
    print(f"{count} differences on {len(set(x) | set(y))} pages", file=sys.stderr)
    return 1 if count else 0


if __name__ == "__main__":
    sys.exit(main())
