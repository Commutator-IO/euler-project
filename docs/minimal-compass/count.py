"""The counts of Section 8 of article.tex, in floating-point arithmetic: a check, not a proof.
Run one part at a time: python3 count.py midpoint|square|hudson [closing|keeping]
The square with the compass that keeps its opening takes about a minute, the rest a few seconds."""
import itertools, math, sys

def key(x):
    x = round(x, 7); return 0.0 if x == 0 else x
def pkey(p): return key(p[0]), key(p[1])
def start(ps): return {pkey(p): p for p in ps}

def meet(c, d):
    (x, y, r), (u, v, s) = c, d
    dx, dy = u - x, v - y; D = dx * dx + dy * dy
    if D < 1e-12: return []
    a = (D + r * r - s * s) / (2 * D); h = r * r / D - a * a
    if h < -1e-10: return []
    h = math.sqrt(max(h, 0)); x, y = x + a * dx, y + a * dy
    return [(x, y)] if h < 1e-6 else [(x - h * dy, y + h * dx), (x + h * dy, y - h * dx)]

def circles(P, keeps):
    """The circles that can be drawn from the points P."""
    P = list(P.values())
    if keeps:
        rs = {key(math.dist(p, q)): math.dist(p, q) for p, q in itertools.combinations(P, 2)}
        return {(*pkey(p), k): (*p, r) for p in P for k, r in rs.items() if k > 0}
    return {(*pkey(p), key(math.dist(p, q))): (*p, math.dist(p, q)) for p in P for q in P if math.dist(p, q) > 1e-6}

def add(P, C, c):
    Q = dict(P)
    for d in C.values():
        for z in meet(c, d): Q.setdefault(pkey(z), z)
    return Q

def levels(P, given, n, keeps):
    """All the sets of circles, by number of circles drawn, with their points."""
    out, seen = [{frozenset(given): (P, given)}], set(P)
    for i in range(1, n + 1):
        new = {}
        for s, (P, C) in out[-1].items():
            for k, c in circles(P, keeps).items():
                if k in C or s | {k} in new: continue
                Q = add(P, C, c); new[s | {k}] = Q, {**C, k: c}; seen |= set(Q)
        out.append(new); print(f'{i} more circles: {len(new)} sets, {len(seen)} points in all', flush=True)
    return out

def through(c, z): return abs(math.dist(c[:2], z) - c[2]) < 1e-7
def ending_at(level, M, keeps):
    """The sets with two more circles, both through M."""
    out = set()
    for s, (P, C) in level.items():
        for a, c in circles(P, keeps).items():
            if a in C or not through(c, M): continue
            for b, d in circles(add(P, C, c), keeps).items():
                if b not in C and b[:2] != a[:2] and through(d, M): out.add(s | {a, b})
    return out

def square(P):
    return any(all(pkey(w) in P for w in ((-y, x), (-x, -y), (y, -x)))
               for x, y in P.values() if abs(math.hypot(x, y) - 1) < 1e-7)

if __name__ == '__main__':
    part, keeps = sys.argv[1], sys.argv[2:] == ['keeping']
    if part == 'midpoint':
        l = levels(start([(0, 0), (1, 0)]), {}, 4, keeps)
        print('circles through the midpoint among the first four:', sum(through(c, (.5, 0)) for _, C in l[4].values() for c in C.values()))
        for n in range(2, 7): print(f'1/{n} of the segment: {len(ending_at(l[4], (1 / n, 0), keeps))} sets of six circles')
    if part == 'square':
        given = {(0.0, 0.0, 1.0): (0., 0., 1.)}
        l = levels(start([(0, 0), (1, 0)]), given, 4, keeps)
        print('squares with four circles:', sum(square(P) for P, _ in l[4].values()))
        print('sets of five circles:', len({s | {k} for s, (P, C) in l[4].items() for k, c in circles(P, keeps).items()
                                            if k not in C and square(add(P, C, c))}))
    if part == 'hudson':
        for C in (.37, 1.83), (2.71, .44):
            l = levels(start([(0, 0), (1, 0), C]), {}, 3, False)
            print('C =', C, 'circle about C with radius AB among the first four:', sum((*pkey(C), 1.0) in circles(P, False) for P, _ in l[3].values()))
