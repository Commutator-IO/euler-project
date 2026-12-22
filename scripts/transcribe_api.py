#!/usr/bin/env python3
"""Transcribe untranscribed works of Euler with the Claude API, in batches (half price), under a hard spending cap.

    pip install anthropic pillow         # also needed: pdftoppm (poppler), curl, tectonic
    export EULER_API_KEY=...             # a key of the Console organization that holds the credits
    scripts/transcribe_api.py plan   --model ID --price IN OUT               # free: what would be sent, and its bound
    scripts/transcribe_api.py submit --model ID --price IN OUT --limit 3     # PAID: asks before sending
    scripts/transcribe_api.py collect                                        # fetch the results, record the real cost
    scripts/transcribe_api.py assemble                                       # apply corrections, compile, index
    scripts/transcribe_api.py status

IN and OUT are the model's list prices in USD per million tokens (before the batch discount): take them from the
pricing page, the cap is only as good as they are.

Each work goes through two passes: `submit` sends the transcription; after `collect`, `submit` again sends the draft
back with the same pages for a second reading, which returns corrections. Then `assemble`.

The cap. Before anything is sent, the most it can cost (every input token, and max_tokens of output for each request)
is written to the ledger as a reservation, and nothing is sent if spent + reserved would pass the cap. When a batch is
collected the reservation is replaced by the cost computed from the usage the API reports. A submission whose outcome
is unknown keeps its reservation. The ledger knows only what this script sends: other use of the same account is not
counted, so also leave auto-reload off in the Console. `new-period` starts the count again for a new month's credit.

The ledger and the answers are in api-state/, which is tracked: in a container that does not last, commit and push it
after every submit and collect, or the cap forgets what was spent. The page images stay in archives/api/ (git-ignored)
and go to the Claude API and nowhere else. The key has its own variable so that no other program picks it up.
"""
import argparse, base64, datetime, fcntl, json, math, os, re, shutil, subprocess, sys
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
ARCH, WORK = ROOT / "archives", ROOT / "archives" / "api"
STATE = ROOT / "api-state"
LEDGER = STATE / "ledger.json"
HARD_MAX = 200.0        # no --cap may pass this
DEFAULT_CAP = 190.0
BATCH = 0.5             # batch price / list price
CHUNK = 6               # scan pages per request
EDGE = 2000             # long edge of a page image, pixels
MAX_IMG_TOKENS = 4784   # the API scales larger images down to this
MAX_OUT = {"t": 40000, "v": 24000}
MAX_BYTES = 200_000_000  # base64 per batch; the API's limit is 256 MB
SKIP = {627}            # the Archive's scan of E627 is another work
SIDEWAYS = {218, 562, 588, 591, 720, 721}  # scans of two printed pages, lying on their side: turned a quarter anticlockwise

RULES = r"""You transcribe printed works of Leonhard Euler (1726-1862) from page images into LaTeX.

- Read the images. Never complete or correct the text from memory, a modern edition or a translation. What cannot be
  read is \ill{}; a doubtful reading is \uncertain{...}; a letter you add is \supplied{...}.
- Transcribe everything on the pages that belongs to the work: no summary, no omission. Leave out other articles that
  share a page, blank pages, library stamps, running heads, signatures and catchwords.
- Keep the spelling, u/v and i/j, capitals, abbreviations, punctuation and paragraphs as printed. Normalise only:
  long s to s, the printer's -+ to +, words broken across lines or pages joined.
- Begin each printed page with \page[N]{P}: N is the scan number given before the image, P the printed page number.
  Leave a blank line before it only if a new paragraph begins with the page.
- Mathematics in TeX as printed: aa stays aa, l for the logarithm stays l, full stops between factors as \cdot,
  but the full stop after a differential sign (\partial . pzz) as a full stop. Roots with \sqrt or \sqrt[n], keeping
  the printed brackets: \sqrt{(aa+bb)}. Capitals as plain math letters, roman or italic alike,
  but Fraktur letters always with \mathfrak: they often stand beside the same roman letter with another meaning.
  Displays in \[...\] or align*. No line may be wider than about 16 cm: break long displays with multline* or aligned.
- Read every digit and exponent from its shape, not from what the calculation requires: small 3 and 5 are easily
  confused, and where they contradict the calculation the print is transcribed.
- A misprint is kept as \sic{...}, with a short English \note{...} only if the correction is certain. Inside
  mathematics wrap these text macros: \text{\sic{$5$}}.
- Figures and plates: \figureplace{Fig. 2: a few words}. Headings: \begin{center}{\large ...}\end{center}.
- Only amsmath, amssymb and the macros named here; functions they lack as \operatorname{tang}. Count the closing
  braces of nested fractions. No preamble, no \documentclass, no \begin{document}, no \input.
"""

T_TASK = r"""{entry}

The scan of E{n} has {total} pages. Transcribe scan pages {a} to {b}.{context}
A word broken between two parts belongs whole to the part where it begins: finish the last word from the page that
follows, and leave out at the start the end of a word begun before.

Answer exactly in this form:
<language>la, fr, de, it or en</language>
<source>periodical or book, volume and year of publication, from the catalogue entry only, in the form
Nova Acta Acad. Petrop. 6 (1790)</source>
<skipped>scan pages among {a} to {b} that hold nothing of this work, comma-separated, or empty</skipped>
<latex>
the transcription
</latex>
<remarks>one per line: misprints, doubtful places, missing pages, apparent errors of Euler's own with the reason;
nothing on where this part begins or ends</remarks>
"""

V_TASK = r"""Below is a first transcription of scan pages {a} to {b} of E{n}. Read it against the images, character by
character: numbers, exponents, signs, indices and formulas first, then words, omitted lines, and paragraphs. Report
each place where the transcription differs from the print, or breaks the rules, or is not valid LaTeX.

`old` is copied exactly from the transcription and long enough to occur only once in it; `new` replaces it. Do not
report what is right, and do not correct the printer or Euler silently: the print rules. An empty list is a good answer.

<latex>
{draft}
</latex>
"""

V_SCHEMA = {"type": "object", "additionalProperties": False, "required": ["edits"], "properties": {"edits": {
    "type": "array", "items": {"type": "object", "additionalProperties": False, "required": ["old", "new", "why"],
                               "properties": {k: {"type": "string"} for k in ("old", "new", "why")}}}}}


def die(msg):
    sys.exit(f"transcribe_api: {msg}")


# ---- ledger -------------------------------------------------------------------------------------------------------

def load():
    if LEDGER.exists():
        return json.loads(LEDGER.read_text())
    return {"period": str(datetime.date.today()), "batches": []}


def connect(**options):
    import anthropic
    key = os.environ.get("EULER_API_KEY")
    if not key:
        die("EULER_API_KEY is not set")
    # a session of another program may have set its own ANTHROPIC_* variables, which the SDK would read
    for name in [v for v in os.environ if v.startswith("ANTHROPIC_")]:
        del os.environ[name]
    base = os.environ.get("EULER_API_URL", "https://api.anthropic.com")
    return anthropic.Anthropic(api_key=key, base_url=base, **options)


def save(led):
    STATE.mkdir(exist_ok=True)
    tmp = LEDGER.with_suffix(".tmp")
    tmp.write_text(json.dumps(led, indent=1))
    tmp.replace(LEDGER)


def committed(led):
    """USD spent in this period, and USD reserved by batches whose cost is not known yet (of any period)."""
    spent = sum(b["cost"] for b in led["batches"] if b["cost"] is not None and b["period"] == led["period"])
    return spent, sum(b["reserved"] for b in led["batches"] if b["cost"] is None)


def usage_cost(u, price):
    """USD of one batch result, cache writes counted at the dearer rate and cache reads as plain input."""
    inp = (u.input_tokens or 0) + 2 * (u.cache_creation_input_tokens or 0) + (u.cache_read_input_tokens or 0)
    return BATCH * (inp * price[0] + (u.output_tokens or 0) * price[1]) / 1e6


# ---- works and pages ----------------------------------------------------------------------------------------------

def catalogue():
    out = {}
    for line in (ROOT / "docs/pages.tsv").read_text().splitlines()[1:]:
        e, scan, printed, _, title = line.split("\t")
        if e.isdigit() and scan.isdigit():
            # a scan shorter than the printed work is a fragment, or the page numbers of the table are wrong
            whole = printed.isdigit() and int(scan) >= int(printed) > 0
            out[int(e)] = {"scan": int(scan), "whole": whole, "title": title}
    return out


def entry(n):
    """The entry of Enestroem's index for E<n>, from the Euler Archive."""
    pdf, txt = WORK / "enestrom.pdf", WORK / "enestrom.txt"
    if not txt.exists():
        subprocess.run(["curl", "-sfL", "-m", "120", "-o", pdf,
                        "http://eulerarchive.maa.org/resources/enestrom/Enestrom_Index.pdf"], check=True)
        subprocess.run(["pdftotext", "-layout", pdf, txt], check=True)
    m = re.search(rf"^\s*E{n}\b.*?(?=\n\s*\n|\n\s*E\d+\b)", txt.read_text(), re.M | re.S)
    return re.sub(r"\s+", " ", m.group(0)).strip() if m else ""


def scan(n):
    pdf = ARCH / f"E{n:03d}.pdf"
    if not pdf.exists():
        subprocess.run([ROOT / "scripts/fetch.sh", str(n)], cwd=ROOT, check=True, stdout=subprocess.DEVNULL)
    info = subprocess.run(["pdfinfo", pdf], check=True, capture_output=True, text=True).stdout
    return pdf, int(re.search(r"Pages:\s+(\d+)", info).group(1))


def image(n, p):
    from PIL import Image
    f = WORK / f"E{n:03d}" / f"p{p:03d}.png"
    if not f.exists():
        f.parent.mkdir(parents=True, exist_ok=True)
        subprocess.run(["pdftoppm", "-gray", "-png", "-singlefile", "-scale-to", str(EDGE), "-f", str(p), "-l", str(p),
                        ARCH / f"E{n:03d}.pdf", f.with_suffix("")], check=True)
        if n in SIDEWAYS:
            with Image.open(f) as im:
                turned = im.transpose(Image.Transpose.ROTATE_90)
            turned.save(f)
    with Image.open(f) as im:
        w, h = im.size
    tokens = min(MAX_IMG_TOKENS, math.ceil(w / 28) * math.ceil(h / 28))
    data = base64.standard_b64encode(f.read_bytes()).decode()
    return tokens, data


def chunks(total):
    k = math.ceil(total / CHUNK)
    cut = [round(i * total / k) for i in range(k + 1)]
    return [(cut[i] + 1, cut[i + 1]) for i in range(k)]


def rfile(n, stage, i):
    return STATE / f"E{n:03d}" / f"{stage}{i:02d}.json"


def result(n, stage, i):
    f = rfile(n, stage, i)
    return json.loads(f.read_text()) if f.exists() else None


def good(r):
    return bool(r) and r["ok"]


def next_stage(n, total):
    """'t' or 'v' with the chunks still to send, or None when both passes are complete."""
    for stage in "tv":
        todo = [i for i in range(len(chunks(total))) if not good(result(n, stage, i))]
        if todo:
            return stage, todo
    return None, []


def tag(text, name):
    m = re.search(rf"<{name}>\n?(.*?)\n?</{name}>", text, re.S)
    return m.group(1).strip("\n") if m else None


def make_request(n, total, stage, i, args):
    """(request, worst cost in USD, bytes of image data)"""
    a, b = chunks(total)[i]
    fmt = {}
    if stage == "t":
        first, last = max(1, a - 1), min(total, b + 1)
        near = [p for p in (a - 1, b + 1) if 1 <= p <= total]
        ctx = f" Scan pages {' and '.join(map(str, near))} are shown for context only." if near else ""
        text = T_TASK.format(entry="Catalogue entry: " + entry(n), n=n, total=total, a=a, b=b, context=ctx)
    else:
        first, last = a, b
        text = V_TASK.format(n=n, a=a, b=b, draft=result(n, "t", i)["latex"])
        fmt = {"format": {"type": "json_schema", "schema": V_SCHEMA}}
    content, tokens, size = [], 0, 0
    for p in range(first, last + 1):
        t, data = image(n, p)
        tokens, size = tokens + t, size + len(data)
        content += [{"type": "text", "text": f"Scan page {p}:"},
                    {"type": "image", "source": {"type": "base64", "media_type": "image/png", "data": data}}]
    content.append({"type": "text", "text": text})
    # one token per character of text and 2000 to spare is far above what a tokenizer gives
    tokens += len(RULES) + len(text) + len(json.dumps(V_SCHEMA)) + 50 * len(content) + 2000
    worst = BATCH * (tokens * args.price[0] + MAX_OUT[stage] * args.price[1]) / 1e6
    params = {"model": args.model, "max_tokens": MAX_OUT[stage], "system": RULES,
              "output_config": {"effort": args.effort, **fmt}, "messages": [{"role": "user", "content": content}]}
    return {"custom_id": f"E{n:03d}-{stage}-{i:02d}", "params": params}, worst, size


def select(args, led):
    cat = catalogue()
    if args.works:
        nums = [int(x) for x in args.works.split(",")]
    else:
        nums = sorted((n for n, w in cat.items() if w["whole"] and w["scan"] <= args.max_pages and n not in SKIP),
                      key=lambda n: (cat[n]["scan"], n))
    busy = {r.split("-")[0] for b in led["batches"] if b["cost"] is None for r in b["requests"]}
    return [n for n in nums if n in cat and f"E{n:03d}" not in busy
            and not (ROOT / f"transcripts/E{n:03d}").exists()]


# ---- commands -----------------------------------------------------------------------------------------------------

def build(args, led):
    """The requests that fit under the cap, whole works only."""
    spent, reserved = committed(led)
    room = args.cap - spent - reserved
    tries = {}
    for b in led["batches"]:
        for r in b["requests"]:
            tries[r] = tries.get(r, 0) + 1
    reqs, total_cost, size, works = [], 0.0, 0, []
    for n in select(args, led):
        if len(works) >= args.limit:
            break
        try:
            _, total = scan(n)
        except subprocess.CalledProcessError:
            print(f"E{n}: no scan, passed over")
            continue
        stage, todo = next_stage(n, total)
        if not stage:
            continue
        if any(tries.get(f"E{n:03d}-{stage}-{i:02d}", 0) >= args.tries for i in todo):
            print(f"E{n}: {args.tries} attempts failed, passed over (--tries to raise)")
            continue
        made = [make_request(n, total, stage, i, args) for i in todo]
        cost, more = sum(m[1] for m in made), sum(m[2] for m in made)
        if total_cost + cost > room:
            print(f"Stopping before E{n}: it could pass the cap.")
            break
        if size + more > MAX_BYTES:
            print(f"Stopping before E{n}: the batch is full, submit again for the rest.")
            break
        reqs += [m[0] for m in made]
        total_cost, size = total_cost + cost, size + more
        works.append(f"E{n}{'' if stage == 't' else ' (second reading)'}")
    return reqs, total_cost, works, spent, reserved


def show(args, built):
    reqs, cost, works, spent, reserved = built
    print(f"{len(works)} works, {len(reqs)} requests: {', '.join(works) or 'nothing to send'}")
    print(f"At most ${cost:.2f} for these (the real cost is usually far lower).")
    print(f"Spent ${spent:.2f}, reserved ${reserved:.2f}, cap ${args.cap:.2f}.")


def cmd_plan(args, led):
    show(args, build(args, led))


def cmd_submit(args, led):
    import anthropic
    built = build(args, led)
    show(args, built)
    reqs, cost, _, spent, reserved = built
    if not reqs:
        return
    if not args.yes and input("Send? This is paid. [y/N] ").strip().lower() != "y":
        return print("Nothing sent.")
    if spent + reserved + cost > min(args.cap, HARD_MAX):
        die("the cap would be passed; nothing sent")
    client = connect(max_retries=0)  # a blind retry could create, and bill, a second batch
    rec = {"id": None, "period": led["period"], "created": datetime.datetime.now().isoformat(timespec="seconds"),
           "price": args.price, "reserved": cost, "cost": None, "requests": [r["custom_id"] for r in reqs]}
    led["batches"].append(rec)
    save(led)  # the reservation is on disk before the money can move
    try:
        rec["id"] = client.messages.batches.create(requests=reqs).id
    except anthropic.APIStatusError as e:
        if e.status_code < 500:  # refused: nothing was created
            led["batches"].remove(rec)
            save(led)
            die(f"refused by the API, nothing sent: {e.message}")
        save(led)
        die(f"the API failed ({e.status_code}); the batch may exist, so its reservation is kept. See the Console.")
    except anthropic.APIConnectionError:
        die("the connection failed; the batch may exist, so its reservation is kept. See the Console.")
    save(led)
    print(f"Sent as {rec['id']}. Most batches end within an hour; then run collect.")


def parse(stage, msg):
    text = "".join(b.text for b in msg.content if b.type == "text")
    r = {"ok": False, "stop": msg.stop_reason, "raw": text}
    if msg.stop_reason != "end_turn":
        return r
    if stage == "v":
        try:
            r["edits"] = json.loads(text)["edits"]
            r["ok"] = True
        except (ValueError, KeyError, TypeError):
            pass
        return r
    r["latex"] = tag(text, "latex")
    for k in ("language", "source", "skipped", "remarks"):
        r[k] = (tag(text, k) or "").strip()
    r["ok"] = r["latex"] is not None
    return r


def cmd_collect(args, led):
    client = connect()
    for b in led["batches"]:
        if b["cost"] is not None or not b["id"]:
            continue
        if client.messages.batches.retrieve(b["id"]).processing_status != "ended":
            print(f"{b['id']}: still running")
            continue
        cost, ok, seen = 0.0, 0, set()
        for res in client.messages.batches.results(b["id"]):
            seen.add(res.custom_id)
            if res.result.type != "succeeded":  # errored, canceled and expired requests are not billed
                print(f"{res.custom_id}: {res.result.type}")
                continue
            cost += usage_cost(res.result.message.usage, b["price"])
            e, stage, i = res.custom_id.split("-")
            r = parse(stage, res.result.message)
            out = rfile(int(e[1:]), stage, int(i))
            out.parent.mkdir(parents=True, exist_ok=True)
            out.write_text(json.dumps(r, ensure_ascii=False, indent=1))
            ok += r["ok"]
            if not r["ok"]:
                print(f"{res.custom_id}: unusable answer ({r['stop']})")
        if seen != set(b["requests"]):
            print(f"{b['id']}: results incomplete, reservation kept")
            continue
        b["cost"], b["period"] = cost, led["period"]  # counted now, even if sent before new-period
        save(led)
        print(f"{b['id']}: {ok} of {len(b['requests'])} usable, ${cost:.2f} (reserved ${b['reserved']:.2f})")
    cmd_status(args, led)


LANG = {"fr": "french", "de": "german", "it": "italian", "en": "english"}
FORBIDDEN = re.compile(r"\\(input|include|openin|openout|read|write|immediate|directlua|special|usepackage|"
                       r"documentclass|catcode|csname|def|let)\b|\\(begin|end)\{document\}")


def tex_escape(s):
    return re.sub(r"([&%#_$])", r"\\\1", s)


def join_pages(body):
    """Take out the blank line before a page mark where the sentence runs on, which would begin a paragraph."""
    mark = r"(\\page\[\d+\]\{[^{}]*\})"
    return re.sub(rf"\n\s*\n{mark}\s*(?=[a-z$]|\\\[|\\begin\{{(?:align|multline|gather)|\\sic\{{[a-z])", r"\n\1\n", body)


def assemble(n, meta):
    """Return (tex, number of corrections applied, problems)."""
    _, total = scan(n)
    parts, remarks, problems, applied, langs, source = [], [], [], 0, [], ""
    for i, (a, b) in enumerate(chunks(total)):
        t, v = result(n, "t", i), result(n, "v", i)
        tex = t["latex"]
        for ed in v["edits"]:
            if ed["old"] and tex.count(ed["old"]) == 1:
                tex, applied = tex.replace(ed["old"], ed["new"]), applied + 1
            else:
                problems.append(f"correction not applied (not found once): {ed['old'][:80]!r} -> {ed['new'][:80]!r}")
        skipped = {int(x) for x in re.findall(r"\d+", t["skipped"])}
        marked = [int(x) for x in re.findall(r"\\page\[(\d+)\]", tex)]
        missing = [p for p in range(a, b + 1) if p not in marked and p not in skipped]
        if missing:
            problems.append(f"scan pages neither transcribed nor said to be empty: {missing}")
        if marked != sorted(marked) or any(not a <= p <= b for p in marked):
            problems.append(f"page marks out of order in scan pages {a}-{b}: {marked}")
        parts.append(tex)
        langs.append(t["language"][:2].lower())
        source = source or t["source"]
        remarks += [x.strip("- ") for x in t["remarks"].splitlines() if x.strip()]
    body = join_pages("\n\n".join(parts))
    bad = FORBIDDEN.search(body)
    if bad:
        raise ValueError(f"command not allowed in a transcription: {bad.group(0)}")
    lang = LANG.get(langs[0])
    printed = re.findall(r"\\page\[\d+\]\{([^{}]*)\}", body) or ["?"]
    meta["first"], meta["last"] = printed[0], printed[-1]
    head = [f"Transcription — Leonhard Euler, E{n}. Catalogue entry: {entry(n)}",
            f"From the scan in the Euler Archive, "
            f"https://scholarlycommons.pacific.edu/euler-works/{n}/ (archives/E{n:03d}.pdf, {total} PDF pages).",
            f"Pass: Claude, {datetime.date.today()} — by scripts/transcribe_api.py: one reading and one second reading "
            f"against the scan ({applied} corrections), unchecked by a human.",
            "Normalised: long s, the printer's -+ as +; otherwise as printed.",
            "NOT checked: the mathematics (no computation was run), the figures, the Opera Omnia.",
            "Remarks of the first reading, themselves unchecked:", *("- " + r for r in remarks),
            *(["To settle by hand:"] + ["- " + p for p in problems] if problems else [])]
    pre = ["% " + re.sub(r"\s+", " ", h) for h in head]
    pre += [r"\documentclass[11pt,a4paper]{article}", r"\usepackage{../../preamble/euler}"]
    if lang and lang != "english":
        pre += [rf"\babelprovide[import]{{{lang}}}",
                r"\renewcommand{\note}[1]{\footnote{\foreignlanguage{english}{\textit{#1}}}}"]
    pre += [rf"\enestrom{{{n}}}", rf"\worktitle{{{tex_escape(meta['title'])}}}", rf"\source{{{tex_escape(source)}}}",
            rf"\pages{{{printed[0]}}}{{{printed[-1]}}}", r"\allowdisplaybreaks", r"\emergencystretch=3em",
            r"\begin{document}"] + ([rf"\selectlanguage{{{lang}}}"] if lang else [])
    return "\n".join(pre) + "\n\n" + body + "\n\n\\end{document}\n", source, problems


def add_to_index(n, meta, source, tex, problems):
    body = tex.split(r"\begin{document}")[1]
    row = (f"| [{n}](transcripts/E{n:03d}/E{n:03d}.tex) | {meta['title'].replace('|', '/')} | {source.replace('|', '/')} | "
           f"{meta['first']}–{meta['last']} | Claude (API), {datetime.date.today()} | "
           f"{body.count(chr(92) + 'sic{')} | {body.count(chr(92) + 'uncertain{') + body.count(chr(92) + 'ill')} |")
    f = ROOT / "INDEX.md"
    lines = f.read_text().splitlines()
    rows = [(k, int(m.group(1))) for k, l in enumerate(lines) if (m := re.match(r"\| \[(\d+)\]", l))]
    at = next((k for k, e in rows if e > n), rows[-1][0] + 1)
    lines.insert(at, row)
    f.write_text("\n".join(lines) + "\n")


def cmd_assemble(args, led):
    if not shutil.which(args.tectonic):
        die("tectonic not found (--tectonic PATH)")
    cat, done, jobs = catalogue(), 0, []
    for d in sorted(STATE.glob("E[0-9]*")):
        n = int(d.name[1:])
        target = ROOT / "transcripts" / d.name
        if target.exists() or not list(d.glob("v*.json")):
            continue
        _, total = scan(n)
        if next_stage(n, total)[0]:
            continue
        try:
            tex, source, problems = assemble(n, cat[n])
        except ValueError as e:
            print(f"{d.name}: {e}")
            continue
        jobs.append((n, d.name, target, tex, source, problems))

    def compile_one(job):
        # compiled beside the others, because of ../../preamble; removed again if it fails
        _, name, target, tex, _, _ = job
        target.mkdir()
        src = target / f"{name}.tex"
        src.write_text(tex)
        run = subprocess.run([args.tectonic, "--untrusted", src.name], cwd=target, capture_output=True, text=True)
        log = run.stdout + run.stderr
        if run.returncode:
            (WORK / name).mkdir(exist_ok=True)
            shutil.copy(src, WORK / name / "failed.tex")
            (WORK / name / "failed.log").write_text(log)
            shutil.rmtree(target)
        return run.returncode, log

    with ThreadPoolExecutor(os.cpu_count()) as pool:
        for (n, name, _, tex, source, problems), (code, log) in zip(jobs, pool.map(compile_one, jobs)):
            if code:
                print(f"{name}: does not compile, kept in archives/api/{name}/failed.tex")
                continue
            add_to_index(n, cat[n], source, tex, problems)
            done += 1
            wide = len(set(re.findall(r":(\d+): Overfull .hbox", log)))
            lost = len(set(re.findall(r":(\d+): Missing character", log)))
            print(f"{name}: done" + (f", {wide} overfull lines" if wide else "") +
                  (f", characters missing from the font in {lost} lines" if lost else "") +
                  (f", {len(problems)} points to settle (see its header)" if problems else ""))
    print(f"{done} works added to transcripts/ and INDEX.md. Read them before committing.")


def cmd_status(args, led):
    spent, reserved = committed(led)
    print(f"Since {led['period']}: spent ${spent:.2f}, reserved ${reserved:.2f}.")
    for b in led["batches"]:
        if b["cost"] is None:
            print(f"  open: {b['id'] or 'outcome unknown'} of {b['created']}, {len(b['requests'])} requests")


def cmd_new_period(args, led):
    led["period"] = datetime.datetime.now().isoformat(timespec="seconds")
    save(led)
    cmd_status(args, led)


def main():
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    sub = ap.add_subparsers(dest="cmd", required=True)
    for name in ("plan", "submit"):
        p = sub.add_parser(name)
        p.add_argument("--model", required=True)
        p.add_argument("--price", required=True, nargs=2, type=float, metavar=("IN", "OUT"))
        p.add_argument("--cap", type=float, default=DEFAULT_CAP, help=f"USD, at most {HARD_MAX:.0f}")
        p.add_argument("--limit", type=int, default=3, help="number of works (default 3)")
        p.add_argument("--works", help="E-numbers, comma-separated; default: the shortest not yet done whose scan looks complete")
        p.add_argument("--max-pages", type=int, default=30, help="longest scan taken by default")
        p.add_argument("--effort", default="medium", choices=["low", "medium", "high"])
        p.add_argument("--tries", type=int, default=2, help="attempts allowed per request")
        p.add_argument("--yes", action="store_true", help="do not ask before sending")
    sub.add_parser("collect")
    sub.add_parser("status")
    sub.add_parser("new-period")
    sub.add_parser("assemble").add_argument("--tectonic", default="tectonic")
    args = ap.parse_args()
    if args.cmd in ("plan", "submit"):
        if not 0 < args.cap <= HARD_MAX:
            die(f"--cap must be between 0 and {HARD_MAX:.0f}")
        if min(args.price) <= 0:
            die("--price must be positive")
    WORK.mkdir(parents=True, exist_ok=True)
    with open(WORK / "lock", "w") as lock:
        try:
            fcntl.flock(lock, fcntl.LOCK_EX | fcntl.LOCK_NB)
        except BlockingIOError:
            die("another run is active")
        globals()["cmd_" + args.cmd.replace("-", "_")](args, load())


if __name__ == "__main__":
    main()
