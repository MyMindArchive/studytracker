"""What the embroidered scenes are drawn with, before they are laid in thread: trees, houses, lanterns, boats, people,
lotus, the pagoda, a carp and a dragon. The brush, the noise and the shapes are those of the lacquer workshop next door."""

import math
import os
import sys

import numpy as np

sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'halong'))
from kit import GOLD, Print, chips, cloud, fb, rgb, rubbed, sea, st, sun, tower, vn  # noqa: E402,F401

DARK = '#3a2230'  # the darkest thread, a plum and not a black


def spline(P, n=60):
    """Catmull-Rom through the points"""
    P = np.array(P, float)
    P = np.vstack([2 * P[0] - P[1], P, 2 * P[-1] - P[-2]])
    out = []
    for i in range(1, len(P) - 2):
        t = np.linspace(0, 1, n, endpoint=False)[:, None]
        a, b, c, d = P[i - 1 : i + 3]
        out.append(0.5 * ((2 * b) + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t**2 + (3 * b - a - 3 * c + d) * t**3))
    q = np.vstack(out + [P[-2:-1]])
    s = np.r_[0, np.cumsum(np.hypot(*np.diff(q, axis=0).T))]
    m = int(s[-1] / 0.6)
    u = np.linspace(0, s[-1], m)
    return np.stack([np.interp(u, s, q[:, 0]), np.interp(u, s, q[:, 1])], 1), u


def ribbon(s, q, u, half, b):
    """for every pixel: how far along, how far aside (-1..1)"""
    X, Y = s.at(b)
    D = np.full(X.shape, 9.0, np.float32)
    T = np.zeros_like(D)
    V = np.zeros_like(D)
    d = np.gradient(q, axis=0)
    d /= np.hypot(*d.T)[:, None]
    x0, y0 = X[0, 0], Y[0, 0]
    for (x, y), (dx, dy), t, h in zip(q, d, u, half):
        r = h * 1.35 + 2
        i0, i1 = max(0, int((y - r - y0) * s.z)), int((y + r - y0) * s.z) + 1
        j0, j1 = max(0, int((x - r - x0) * s.z)), int((x + r - x0) * s.z) + 1
        w = (slice(i0, i1), slice(j0, j1))
        px, py = X[w] - x, Y[w] - y
        dist = np.hypot(px, py) / h
        near = dist < D[w]
        D[w] = np.where(near, dist, D[w])
        T[w] = np.where(near, t + px * dx + py * dy, T[w])
        V[w] = np.where(near, (px * -dy + py * dx) / h, V[w])
    return D, T, V


def dragon(s, path, done, w=17, head=1.0, flip=1, seed=5):
    """in the manner of the Ly dynasty: long, smooth, narrow to the tail. Gilded from the tail up to `done`."""
    q, u = spline(path)
    n = u[-1]
    f = u / n
    half = w * np.clip(0.10 + 1.25 * f**0.62, 0, 1) * (1 - 0.22 * np.clip((f - 0.86) / 0.14, 0, 1))
    b = s.box(q[:, 0].min() - 60, q[:, 1].min() - 60, q[:, 0].max() + 60, q[:, 1].max() + 60)
    X, Y = s.at(b)
    D, T, V = ribbon(s, q, u, half, b)
    gold = T < done * n
    d = np.gradient(q, axis=0)
    d /= np.hypot(*d.T)[:, None]
    nor = np.stack([-d[:, 1], d[:, 0]], 1) * flip
    # flames of the back: they lean to the tail
    dark, deep = (GOLD, '#8a2a18') if s.night else (DARK, '#8f2413')
    step, i, k = 15, 30, 0
    while u[i] < n * 0.955:
        h = half[i]
        p = q[i] + nor[i] * h * 0.86
        g = f[i] < done
        tip = p + nor[i] * h * (0.95 if k % 2 else 0.7) - d[i] * h * 0.95
        a, c = p - d[i] * h * 0.45, p + d[i] * h * 0.42
        mid = p + nor[i] * h * 0.5 - d[i] * h * 0.02
        poly = [tuple(a), tuple((a + tip) / 2 - nor[i] * h * 0.1), tuple(tip), tuple(mid), tuple(c)]
        bb = s.around(poly, 4, 4, 4, 4)
        m = s.poly(poly, bb, 0.5, 5, seed + k, 0.5)
        if g:
            s.put(m, '#2f6b5c' if not s.night else '#2f8a72', bb)
            s.line(poly[:3], 1.1, dark, k + 3)
            s.line(poly[2:], 1.1, dark, k + 4)
        else:
            s.line(poly[:3], 0.8, '#a9793c', k + 3, 0.8)
            s.line(poly[2:], 0.8, '#a9793c', k + 4, 0.8)
        i += max(8, int(h * 0.92 / 0.6))
        k += 1
    m = st((1 - D) * w * 0.5, 2)
    s.put(m * gold, '#c23a1c' if not s.night else '#9a2c17', b)
    s.put(m * ~gold, '#f6ebcb' if not s.night else '#2a1712', b, 0.85)
    # scales, laid like tiles; their size follows the body
    hh = np.interp(T, u, half)
    sz = 7.4 * np.clip(hh / w, 0.45, 1)
    a = V * hh / (sz * 0.62)
    row = np.floor(a)
    fx = (T / sz + 0.5 * (row % 2)) % 1 - 0.5
    fy = a - row - 0.5
    arc = np.hypot(fx * 1.05 + 0.32, fy * 0.98)
    back = V * flip > -0.38
    ink = st(0.085 - np.abs(arc - 0.52), 16)
    sheen = st(0.44 - arc, 6) * (vn(T / 23, V * 2, seed + 2) > -0.72)
    s.put(m * gold * back * sheen, '#e9bd5c' if not s.night else '#f0c766', b)
    s.put(m * gold * back * ink, '#5c160c' if not s.night else '#3a1009', b, 0.9)
    s.put(m * ~gold * back * ink, '#b98a4b' if not s.night else '#8a5c30', b, 0.55)
    # the belly, in plates
    plate = st(0.11 - np.abs((T / (sz * 1.1)) % 1 - 0.5), 14)
    s.put(m * gold * ~back, '#f7e3ae' if not s.night else '#f3d58c', b)
    s.put(m * gold * ~back * plate, '#8f3a1c', b)
    s.put(m * ~gold * ~back * plate, '#b98a4b' if not s.night else '#8a5c30', b, 0.55)
    s.put(m * gold * st(0.06 - np.abs(V * flip + 0.38), 26), deep, b)
    rim = st(0.10 - np.abs(D - 0.97), 14) * (T > 4)
    s.put(rim * gold, dark if not s.night else '#f3d58c', b)
    s.put(rim * ~gold * st(vn(T / 9, V, 5) + 0.75, 5), '#a9793c', b, 0.85)

    # legs
    def leg(at, side, reach, kk):
        i = int(at * len(q))
        p = q[i]
        g = f[i] < done
        t, nn = d[i], nor[i] * side
        h = half[i]
        K = lambda a, b_: tuple(p + t * a * h + nn * b_ * h)
        body = [K(-0.6, 0.5), K(-0.75, 1.15), K(-0.2, 1.7), K(0.45, 1.95), K(0.6, 1.6), K(0.2, 1.3), K(0.45, 0.6)]
        bb = s.around(body, 5, 5, 5, 5)
        m = s.poly(body, bb, 0.7, 5, kk, 0.7)
        s.put(m, ('#c23a1c' if g else '#f6ebcb') if not s.night else ('#9a2c17' if g else '#2a1712'), bb)
        x, y = s.at(bb)
        if g:
            s.put(m * (chips(x, y, 4, kk)[0] > 1), '#e9bd5c', bb)
        c = dark if g else '#a9793c'
        s.line(body + [body[0]], 1.3, c, kk + 1, ends=0.8)
        for q_, (aa, bb_) in enumerate(((1.35, 1.75), (1.2, 2.3), (0.65, 2.65), (-0.1, 2.3))):
            s.line([K(0.45, 1.8), K((aa + 0.5) / 2 + 0.1, (bb_ + 1.9) / 2 + 0.12), K(aa, bb_)], 2.6 * h / w + 0.4, c, kk + q_ + 3, ends=0.15)

    for a, sd, k_ in ((0.33, -1, 71), (0.40, -1, 82), (0.70, -1, 93), (0.76, -1, 104)):
        leg(a, sd, 1, k_)
    # the head: x forward, y down, in half-widths
    e, dirn = q[-1], d[-30:].mean(0)
    dirn /= np.hypot(*dirn)
    up = np.array([dirn[1], -dirn[0]])
    if up[1] > 0:
        up = -up
    z = w * head
    K = lambda a, c: tuple(e + dirn * a * z - up * c * z)
    c = dark if done > 0.97 else '#8a5a2c'
    g = done > 0.97
    fill, pale, red = ('#c23a1c', '#f7e3ae', '#c23a1c') if g else ('#f0dba6', '#fbf2d6', '#c23a1c')
    if s.night:
        fill, pale, c = ('#9a2c17', '#f3d58c', '#f3d58c') if g else ('#33201a', '#5a3a26', '#b98a4b')

    def shape(P, col, sd, lw=1.5, line=None):
        P = [K(*p) for p in P]
        P = [tuple(v) for v in spline(P + [P[0]], 8)[0][::4]]
        bb = s.around(P, 5, 5, 5, 5)
        s.put(s.poly(P, bb, 0.4, 5, sd, 0.5), col, bb)
        s.line(P, lw, line or c, sd, ends=0.8)

    # mane, streaming back
    for j, (y0, x1, y1, wd) in enumerate(((-0.7, -2.7, -2.1, 3.4), (-0.45, -3.2, -1.35, 3.6), (-0.1, -3.0, -0.55, 3.2), (0.35, -2.9, 0.55, 3.2), (0.75, -2.3, 1.55, 3))):
        P = [K(0.2, y0), K(-0.9, y0 * 1.35 - 0.15), K(-1.8, (y0 + y1) / 2 + 0.35 * (-1) ** j), K(x1, y1)]
        P = [tuple(v) for v in spline(P, 12)[0][::6]]
        s.line(P, wd * z / 17 + 1.6, c, 40 + j, ends=0.1)
        s.line(P, wd * z / 17, '#2f6b5c' if not s.night else '#2f8a72', 40 + j, ends=0.1)
    shape([(-0.4, 1.0), (0.6, 1.25), (1.5, 1.55), (2.35, 1.5), (2.5, 1.28), (1.6, 1.05), (0.8, 0.55), (-0.2, 0.3)], fill, 21)  # the lower jaw
    shape([(0.75, 0.5), (1.6, 0.98), (2.2, 1.2), (2.75, 0.95), (2.2, 0.82), (1.5, 0.45)], red, 22, 1.0)  # the tongue
    shape(
        [
            (-0.7, -0.5),
            (-0.1, -1.05),
            (0.6, -1.1),
            (1.1, -0.72),
            (1.9, -0.62),
            (2.45, -0.98),
            (2.9, -0.72),
            (2.95, -0.2),
            (2.5, 0.15),
            (1.7, 0.2),
            (1.0, 0.42),
            (0.3, 0.75),
            (-0.5, 0.75),
        ],
        fill,
        23,
        1.7,
    )
    for x in (1.35, 1.75, 2.2):
        s.line([K(x, 0.2), K(x + 0.06, 0.52)], 2.6, '#fff8e4', 60, ends=0.4)
    s.line([K(0.9, 0.45), K(1.7, 0.17), K(2.5, 0.12), K(2.95, -0.2)], 1.5, c, 24)
    # the crest that rises from the snout like a flame, the mark of a Ly dragon
    shape([(2.35, -0.9), (2.5, -1.5), (2.2, -2.0), (2.55, -2.5), (3.2, -2.75), (2.95, -2.2), (3.2, -1.7), (2.95, -1.05)], pale if g else pale, 25, 1.3)
    s.line([K(2.62, -1.05), K(2.75, -1.6), K(2.6, -2.05), K(2.9, -2.5)], 1.1, red, 26)
    for y1 in (-0.05, 0.3):
        s.line([tuple(v) for v in spline([K(2.7, -0.2), K(3.4, 0.2 + y1), K(3.6, 0.95 + y1), K(4.2, 1.1 + y1)], 8)[0][::5]], 1.7, c, 27, ends=0.1)
    shape([(0.55, -0.62), (0.95, -0.72), (1.2, -0.5), (0.95, -0.28), (0.6, -0.32)], '#fff8e4', 28, 1.4)
    bb = s.around([K(0.95, -0.5)], 3, 3, 3, 3)
    x, y = s.at(bb)
    ex, ey = K(0.95, -0.5)
    s.put(st(1.9 - np.hypot(x - ex, y - ey), 3), DARK, bb)
    s.line([K(0.3, -0.85), K(0.8, -1.0), K(1.3, -0.75)], 2.6, c, 29)
    for y1, x1 in ((-1.7, -0.9), (-2.0, -0.1)):
        s.line([tuple(v) for v in spline([K(0.1 + x1 * 0.2, -0.95), K(-0.2 + x1 * 0.6, -1.4), K(-0.9 + x1 * 0.5, y1)], 8)[0][::4]], 3.2, c, 30, ends=0.2)
    s.line([K(1.95, -0.35), K(2.2, -0.5), K(2.4, -0.3)], 1.4, c, 31)


def curve(P, n=10):
    return [tuple(v) for v in spline(P, n)[0][::4]]


def fill(s, P, c, sd=1, rough=0.6, soft=0.6, o=1, lw=0, line=None, smooth=False):
    if smooth:
        P = curve(P + [P[0]])
    b = s.around(P, 5, 5, 5, 5)
    m = s.poly(P, b, rough, 6, sd, soft)
    if m.size == 0:
        return b, m
    s.put(m, c, b, o)
    if lw:
        s.line(P + [P[0]], lw, line or DARK, sd + 9, ends=0.8)
    return b, m


def palm(s, x, y, h, lean=0.0, sd=1, dark='#1d4d40', light='#2f7552'):
    r = np.random.default_rng(sd)
    top = (x + lean * h, y - h)
    P = curve([(x, y), (x + lean * h * 0.15, y - h * 0.4), (x + lean * h * 0.55, y - h * 0.78), top])
    s.line(P, h * 0.045 + 1, '#5a2718' if not s.night else '#8c5023', sd, ends=0.7)
    s.line([(a - h * 0.008, c) for a, c in P], h * 0.012 + 0.4, GOLD, sd + 1, 0.8)
    n = 11
    for i in range(n):
        a = math.pi * (1.12 - 1.24 * i / (n - 1)) + r.uniform(-0.1, 0.1)
        L_ = h * r.uniform(0.36, 0.5)
        ex, ey = math.cos(a) * L_, -math.sin(a) * L_ * 0.62
        mid = (top[0] + ex * 0.55, top[1] + ey * 0.9 - h * 0.07)
        end = (top[0] + ex * 1.05, top[1] + ey * 0.35 + h * 0.15 * abs(math.cos(a)) + h * 0.05)
        q, _ = spline([top, mid, end])
        k = max(7, int(L_ / 3.2))
        c = dark if i % 2 else light
        for j in range(1, k):
            p = q[int(j / k * (len(q) - 1))]
            d = q[min(len(q) - 1, int(j / k * (len(q) - 1)) + 3)] - p
            d /= max(1e-3, np.hypot(*d))
            w = L_ * 0.30 * math.sin(math.pi * min(1, 0.16 + j / k * 0.86))
            for sg in (-1, 1):
                s.line([tuple(p), tuple(p + d * w * 0.75 + np.array([-d[1], d[0]]) * sg * w * 0.55 + np.array([0, w * 0.38]))], h * 0.016 + 0.5, c, sd + i * 31 + j, ends=0.1)
        s.line([tuple(v) for v in q[::8]], h * 0.012 + 0.5, '#c9a254' if i % 3 == 0 else dark, sd + i, ends=0.4)
    for i in range(4):
        fill(
            s, [(top[0] + h * 0.03 * math.cos(t) + (i - 1.5) * h * 0.035, top[1] + h * 0.045 + h * 0.035 * math.sin(t)) for t in np.linspace(0, 6, 9)], '#a4660e', sd + i, 0.3, 0.4
        )


def roof(s, x0, x1, y, h, over=8, c='#7a3a24', sd=1, up=0.22, line=GOLD, ridge=True):
    """a tiled roof whose corners lift"""
    w = x1 - x0
    a, b_ = x0 - over, x1 + over
    P = (
        curve([(a - over * 0.4, y - h * up), (a + over * 0.7, y - 1), ((a + b_) / 2, y + h * 0.05), (b_ - over * 0.7, y - 1), (b_ + over * 0.4, y - h * up)])
        + curve([(b_ - over * 0.6, y - h * 0.42), (x1 - w * 0.07, y - h * 0.8), (x1 - w * 0.10, y - h)])
        + curve([(x0 + w * 0.10, y - h), (x0 + w * 0.07, y - h * 0.8), (a + over * 0.6, y - h * 0.42)])
    )
    b, m = fill(s, P, c, sd, 0.5, 0.5)
    X, Y = s.at(b)
    v = (Y - (y - h)) / h
    u = (X - (x0 + x1) / 2) / (1 + 0.22 * v)
    p = 4.6 * max(0.6, min(1.5, h / 26))
    s.put(m * st(0.17 - np.abs(((u / p) % 1) - 0.5), 8), '#3c1a12', b, 0.75)
    s.put(m * st(0.10 - np.abs(((v * h / (p * 1.25) + 0.5 * (np.floor(u / p) % 2)) % 1) - 0.5), 8), '#dba75c', b, 0.5)
    s.line(
        [P[i] for i in range(0, 8)]
        and curve([(a - over * 0.4, y - h * up), (a + over * 0.7, y - 1), ((a + b_) / 2, y + h * 0.05), (b_ - over * 0.7, y - 1), (b_ + over * 0.4, y - h * up)]),
        max(1.6, h * 0.07),
        DARK,
        sd + 3,
        ends=0.5,
    )
    if ridge:
        s.line([(x0 + w * 0.07, y - h - h * 0.09), (x0 + w * 0.13, y - h), (x1 - w * 0.13, y - h), (x1 - w * 0.07, y - h - h * 0.09)], max(2.0, h * 0.10), DARK, sd + 4, ends=0.6)
        s.line([(x0 + w * 0.12, y - h - 1), (x1 - w * 0.12, y - h - 1)], 1.1, line, sd + 5)


def wall(s, x0, x1, y0, y1, c, sd, worn='#dcb468'):
    b, m = fill(s, [(x0, y0), (x1, y0 + 0.6), (x1 + 0.6, y1), (x0 - 0.4, y1)], c, sd, 0.7, 0.5)
    X, Y = s.at(b)
    s.put(m * st(0.13 - rubbed(X, Y, 34, 24, sd + 3, 3), 6), worn, b, 0.32 if s.night else 0.7)
    s.put(m * st(fb(X / 9, Y / 16, sd + 4, 3) + (Y - y1 + 5) / 18 - 0.12, 7), '#8c5023' if not s.night else '#5c3216', b, 0.8)
    s.line([(x0, y0), (x0, y1)], 1.3, DARK, sd + 5, ends=0.8)
    s.line([(x1, y0), (x1, y1)], 1.3, DARK, sd + 6, ends=0.8)


def door(s, x, y, w, h, sd, shutter='#2f6b5c', lit=True, arch=False):
    P = (
        [(x - w / 2, y), (x - w / 2, y - h * 0.8), (x - w * 0.3, y - h), (x + w * 0.3, y - h), (x + w / 2, y - h * 0.8), (x + w / 2, y)]
        if arch
        else [(x - w / 2, y), (x - w / 2, y - h), (x + w / 2, y - h), (x + w / 2, y)]
    )
    b, m = fill(s, P, DARK, sd, 0.3, 0.4)
    if s.night and lit:
        X, Y = s.at(b)
        s.put(m, '#e9a93a', b)
        s.put(m * (chips(X, Y, 4.5, sd)[0] < 0.8), '#9a4a18', b)
        s.line([(x, y), (x, y - h)], 1.4, DARK, sd)
    if shutter:
        for g in (-1, 1):
            fill(s, [(x + g * w * 0.5, y - h * 0.02), (x + g * w * 0.5, y - h), (x + g * w * 0.86, y - h * 1.02), (x + g * w * 0.86, y)], shutter, sd + g + 3, 0.3, 0.4, lw=0.9)


def shop(s, x, y, w, h, c, sd, floors=2, r=0.42, lit=True):
    """one of the narrow old houses of Hoi An"""
    top = y - h
    wall(s, x, x + w, top, y, c, sd)
    if floors == 2:
        n = max(2, int(w / 26))
        for i in range(n):
            door(s, x + w * (i + 0.5) / n, top + h * 0.40, w / n * 0.36, h * 0.24, sd + 20 + i, lit=lit and (sd + i) % 3 > 0)
        roof(s, x - 1, x + w + 1, top + h * 0.60, h * 0.13, 4, sd=sd + 40, ridge=False)
        n = max(1, int(w / 34))
        for i in range(n):
            door(s, x + w * (i + 0.5) / n, y, w / n * 0.40, h * 0.31, sd + 30 + i, '#8f5729', lit)
    else:
        n = max(1, int(w / 30))
        for i in range(n):
            door(s, x + w * (i + 0.5) / n, y, w / n * 0.42, h * 0.60, sd + 30 + i, '#2f6b5c', lit)
    roof(s, x, x + w, top + 2, w * r * 0.5 + 6, 6, sd=sd + 50)


def lantern(s, x, y, r, c, lit=1.0, kind=0, sd=1, tassel=True, hang=None):
    """silk on bamboo ribs: round, long or like a bell. `lit` from the foot up"""
    prof = [
        lambda v: math.sin(math.pi * (0.13 + 0.74 * v)) ** 0.75,
        lambda v: 0.30 + 0.44 * math.sin(math.pi * v) ** 0.6,
        lambda v: (0.38 + 0.66 * math.sin(math.pi * min(1, v * 0.78 + 0.02)) ** 1.2),
        lambda v: 0.34 + 0.66 * math.sin(math.pi * v**0.7) ** 1.4,
    ][kind]
    H = r * [1.7, 2.6, 2.0, 2.2][kind]
    vs = np.linspace(0, 1, 15)
    P = [(x + prof(v) * r, y - H / 2 + v * H) for v in vs] + [(x - prof(v) * r, y - H / 2 + v * H) for v in vs[::-1]]
    if hang is not None:
        s.line([(x, hang), (x, y - H / 2)], max(1, r * 0.035), GOLD, sd, ends=0.8)
    b = s.around(P, 6, 6, 6, 6)
    m = s.poly(P, b, 0.3, 6, sd, 0.5)
    X, Y = s.at(b)
    v = np.clip((Y - (y - H / 2)) / H, 0, 1)
    pv = np.interp(v, vs, [prof(q) for q in vs]) * r
    U = (X - x) / pv
    bare = '#3a1f17' if s.night else '#f3dfae'
    s.put(m, bare, b)
    s.put(m * st(0.2 - rubbed(X, Y, r * 1.1, r * 0.7, sd + 2, 3), 6), '#573020' if s.night else '#ddbd7c', b, 0.8)
    on = m * st((lit - (1 - v)) * H / 3 + 0.0 * X, 3) if 0 < lit < 1 else m * (lit >= 1)
    s.put(on, c, b)
    e, k = chips(X + 2 * fb(X / 9, Y / 9, sd), Y, max(3.4, r * 0.13), sd + 7)
    core = np.hypot(U * 1.05, (v - 0.52) * 2.1) + 0.16 * fb(X / (r * 0.3), Y / (r * 0.3), sd + 9, 3)
    s.put(on * st(0.74 - core, 9) * st(e - 0.5, 3), '#f3b63f', b)
    s.put(on * st(0.46 - core, 9) * st(e - 0.4, 3) * (k > 0.12), '#fbe6a6', b)
    for i in range(-3, 4):
        a = math.sin(i / 3.5 * 1.45)
        s.line([(x + a * prof(q) * r, y - H / 2 + q * H) for q in vs[::2]], max(0.9, r * 0.03), GOLD if lit > 0 else '#9c6b34', sd + 30 + i, 0.9, ends=0.8)
    if 0 < lit < 1:
        yy = y + H / 2 - lit * H
        ww = float(np.interp(1 - lit, vs, [prof(q) for q in vs])) * r
        s.line([(x - ww, yy), (x, yy + r * 0.04), (x + ww, yy)], max(1.4, r * 0.05), '#fbe6a6', sd + 44, ends=0.7)
    s.line(P + [P[0]], max(1.1, r * 0.04), DARK, sd + 50, ends=0.9)
    for q, g in ((0, -1), (1, 1)):
        ww = prof(q) * r * 1.08
        yy = y + g * H / 2
        fill(
            s,
            [(x - ww, yy - r * 0.05), (x + ww, yy - r * 0.05), (x + ww * 0.86, yy + g * r * 0.10 + r * 0.02), (x - ww * 0.86, yy + g * r * 0.10 + r * 0.02)],
            DARK,
            sd + 60,
            0.3,
            0.4,
        )
        s.line([(x - ww, yy), (x + ww, yy)], max(1, r * 0.045), GOLD, sd + 61, ends=0.8)
    if tassel:
        for i in range(-2, 3):
            s.line(
                [(x + i * r * 0.045, y + H / 2 + r * 0.1), (x + i * r * 0.075, y + H / 2 + r * (0.62 + 0.06 * (i % 2)))],
                max(0.9, r * 0.035),
                c if lit > 0 else '#7a4a2a',
                sd + 70 + i,
                ends=0.4,
            )
        s.line([(x - r * 0.13, y + H / 2 + r * 0.16), (x + r * 0.13, y + H / 2 + r * 0.16)], max(1, r * 0.05), GOLD, sd + 78)


def hat(s, x, y, w, sd=1):
    P = [(x - w / 2, y), (x - w * 0.02, y - w * 0.42), (x + w * 0.03, y - w * 0.42), (x + w / 2, y), (x, y + w * 0.09)]
    b, m = fill(s, P, '#f3dfae', sd, 0.2, 0.4)
    X, Y = s.at(b)
    s.put(m * st(X - x - w * 0.05, 1), '#ddbd7c', b)
    s.line(P + [P[0]], max(0.8, w * 0.045), DARK, sd, ends=0.8)
    for a in (-0.28, 0, 0.28):
        s.line([(x, y - w * 0.40), (x + a * w, y + w * 0.04)], max(0.5, w * 0.02), '#9c6b34', sd + 3)


def person(s, x, y, h, c='#7a3a24', bent=0.0, sd=1, arm=None, legs=True):
    """a conical hat, a tunic, two strokes for the legs"""
    hip = (x, y - h * 0.42)
    neck = (x + bent * h * 0.36, y - h * (0.80 - 0.24 * abs(bent)))
    if legs:
        for g in (-1, 1):
            s.line([(hip[0] + g * h * 0.04, hip[1] - h * 0.04), (x + g * h * 0.08, y)], h * 0.085, DARK, sd + g + 2, ends=0.7)
    fill(
        s,
        [(hip[0] - h * 0.13, hip[1] + h * 0.05), (neck[0] - h * 0.10, neck[1] + h * 0.02), (neck[0] + h * 0.10, neck[1] + h * 0.02), (hip[0] + h * 0.13, hip[1] + h * 0.05)],
        c,
        sd,
        0.3,
        0.4,
        lw=max(0.7, h * 0.022),
        line=DARK,
        smooth=False,
    )
    a = arm or (neck[0] + (0.10 + 0.10 * bent) * h, neck[1] + h * (0.42 + 0.08 * bent))
    s.line([(neck[0] + h * 0.04, neck[1] + h * 0.08), ((neck[0] + a[0]) / 2 + h * 0.05, (neck[1] + a[1]) / 2 + h * 0.05), a], h * 0.07, '#c98f5a', sd + 7, ends=0.7)
    fill(s, [(neck[0] + h * 0.055 * math.cos(t) + bent * h * 0.05, neck[1] - h * 0.05 + h * 0.07 * math.sin(t)) for t in np.linspace(0, 6, 9)], '#c98f5a', sd + 8, 0.2, 0.4)
    hat(s, neck[0] + bent * h * 0.07, neck[1] - h * 0.07, h * 0.42, sd + 9)


def sampan(s, x, y, L_, sd=1, canopy=True, rower=True, cargo='', flip=1, c='#7a3a24', shirt='#7b3f78', pole=False):
    """a long low boat of the south; L_ is its length"""
    k = L_ / 200
    K = lambda a, b_: (x + flip * a * k, y + b_ * k)
    s.reflect(x - 92 * k, x + 92 * k, y + 4 * k, 40 * k, '#123f3f', sd + 1, 0.85)
    if rower:
        person(s, *K(70, -7), 58 * k, shirt, -0.12, sd + 2, arm=K(50, -34))
        s.line([K(82, -44), K(40, -30), K(8, 14)], 2.6 * k, '#5a2718' if not s.night else '#c08a45', sd + 4, ends=0.7)
    if pole:
        s.line([K(-62, -4), K(-60, -70), K(-55, -146)], 3.4 * k, '#5a2718' if not s.night else '#c08a45', sd + 5, ends=0.7)
        for i in range(4):
            a, b_ = K(-55 + (-1) ** i * 7, -134 + i * 21)
            s.line([K(-56, -139 + i * 21), (a, b_)], 1.0 * k, DARK, sd + i)
            fill(
                s,
                [(a + 6.5 * k * math.cos(t), b_ + 8.5 * k * math.sin(t)) for t in np.linspace(0, 6, 11)],
                '#e2a02f' if i % 2 else '#d98a2b',
                sd + i + 6,
                0.4,
                0.4,
                lw=0.9 * k + 0.3,
            )
            for g in (-1, 0, 1):
                s.line([(a, b_ - 7 * k), (a + g * 6 * k, b_ - 17 * k)], 2.8 * k, '#2f6b5c', sd + i + g + 9, ends=0.1)
                s.line([(a + g * 3 * k - 2.5 * k, b_ - 5 * k), (a + g * 3 * k + 2.5 * k, b_ + 6 * k)], 0.8 * k, '#8f3a1c', sd + i + g + 19)
                s.line([(a + g * 3 * k + 2.5 * k, b_ - 5 * k), (a + g * 3 * k - 2.5 * k, b_ + 6 * k)], 0.8 * k, '#8f3a1c', sd + i + g + 29)
    if canopy:
        P = curve([K(-34, -6), K(-32, -34), K(-6, -47), K(22, -34), K(25, -6)])
        b, m = fill(s, P, '#b9773a', sd + 11, 0.6, 0.5)
        X, Y = s.at(b)
        s.put(m * st(0.18 - np.abs(((X + Y * 0.5) / (6 * k) % 1) - 0.5), 6), '#8f5729', b, 0.8)
        s.put(m * st(0.18 - np.abs(((X - Y * 0.5) / (6 * k) % 1) - 0.5), 6), '#dba75c', b, 0.7)
        for q in (-20, -4, 12):
            s.line(curve([K(q - 2, -6), K(q + 1, -34), K(q + 4, -42)]), 1.3 * k, '#5a2718', sd + q + 40, ends=0.7)
        s.line(P, 2 * k, DARK, sd + 12, ends=0.8)
    if cargo:
        r = np.random.default_rng(sd)
        for row, n in enumerate((7, 6, 4)):
            for i in range(n):
                a, b_ = K(-50 + (i - (n - 1) / 2) * (9.6) * 1 + (0 if canopy else 26) + r.uniform(-1, 1), -9 - row * 8.5)
                z = 6.2 * k * r.uniform(0.9, 1.15)
                col = {'melon': ('#2f6b5c', '#3f8a5c', '#1d4d40'), 'pumpkin': ('#cf7a24', '#e2a02f', '#b9591f'), 'egg': ('#f7efdc', '#ebdfc4', '#dccbaa')}[cargo][
                    int(r.integers(3))
                ]
                fill(s, [(a + z * math.cos(t), b_ + z * 0.82 * math.sin(t)) for t in np.linspace(0, 6, 11)], col, sd + row * 9 + i, 0.4, 0.4, lw=0.8 * k + 0.3)
                s.line([(a - z * 0.2, b_ - z * 0.6), (a - z * 0.35, b_), (a - z * 0.2, b_ + z * 0.6)], 0.9 * k, GOLD, sd + i, 0.9)
    hull = [K(-112, -24), K(-92, -9), K(-60, -4), K(0, -2), K(60, -4), K(92, -9), K(110, -26), K(98, -2), K(76, 9), K(0, 13), K(-76, 9), K(-98, -1)]
    b, m = fill(s, hull, c, sd + 20, 0.7, 0.5)
    X, Y = s.at(b)
    s.put(m * st((Y - y) / (11 * k) + 0.4 * fb(X / 20, Y / 4, sd + 5, 3) - 0.3, 6), DARK, b)
    s.line(curve(hull[:7]), 2.6 * k, GOLD, sd + 21, ends=0.5)
    s.line(curve([K(-90, 0), K(0, 5), K(90, -1)]), 1.2 * k, '#c98a3c', sd + 22)


def buffalo(s, x, y, w, sd=1, flip=1):
    K = lambda a, b_: (x + flip * a * w, y + b_ * w)
    for a in (-0.34, -0.22, 0.18, 0.30):
        s.line([K(a, -0.22), K(a + 0.01, 0)], w * 0.085, DARK, sd, ends=0.8)
    P = [
        K(-0.46, -0.36),
        K(-0.40, -0.52),
        K(-0.1, -0.56),
        K(0.2, -0.62),
        (K(0.36, -0.56)),
        K(0.5, -0.52),
        K(0.66, -0.40),
        K(0.68, -0.31),
        K(0.56, -0.28),
        K(0.42, -0.30),
        K(0.32, -0.16),
        K(-0.1, -0.12),
        K(-0.4, -0.16),
    ]
    b, m = fill(s, P, '#2a1c18', sd, 0.5, 0.5, smooth=True)
    X, Y = s.at(b)
    s.put(m * st(0.12 - rubbed(X, Y, w * 0.4, w * 0.2, sd + 3, 3), 7), '#8c5023', b, 0.9)
    for g in (0, 0.06):
        s.line(curve([K(0.44 + g, -0.45), K(0.47 + g, -0.62), K(0.36 + g, -0.76)]), w * 0.035, '#f3dfae', sd + 7, ends=0.2)
    s.line(curve([K(-0.45, -0.42), K(-0.53, -0.28), K(-0.5, -0.14)]), w * 0.03, '#2a1c18', sd + 8)


def stilts(s, x, y, w, sd=1):
    """a house on stilts under palm thatch"""
    for i in range(5):
        s.line([(x + w * i / 4, y - w * 0.22), (x + w * i / 4 + (-1) ** i, y + 4)], 2.2, DARK, sd + i, ends=0.8)
    wall(s, x, x + w, y - w * 0.52, y - w * 0.2, '#b9773a', sd + 7)
    door(s, x + w * 0.3, y - w * 0.2, w * 0.15, w * 0.25, sd + 8, '#2f6b5c')
    door(s, x + w * 0.72, y - w * 0.28, w * 0.14, w * 0.14, sd + 9, '#2f6b5c')
    P = [(x - w * 0.13, y - w * 0.44), (x + w * 0.12, y - w * 0.86), (x + w * 0.88, y - w * 0.86), (x + w * 1.13, y - w * 0.44)]
    b, m = fill(s, P, '#8f5729', sd + 10, 2.2, 0.6)
    X, Y = s.at(b)
    s.put(m * st(fb(X / 2.2, Y / 18, sd + 11, 2) - 0.1, 5), '#cf9a48', b, 0.85)
    s.line(P + [P[0]], 1.5, DARK, sd + 12, ends=0.8)


def petal(s, x, y, a, ln, wd, pale, col, sd, curl=0.0, line='#b3466f'):
    """a petal from its foot, `a` from the upright"""
    c, d = math.cos(a), math.sin(a)
    K = lambda u, v: (x + (v * c + u * d) + curl * u * u / ln * c, y - (u * c - v * d) + abs(curl) * u * u / ln * 0.25)
    pr = [(0, 0.10), (0.18, 0.34), (0.42, 0.50), (0.64, 0.44), (0.84, 0.22), (1, 0)]
    P = [K(u * ln, v * wd) for u, v in pr] + [K(u * ln, -v * wd) for u, v in pr[::-1]]
    P = curve(P, 6)
    b = s.around(P, 4, 4, 4, 4)
    m = s.poly(P, b, 0.3, 5, sd, 0.4)
    X, Y = s.at(b)
    u = np.clip(((X - x) * d - (Y - y) * c) / ln, 0, 1)
    v = ((X - x) * c + (Y - y) * d) / wd
    t = np.clip((u - 0.12) * 1.12 + 0.10 * np.sin(v * 22), 0, 1) ** 1.35
    q = rgb(pale) * (1 - t[..., None]) + rgb(col) * t[..., None]
    s.im[b] = s.im[b] * (1 - m[..., None]) + q * m[..., None]
    s.line(P, 1.1, line, sd, 0.85, ends=0.8)


def dark(c, k=0.62):
    return '#%02x%02x%02x' % tuple(int(v * k) for v in rgb(c))


def lotus(s, x, y, r, o, col, sd=1, pod=False):
    pale, ln = '#fff4ee', dark(col)
    P = lambda a, l, w, k, cu=0: petal(s, x + math.sin(a) * r * 0.10, y - r * 0.06, a, r * l, r * w, pale, col, sd + k, cu, ln)
    if o < 0.3:
        for k, (a, l, w) in enumerate(((-0.16 - o * 0.5, 1.5, 0.62), (0.16 + o * 0.5, 1.5, 0.62), (0, 1.62, 0.72))):
            P(a, l, w, k)
    else:
        sp = 0.55 + 0.75 * (o - 0.3) / 0.7
        for k, a in enumerate((-0.62, 0.62, -0.32, 0.32, 0)):
            P(a * sp, 1.42, 0.62, k)
        if o > 0.55:
            for g in range(-6, 7):
                s.line([(x + g * r * 0.05, y - r * 0.42), (x + g * r * 0.09, y - r * (0.80 - 0.012 * g * g))], 1.6, '#e8a92e', sd + g + 40, ends=0.6)
            fill(
                s,
                [(x - r * 0.24, y - r * 0.62), (x + r * 0.24, y - r * 0.62), (x + r * 0.12, y - r * 0.2), (x - r * 0.12, y - r * 0.2)],
                '#c9c24a',
                sd,
                0.3,
                0.4,
                lw=1,
                line='#6f7f2a',
            )
        for k, a in enumerate((-1.12, 1.12, -0.80, 0.80)):
            P(a * sp, 1.24, 0.60, 10 + k, 0.10 * np.sign(a))
        for k, a in enumerate((-0.42, 0.42, 0)):
            P(a * sp, 1.0 if o > 0.55 else 1.25, 0.66, 20 + k)
        if o > 0.8:
            for k, a in enumerate((-1.52, 1.52)):
                P(a, 1.12, 0.46, 30 + k, 0.22 * np.sign(a))


def leaf(s, x, y, rx, ry, sd, turn=0.0, tone=0):
    r = np.random.default_rng(sd)
    t = np.linspace(0, 2 * math.pi, 40)[:-1]
    w = 1 + 0.045 * np.sin(t * 7 + sd) + 0.03 * np.sin(t * 4 + sd * 2)
    c, d = math.cos(turn), math.sin(turn)
    P = [(x + rx * math.cos(a) * q * c - ry * math.sin(a) * q * d, y + rx * math.cos(a) * q * d + ry * math.sin(a) * q * c) for a, q in zip(t, w)]
    b = s.around(P, 4, 4, 4, 4)
    m = s.poly(P, b, 0.5, 7, sd, 0.5)
    X, Y = s.at(b)
    u, v = ((X - x) * c + (Y - y) * d) / rx, (-(X - x) * d + (Y - y) * c) / ry
    a = np.arctan2(v - 0.12, u)
    rr = np.hypot(u, v - 0.12)
    sec = 0.5 + 0.5 * np.sin(a * 9 + sd)
    A, B, C = [('#1f8a6a', '#3fae7c', '#8fd0a0'), ('#17705c', '#2f9a78', '#6fc09a'), ('#4f9a4a', '#86bd58', '#c9dd8a')][tone]
    q = (sec * 0.6 + 0.4 * rr)[..., None]
    col = rgb(A) * (1 - q) + rgb(B) * q
    h = np.clip((-v - 0.1) * 0.9, 0, 0.6)[..., None]
    col = col * (1 - h) + rgb(C) * h
    s.im[b] = s.im[b] * (1 - m[..., None]) + col * m[..., None]
    for k in range(11):
        e = k / 11 * 6.283 + sd
        s.line(
            [(x, y + ry * 0.12), (x + rx * 0.86 * math.cos(e) * c - ry * 0.86 * math.sin(e) * d, y + rx * 0.86 * math.cos(e) * d + ry * 0.86 * math.sin(e) * c)],
            1.2,
            C,
            sd + k,
            0.9,
            ends=0.2,
        )
    s.line(P + [P[0]], 1.3, '#0e4f45', sd + 20, 0.9, ends=0.9)


def stem(s, P, w, sd):
    s.line(curve(P), w, '#17705c', sd, ends=0.8)
    s.line([(x - w * 0.2, y) for x, y in curve(P)], w * 0.35, '#86bd58', sd + 1, ends=0.7)


def pagoda(s, x, y, w):
    """the pagoda on one pillar: a lotus of wood that rises from its pond"""
    p = y - w * 0.50
    fill(s, [(x - w * 0.105, y), (x - w * 0.10, p + 4), (x + w * 0.10, p + 4), (x + w * 0.105, y)], '#b9b3c4', 3, 0.8, 0.5, lw=1.5, line='#4a4460')
    for i in range(1, 5):
        s.line([(x - w * 0.10, y - i * w * 0.095), (x + w * 0.10, y - i * w * 0.095)], 1.2, '#7d7690', i, ends=0.9)
    b = s.box(x - w * 0.1, p, x, y)
    s.put(s.x[b] * 0 + st(fb(s.x[b] / 9, s.y[b] / 22, 5, 3) - 0.1, 6) * (s.x[b] > x - w * 0.095), '#d8d3de', b, 0.8)
    for g in (-1, 1):
        for a, c in ((0.52, '#9a4030'), (0.34, '#c0573a'), (0.18, '#9a4030')):
            s.line(
                curve([(x + g * w * 0.10, y - w * 0.17), (x + g * w * (0.10 + a * 0.45), p + w * 0.17), (x + g * w * a, p + 2)]), w * 0.040, '#3a2230', int(a * 100) + g, ends=0.9
            )
            s.line(curve([(x + g * w * 0.10, y - w * 0.17), (x + g * w * (0.10 + a * 0.45), p + w * 0.17), (x + g * w * a, p + 2)]), w * 0.026, c, int(a * 100) + g, ends=0.9)
    fill(
        s,
        [(x - w * 0.56, p - w * 0.035), (x + w * 0.56, p - w * 0.035), (x + w * 0.53, p + w * 0.025), (x - w * 0.53, p + w * 0.025)],
        '#c0573a',
        6,
        0.5,
        0.5,
        lw=1.6,
        line='#3a2230',
    )
    s.line([(x - w * 0.54, p - w * 0.02), (x + w * 0.54, p - w * 0.02)], 2, '#eec060', 7)
    top = p - w * 0.40
    fill(s, [(x - w * 0.40, p - w * 0.03), (x - w * 0.40, top), (x + w * 0.40, top), (x + w * 0.40, p - w * 0.03)], '#d98a4a', 8, 0.5, 0.5, lw=1.6, line='#3a2230')
    for i in range(6):
        xx = x - w * 0.40 + w * 0.16 * i
        s.line([(xx, p - w * 0.03), (xx, top)], w * 0.026, '#8a3f34', 9 + i, ends=1)
    for i in (0, 1, 3, 4):
        xx = x - w * 0.32 + w * 0.16 * i
        fill(s, [(xx - w * 0.055, p - w * 0.05), (xx - w * 0.055, top + w * 0.05), (xx + w * 0.055, top + w * 0.05), (xx + w * 0.055, p - w * 0.05)], '#f6d9a0', 20 + i, 0.3, 0.4)
        for k in range(-1, 2):
            s.line([(xx + k * w * 0.028, p - w * 0.05), (xx + k * w * 0.028, top + w * 0.05)], 1.7, '#a8523a', 30 + k, ends=1)
            s.line([(xx - w * 0.055, top + w * (0.12 + 0.09 * (k + 1))), (xx + w * 0.055, top + w * (0.12 + 0.09 * (k + 1)))], 1.7, '#a8523a', 40 + k, ends=1)
    fill(s, [(x - w * 0.062, p - w * 0.04), (x - w * 0.062, top + w * 0.04), (x + w * 0.062, top + w * 0.04), (x + w * 0.062, p - w * 0.04)], '#4a1f2a', 50, 0.3, 0.4)
    fill(
        s,
        [(x - w * 0.12, top + w * 0.055), (x - w * 0.12, top - w * 0.01), (x + w * 0.12, top - w * 0.01), (x + w * 0.12, top + w * 0.055)],
        '#2a6a5c',
        51,
        0.3,
        0.4,
        lw=1.4,
        line='#eec060',
    )
    for i in range(3):
        s.line([(x - w * 0.07 + i * w * 0.07, top + w * 0.004), (x - w * 0.05 + i * w * 0.07, top + w * 0.04)], 2, '#eec060', 55 + i)
    for i in range(17):
        xx = x - w * 0.54 + w * 1.08 * i / 16
        s.line([(xx, p - w * 0.03), (xx, p - w * 0.115)], 2.4, '#a8523a', 60 + i, ends=1)
    s.line([(x - w * 0.55, p - w * 0.115), (x + w * 0.55, p - w * 0.115)], 3.6, '#a8523a', 80, ends=1)
    rh = w * 0.34
    roof(s, x - w * 0.46, x + w * 0.46, top + w * 0.02, rh, w * 0.16, '#7a3a24', 90, 0.30)
    yy = top + w * 0.02 - rh
    for g in (-1, 1):
        s.line(
            curve([(x + g * w * 0.36, yy - 2), (x + g * w * 0.27, yy - w * 0.075), (x + g * w * 0.19, yy - w * 0.02), (x + g * w * 0.11, yy - w * 0.085)]),
            w * 0.030,
            '#2a6a5c',
            95 + g,
            ends=0.25,
        )
        s.line(
            curve([(x + g * w * 0.36, yy - 3), (x + g * w * 0.27, yy - w * 0.078), (x + g * w * 0.19, yy - w * 0.023), (x + g * w * 0.11, yy - w * 0.088)]),
            w * 0.010,
            '#eec060',
            97 + g,
            ends=0.25,
        )
    fill(s, [(x + w * 0.055 * math.cos(t), yy - w * 0.085 + w * 0.055 * math.sin(t)) for t in np.linspace(0, 6, 14)], '#f0703c', 98, 0.2, 0.4, lw=1.4, line='#eec060')


R, YE, PA, BK = "#d9502e", "#f0b84a", "#fff0d2", DARK  # a goldfish: red fins, gold scales


def carp(s, x, y, ln, a, col, sd=1, bend=0.32):
    """x, y is its mouth; it leaps at the angle `a`"""
    ux, uy = math.cos(a), math.sin(a)
    nx, ny = -uy, ux
    P = [(x - ux * ln * t + nx * bend * ln * (t * t) * 0.9, y - uy * ln * t + ny * bend * ln * (t * t) * 0.9) for t in np.linspace(1, 0, 7)]
    q, u = spline(P)
    n = u[-1]
    f = u / n
    d = np.gradient(q, axis=0)
    d /= np.hypot(*d.T)[:, None]
    N = np.stack([-d[:, 1], d[:, 0]], 1)
    at = lambda t: int(np.clip(t, 0, 1) * (len(q) - 1))
    Q = lambda t, v: tuple(q[at(t)] + N[at(t)] * v * ln)
    half = ln * np.interp(f, [0, 0.12, 0.35, 0.62, 0.80, 0.93, 1], [0.035, 0.055, 0.115, 0.150, 0.135, 0.085, 0.030])
    # tail and fins
    for g, k in ((-1, 0.30), (1, 0.26)):
        T = [
            Q(0.05, 0),
            tuple(np.array(Q(0, g * 0.10)) - d[0] * ln * 0.16),
            tuple(np.array(Q(0, g * k * 0.72)) - d[0] * ln * 0.34),
            tuple(np.array(Q(0, g * 0.03)) - d[0] * ln * 0.15),
        ]
        fill(s, curve(T + [T[0]], 8), YE if col != '#d9902a' else R, sd + g, 0.5, 0.5, lw=2.6, line=BK)
        [s.line([Q(0.02, g * 0.02), tuple(np.array(Q(0, g * k * z * 0.7)) - d[0] * ln * (0.16 + 0.14 * z))], 1.5, BK, sd + int(z * 9), ends=0.3) for z in (0.35, 0.65)]
    F = [Q(0.38, -0.10), Q(0.36, -0.24), Q(0.50, -0.285), Q(0.62, -0.25), Q(0.70, -0.13)]
    fill(s, F, R if col != R else YE, sd + 3, 0.5, 0.5, lw=2.6, line=BK)
    [s.line([Q(0.42 + 0.06 * i, -0.12), Q(0.39 + 0.065 * i, -0.25)], 1.5, BK, sd + i) for i in range(1, 5)]
    for t in (0.40, 0.68):
        F = [Q(t, 0.10), Q(t - 0.10, 0.22), Q(t - 0.02, 0.25), Q(t + 0.08, 0.13)]
        fill(s, F, R if col != R else YE, sd + 5, 0.5, 0.5, lw=2.4, line=BK)
    b = s.around([tuple(v) for v in q], ln * 0.2, ln * 0.2, ln * 0.2, ln * 0.2)
    X, Y = s.at(b)
    D, T, V = ribbon(s, q, u, half, b)
    m = st((1 - D) * ln * 0.12, 3)
    s.put(m, col, b)
    s.put(m * (V > 0.42) * (T < 0.80 * n), PA, b)
    body = m * (T < 0.765 * n) * (V < 0.40)
    hh = np.interp(T, u, half)
    sz = ln * 0.062
    aa = V * hh / (sz * 0.62)
    row = np.floor(aa)
    fx = (T / sz + 0.5 * (row % 2)) % 1 - 0.5
    arc = np.hypot(fx + 0.32, aa - row - 0.5)
    s.put(body * st(0.10 - np.abs(arc - 0.52), 14) * (T > 0.06 * n), PA, b)
    s.put(m * st(0.05 - np.abs(V - 0.41), 40) * (T < 0.8 * n), BK, b)
    s.put(m * st(0.012 - np.abs(T / n - 0.775 - 0.03 * (1 - V * V)), 200), BK, b)
    s.put(st(0.11 - np.abs(D - 0.96), 14) * (T > 3), BK, b)
    e = Q(0.90, -0.028)
    fill(s, [(e[0] + ln * 0.030 * math.cos(t), e[1] + ln * 0.030 * math.sin(t)) for t in np.linspace(0, 6.1, 14)], PA, 8, 0.1, 0.3, lw=2, line=BK)
    fill(s, [(e[0] + ln * 0.013 * math.cos(t), e[1] + ln * 0.013 * math.sin(t)) for t in np.linspace(0, 6.1, 10)], BK, 9, 0.1, 0.3)
    s.line([Q(1, 0.012), Q(0.95, 0.035)], 2.2, BK, 11)
    w = np.array(Q(1, 0.01))
    [
        s.line(
            curve([tuple(w), tuple(w + d[-1] * ln * 0.05 + N[-1] * ln * (0.05 + 0.05 * k)), tuple(w + d[-1] * ln * 0.02 + N[-1] * ln * (0.13 + 0.04 * k))]), 2, BK, 12 + k, ends=0.2
        )
        for k in (0, 1)
    ]
