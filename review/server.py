#!/usr/bin/env python3
"""Local review of a transcription against the scan: python3 review/server.py [port]

Serves review/index.html on 127.0.0.1 only, and the local scan archives/<work>.pdf to this
machine alone (the Euler Archive's http link is upgraded to https by browsers and fails there).
Answers are written to review/answers/<work>.json.
"""
import json, re, sys
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path

HERE = Path(__file__).resolve().parent
ROOT = HERE.parent
WORK = re.compile(r"^E\d+$")


def load(work):
    spec = json.loads((HERE / f"{work}.json").read_text())
    lines = (ROOT / spec["tex"]).read_text().splitlines()
    marks, page = [], spec["firstPrintedPage"]
    for l in lines:
        m = re.search(r"\\page(?:\[\d+\])?\{(\d+)\}", l)
        page = int(m[1]) if m else page
        marks.append(page)
    for item in spec["items"]:
        hit = next((i for i, l in enumerate(lines) if item["anchor"] in l), None)
        if hit is None:
            item["excerpt"], item["line"] = [], None
            continue
        a, b = item.get("context", [-3, 3])
        lo, hi = max(0, hit + a), min(len(lines), hit + b + 1)
        item["line"] = hit + 1
        item["excerpt"] = [[n + 1, lines[n]] for n in range(lo, hi)]
        # pages from the transcription's \page marks, not from the question file
        item["pages"] = sorted({marks[n] for n in range(lo, hi)})
        item["page"] = marks[hit]
    ans = HERE / "answers" / f"{work}.json"
    spec["answers"] = json.loads(ans.read_text()) if ans.exists() else {}
    return spec


class H(BaseHTTPRequestHandler):
    def send(self, code, body, ctype="application/json"):
        data = body if isinstance(body, bytes) else json.dumps(body, ensure_ascii=False).encode()
        self.send_response(code)
        self.send_header("Content-Type", ctype + "; charset=utf-8")
        self.send_header("Content-Length", str(len(data)))
        self.end_headers()
        self.wfile.write(data)

    def do_GET(self):
        p = self.path.split("?")[0]
        if p in ("/", "/index.html"):
            return self.send(200, (HERE / "index.html").read_bytes(), "text/html")
        if p == "/api/works":
            return self.send(200, sorted(f.stem for f in HERE.glob("E*.json")))
        m = re.match(r"^/scan/(E\d+)\.pdf$", p)
        if m and (ROOT / "archives" / f"{m[1]}.pdf").exists():
            return self.send(200, (ROOT / "archives" / f"{m[1]}.pdf").read_bytes(), "application/pdf")
        m = re.match(r"^/api/(E\d+)$", p)
        if m and (HERE / f"{m[1]}.json").exists():
            return self.send(200, load(m[1]))
        self.send(404, {"error": "not found"})

    def do_POST(self):
        m = re.match(r"^/api/(E\d+)/answers$", self.path)
        if not m or not (HERE / f"{m[1]}.json").exists():
            return self.send(404, {"error": "not found"})
        body = json.loads(self.rfile.read(int(self.headers["Content-Length"])))
        out = HERE / "answers" / f"{m[1]}.json"
        out.parent.mkdir(exist_ok=True)
        out.write_text(json.dumps(body, ensure_ascii=False, indent=2) + "\n")
        self.send(200, {"ok": True})

    def log_message(self, *a):
        pass


if __name__ == "__main__":
    port = int(sys.argv[1]) if len(sys.argv) > 1 else 5190
    print(f"http://127.0.0.1:{port}/")
    ThreadingHTTPServer(("127.0.0.1", port), H).serve_forever()
