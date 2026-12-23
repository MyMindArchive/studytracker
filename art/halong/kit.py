"""What the lacquer pictures are drawn with. Shapes come from cut edges and broken texture, never from a gradient."""
import math
import numpy as np
from PIL import Image, ImageDraw, ImageFilter

THEN, SON, GOLD, EGG, MAST = '#1c1210', '#b5301b', '#e2b85f', '#f7efdc', '#1c1211'
CLOTH = '#f3dfae'
# Every ink of the day and what it becomes on black lacquer
NIGHT = {
    '#e8c883': '#2e1812', '#dfae5e': '#54231a', '#fbf0cf': '#6a3219', '#cf9a48': '#d9a34c', '#dcb468': '#e2b85f', '#c98f3f': '#f3d58c', '#fbf0ce': '#e9bd5c',
    '#bf8a44': '#341510', '#9c4424': '#93391f', '#6e2c1a': '#571f14', '#b9773a': '#8c5023', '#8f5729': '#5c3216', '#2f6b5c': '#1f6353', '#1d4d40': '#123d33',
    '#2b7f77': '#0e4744', '#226a66': '#0b3d3b', '#46a08f': '#165e57', '#8fcbb2': '#3b8c7b', '#123f3f': '#062726', '#1a5450': '#083331', '#7a3a24': '#3c1a12',
    CLOTH: '#dfc48e', '#ddbd7c': '#b98f52', EGG: '#ded3ba', '#ebdfc4': '#cbbd9d', '#dccbaa': '#b5a47f', MAST: '#c08a45', '#5a2718': '#8e3f26', '#8a2f1c': '#c9492a',
}


def rgb(h):
    return np.array([int(h[i:i + 2], 16) for i in (1, 3, 5)], np.float32)


def st(f, k=9):
    """a step at 0, as steep as k"""
    return np.clip(f * k + .5, 0, 1)


def vn(x, y, seed):
    """value noise at any coordinates, -1 to 1"""
    r = np.random.default_rng(seed).random((256, 256), np.float32) * 2 - 1
    xi, yi = np.floor(x).astype(np.int32), np.floor(y).astype(np.int32)
    u, v = x - xi, y - yi
    u, v = u * u * (3 - 2 * u), v * v * (3 - 2 * v)
    a, b, c, d = xi & 255, yi & 255, (xi + 1) & 255, (yi + 1) & 255
    return (r[b, a] * (1 - u) + r[b, c] * u) * (1 - v) + (r[d, a] * (1 - u) + r[d, c] * u) * v


def fb(x, y, seed, octaves=3, gain=.5):
    total, k, n = 0, 1, 0
    for i in range(octaves):
        total = total + k * vn(x * 2 ** i + i * 17.3, y * 2 ** i + i * 9.1, seed + i)
        n += k
        k *= gain
    return total / n


def rubbed(x, y, sx, sy, seed, n=5):
    """contour rings, as they come out when layers of lacquer are sanded down"""
    return np.abs(((fb(x / sx, y / sy, seed, 3, .5) * n) % 1) - .5) * 2


def chips(x, y, size, seed):
    """broken shell: the distance to the nearest crack, and a number for each chip"""
    gx, gy = x / size, y / size
    ix, iy = np.floor(gx).astype(np.int32), np.floor(gy).astype(np.int32)
    r = np.random.default_rng(seed).random((3, 256, 256), np.float32)
    d1, d2, k = np.full_like(gx, 9), np.full_like(gx, 9), np.zeros_like(gx)
    for a in (-1, 0, 1):
        for b in (-1, 0, 1):
            jx, jy = (ix + a) & 255, (iy + b) & 255
            d = np.hypot(ix + a + .1 + .8 * r[0][jy, jx] - gx, iy + b + .1 + .8 * r[1][jy, jx] - gy)
            near = d < d1
            d2 = np.where(near, d1, np.minimum(d2, d))
            k = np.where(near, r[2][jy, jx], k)
            d1 = np.where(near, d, d1)
    return (d2 - d1) * size, k


class Print:
    """A window on a picture: `region` is x0, y0, x1, y1 in the picture's own units, `z` pixels to each of them."""

    def __init__(s, region, z, night, bg):
        s.x0, s.y0, s.x1, s.y1 = region
        s.z, s.night = z, night
        s.w, s.h = round((s.x1 - s.x0) * z), round((s.y1 - s.y0) * z)
        s.im = np.ones((s.h, s.w, 3), np.float32) * rgb(bg)
        y, x = np.mgrid[0:s.h, 0:s.w].astype(np.float32)
        s.x, s.y = x / z + s.x0, y / z + s.y0

    def ink(s, c):
        return NIGHT.get(c, c) if s.night else c

    def box(s, x0, y0, x1, y1):
        cut = lambda v, o, most: min(most, max(0, int((v - o) * s.z)))
        return slice(cut(y0, s.y0, s.h), cut(y1, s.y0, s.h)), slice(cut(x0, s.x0, s.w), cut(x1, s.x0, s.w))

    def around(s, pts, left=6, top=6, right=6, foot=6):
        xs, ys = [p[0] for p in pts], [p[1] for p in pts]
        return s.box(min(xs) - left, min(ys) - top, max(xs) + right, max(ys) + foot)

    def at(s, b):
        return s.x[b], s.y[b]

    def put(s, m, c, b=None, o=1):
        b = b or (slice(None), slice(None))
        m = np.clip(m, 0, 1)[..., None] * o
        s.im[b] = s.im[b] * (1 - m) + rgb(s.ink(c)) * m

    def blur(s, m, r):
        if m.size == 0:
            return m
        return np.asarray(Image.fromarray((m * 255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(r * s.z)), np.float32) / 255

    def poly(s, pts, b, rough=1.6, sc=9, seed=1, soft=2.2):
        """a polygon whose edge wanders like a knife cut"""
        w, h = b[1].stop - b[1].start, b[0].stop - b[0].start
        if w <= 0 or h <= 0:
            return np.zeros((max(0, h), max(0, w)), np.float32)
        im = Image.new('L', (w, h), 0)
        ImageDraw.Draw(im).polygon([((x - s.x0) * s.z - b[1].start, (y - s.y0) * s.z - b[0].start) for x, y in pts], fill=255)
        f = np.asarray(im.filter(ImageFilter.GaussianBlur(soft * s.z)), np.float32) / 255
        X, Y = s.at(b)
        return np.clip((f - .5 + rough * .11 * fb(X / sc, Y / sc, seed, 3, .6)) * soft * s.z * 1.7 + .5, 0, 1)

    def line(s, pts, width, c, seed=1, o=1, ends=.25):
        """a brush line: it swells and thins and never has one width"""
        q = []
        for (x0, y0), (x1, y1) in zip(pts, pts[1:]):
            n = max(2, int(math.hypot(x1 - x0, y1 - y0) / 3))
            q += [(x0 + (x1 - x0) * i / n, y0 + (y1 - y0) * i / n) for i in range(n)]
        q = np.array(q + [pts[-1]], np.float32)
        t, i = np.linspace(0, 1, len(q)), np.arange(len(q))
        swell = fb(i / 6 + seed * 3.7, i * 0 + seed, seed, 2) * .8
        q = q + np.stack([fb(i / 9 + seed, i * 0 + 2.2, seed + 3, 2), fb(i / 9 + seed, i * 0 + 7.7, seed + 5, 2)], 1) * min(1.6, width * .7)
        d = np.gradient(q, axis=0)
        d /= np.maximum(1e-3, np.hypot(d[:, 0], d[:, 1]))[:, None]
        half = width / 2 * np.clip(ends + (1 - ends) * np.minimum(1, np.minimum(t, 1 - t) * 7), 0, 1) * (1 + .55 * swell)
        side = np.stack([-d[:, 1], d[:, 0]], 1) * half[:, None]
        edge = np.concatenate([q + side, (q - side)[::-1]])
        b = s.around(edge, 3, 3, 3, 3)
        w, h = b[1].stop - b[1].start, b[0].stop - b[0].start
        if w <= 0 or h <= 0:
            return
        A = 3
        im = Image.new('L', (w * A, h * A), 0)
        ImageDraw.Draw(im).polygon([(((x - s.x0) * s.z - b[1].start) * A, ((y - s.y0) * s.z - b[0].start) * A) for x, y in edge], fill=255)
        s.put(np.asarray(im.resize((w, h), Image.BOX), np.float32) / 255, c, b, o)

    def reflect(s, x0, x1, y, h, c, seed, o=.9):
        """a broken reflection: the same ink, cut by ripples"""
        b = s.box(x0 - 14, y, x1 + 14, y + h)
        X, Y = s.at(b)
        t, w = (Y - y) / h, 1 - np.abs((X - (x0 + x1) / 2) / ((x1 - x0) / 2))
        s.put(st(np.minimum(w * 3, 1) * .75 - t * 1.05 + .85 * fb(X / 16, Y / 2.3, seed, 3) + .02, 6), c, b, o)


def cut_out(draw, region, z, night):
    """The picture without a ground: drawn on black and on white, the difference is what shines through."""
    black, white = Print(region, z, night, '#000000'), Print(region, z, night, '#ffffff')
    draw(black)
    draw(white)
    a = np.clip(1 - (white.im - black.im).mean(-1) / 255, 0, 1)
    colour = black.im / np.maximum(a, 1e-3)[..., None]
    return Image.fromarray(np.dstack([np.clip(colour, 0, 255), a * 255]).round().astype(np.uint8), 'RGBA')


def whole(draw, region, z, night):
    p = Print(region, z, night, THEN)
    draw(p)
    return Image.fromarray(np.clip(p.im, 0, 255).round().astype(np.uint8))


# ------------------------------------------------ the ground, the sky and the water

def ground(s, seed=3):
    b = s.box(s.x0, s.y0, s.x1, s.y1)
    X, Y = s.at(b)
    if s.night:  # black lacquer, polished
        s.put(np.ones_like(X), '#1f1310', b)
        return s.put(st(vn(X / 210 + 3, Y / 150, seed) + .4 * vn(X / 70, Y / 60, seed + 1) - .1, 3), '#261713', b, .7)
    # gold leaf laid by hand, one sheet beside the other: the rows slip, and most seams are polished away
    cols, size, g = ['#f0dfb2', '#f4e6c0', '#ead39c', '#dcc084'], 118, np.random.default_rng(seed)
    x, y = X + 7 * fb(X / 70, Y / 70, seed), Y + 6 * fb(X / 80, Y / 60, seed + 1)
    r, slip = g.random((64, 64)), g.random(64) * size
    j = np.floor(y / size).astype(int) & 63
    x = x + slip[j]
    k = r[j, np.floor(x / size).astype(int) & 63]
    s.put(np.ones_like(X), cols[0], b)
    s.put((k > .6) * 1., cols[1], b, .26)
    s.put((k < .2) * 1., cols[2], b, .15)
    seam = np.maximum(st(3.4 + 1.6 * vn(X / 9, Y / 9, seed + 4) - x % size, 2), st(3.2 + 1.6 * vn(X / 9, Y / 9, seed + 5) - y % size, 2))
    s.put(seam * st(vn(X / 46, Y / 46, seed + 3) - .02, 5), cols[3], b, .17)


def haze(s, hz):
    """two darker bands over the horizon"""
    b = s.box(s.x0, s.y0, s.x1, hz)
    X, Y = s.at(b)
    s.put(st((Y - (hz - 175) + 30 * fb(X / 240, Y / 50, 5, 3)) / 40, 20), '#e8c883', b, .75)
    s.put(st((Y - (hz - 80) + 24 * fb(X / 200, Y / 40, 8, 3)) / 40, 20), '#dfae5e', b, .75)


def sun(s, cx, cy, r):
    """by night it is the moon"""
    b = s.box(cx - r * 1.6, cy - r * 1.6, cx + r * 1.6, cy + r * 1.6)
    x, y = s.at(b)
    f = 1 - np.hypot(x - cx, y - cy) / r
    s.put(st(f * 8 + .15 * vn(x / 9, y / 9, 6), 9 if s.night else 3), '#fbf0ce', b)
    s.put(st(.10 - np.abs(f + .02 + .02 * vn(x / 14, y / 14, 8)), 20) * st(vn(x / 20, y / 20, 9) + .5, 5), '#c98f3f', b)


def cloud(s, cx, cy, rx, ry, q):
    b = s.box(cx - rx * 1.5, cy - ry * 2.4, cx + rx * 1.5, cy + ry * 2.4)
    x, y = s.at(b)
    f, k = 1 - np.hypot((x - cx) / rx, (y - cy) / ry) + .62 * fb(x / 80, y / 15, q * 13, 3, .5), 34 if s.night else 12
    s.put(st(f - .2, k), '#cf9a48', b)
    s.put(st(f - (.25 if s.night else .30), k), '#fbf0cf', b)
    s.put(st(f - .4, 8) * st(.16 - rubbed(x, y, 120, 16, q + 40, 3), 7), '#dcb468', b)


def flakes(s, seed, n, area, keep):
    """torn bits of gold leaf, thick by the hills and thin above, only at night and never under words"""
    if not s.night:
        return
    x0, y0, x1, y1 = area
    b, A, r = s.box(*area), 2, np.random.default_rng(seed)
    w, h = b[1].stop - b[1].start, b[0].stop - b[0].start
    im, k = Image.new('L', (w * A, h * A), 0), 0
    d = ImageDraw.Draw(im)
    while k < n:
        x, y = r.uniform(x0, x1), y1 - (y1 - y0) * r.beta(1.25, 2.0)
        if not keep(x, y):
            k += .2
            continue
        for _ in range(1 + int(r.random() < .35) * r.integers(1, 4)):
            size = min(6.5, .9 * math.exp(r.normal(.35, .6)))
            u, v, turn, corners = x + r.normal(0, 5), y + r.normal(0, 4), r.uniform(0, 6.28), int(r.integers(3, 6))
            a = np.sort(r.uniform(0, 6.28, corners)) + turn
            d.polygon([((u - x0 + math.cos(t) * size * r.uniform(.6, 1.25)) * s.z * A, (v - y0 + math.sin(t) * size * r.uniform(.45, .9)) * s.z * A) for t in a], fill=int(r.uniform(150, 255)))
        k += 1
    s.put(np.asarray(im.resize((w, h), Image.BOX), np.float32) / 255, GOLD, b, .9)


def moonlight(s, x, hz, w, h):
    """the moon on the water: narrow at the horizon, wide and broken near you"""
    if not s.night:
        return
    b = s.box(x - w * 1.6, hz + 1, x + w * 1.6, hz + h)
    X, Y = s.at(b)
    t = (Y - hz) / h
    d = np.abs(X - x - 5 * vn(Y / 17, Y * 0, 975)) / (w * (.30 + .85 * t))
    s.put(st(.62 - d * .8 - t * .55 + .95 * fb(X / 20, Y / 4.8, 977, 3), 9), '#d9a849', b, .95)
    s.put(st(.36 - d * 1.1 - t * .62 + .95 * fb(X / 15, Y / 2.6, 979, 3), 9), '#f3d58c', b)


def sea(s, hz):
    b = s.box(s.x0, hz, s.x1, s.y1)
    X, Y = s.at(b)
    s.put(np.ones_like(X), '#2b7f77', b)
    d = Y - hz + 6
    u, v = (X - 720) / (d * .30 + 22), 6.5 * np.log(d)
    s.put(st(fb(u * .5 + 3, v * .8, 70, 3) - .10, 16), '#226a66', b)
    s.put(st(fb(u * .4 + 30, v * .6 + 5, 72, 3) - .26, 16), '#46a08f', b)
    w = v * 2.1 + 1.5 * fb(u * .9, v * .35, 73, 3) + .35 * np.sin(u * 1.7 + fb(u * .45, v * .55, 77, 2) * 4)
    g, t = np.abs((w % 1) - .5) * 2, vn(u * 1.4, np.floor(w) * 3.7 + .3, 74)
    s.put(st(g - .80 - .10 * np.clip(1 - d / 60, 0, 1), 9) * (t > -.12), '#8fcbb2', b, .75)
    s.put(st(g - .86, 10) * (t > .36), GOLD, b)


# ------------------------------------------------ the land

def hill(s, pts, base, c, seed, tex=None, veg=None):
    q = pts + [(pts[-1][0], base), (pts[0][0], base)]
    b = s.around(q, 6, 10, 6, 2)
    X, Y = s.at(b)
    m, top = s.poly(q, b, 3.2, 9, seed, 1.6) * (Y < base), min(p[1] for p in q)
    h = (Y - top) / (base - top)
    s.put(m, c, b)
    if tex:
        s.put(m * st(.17 - rubbed(X + 5 * fb(X / 30, Y / 30, seed + 2), Y, 26, 80, seed + 3, 4), 6) * st(h - .12, 5), tex, b, .8)
    if veg:
        s.put(m * st(fb(X / 20, Y / 13, seed + 5, 4, .6) - 1.0 * (h - .30), 8), veg, b)
    s.put(m * st(.74 + .16 * vn(X / 15, Y / 15, seed + 6) - s.blur(m, 1.6), 14) * (Y < base - 3), GOLD, b)


def tower(s, x, w, h, hz, c, seed, tex=None, veg=None, jitter=.035):
    """a karst hill: steep on both sides, and never twice the same"""
    r = np.random.default_rng(seed)
    j = lambda a: a + r.uniform(-jitter, jitter)
    outline = [(0, 0), (.05, .30), (.14, .62), (.27, .88), (.42, 1), (.58, .97), (.71, .80), (.83, .52), (.93, .24), (1, 0)]
    hill(s, [(x + w * (j(u) if 0 < v else u), hz - h * (j(v) if v else 0)) for u, v in outline], hz + 1, c, seed, tex, veg)


def far(s, hz, hills):
    for i, (x, w, h) in enumerate(hills):
        tower(s, x, w, h, hz, '#bf8a44', 540 + i * 3, jitter=.10)


def shell(s, m, b, size, seed, shade):
    """eggshell inlay: chips laid close in the light, and apart in the shade, where the brown lacquer shows"""
    X, Y = s.at(b)
    e, k = chips(X + 2.2 * fb(X / 9, Y / 9, seed), Y + 2.2 * fb(X / 9 + 40, Y / 9, seed + 2), size, seed)
    s.put(m, '#54382a', b)
    on = m * st(e - .45 - np.clip(shade, 0, 1) * size * .34, 3) * (k > np.clip(shade - .30, 0, .9) * 1.15)
    s.put(on, EGG, b)
    s.put(on * (k % .31 > .20), '#ebdfc4', b)
    s.put(on * (k % .17 > .13), '#dccbaa', b)


def tuft(s, x, y, rx, ry, seed):
    b = s.box(x - rx * 1.6 - 4, y - ry * 1.7 - 4, x + rx * 1.6 + 4, y + ry * 1.6 + 4)
    X, Y = s.at(b)
    f = 1 - np.hypot((X - x) / rx, (Y - y) / ry) + .55 * fb(X / 6, Y / 5, seed, 2, .5)
    s.put(st(f - .05, 7), '#123c30', b)
    e, q = chips(X, Y, 3.6, seed)
    on = st(f - .2, 7) * st(e - .8, 3)
    s.put(on * (q > .35), '#2f7552', b)
    s.put(on * (q > .62) * (Y < y + ry * .35), '#7fa04a', b)
    s.put(on * (q > .86) * (Y < y), GOLD, b)


def rock(s, pts, T, k, cracks, green, under, seed, shade, chip=5.2, lw=1):
    q = [T(*p) for p in pts]
    b = s.around(q, 8, 26, 8, 8)
    X, Y = s.at(b)
    m = s.poly(q, b, 2.6, 7, seed, 1.3)
    xs, ys = [p[0] for p in q], [p[1] for p in q]
    f = .8 * fb((X + .12 * Y) / 15, Y / 62, seed + 20, 3, .6) + shade((X - min(xs)) / (max(xs) - min(xs)), (Y - min(ys)) / (max(ys) - min(ys)))
    shell(s, m, b, chip, seed, np.clip(f * 1.35 + .24, 0, 1))
    dark = st(f - .46 + .12 * vn(X / 5, Y / 9, seed + 2), 6)
    s.put(m * dark, '#54382a', b, .85)
    s.put(m * dark * st(fb(X / 3.2, Y / 20, seed + 4, 2) - .34, 7), GOLD, b, .8)
    foot = m * s.poly([T(*p) for p in under], b, 3, 8, seed + 60, 1.4)
    s.put(foot, THEN, b)
    s.put(foot * st(fb(X / 14, Y / 2, seed + 61, 3) - .34, 6), '#9c6b34', b)
    s.put(m * st(.79 + .1 * vn(X / 14, Y / 14, seed + 50) - s.blur(m, 1.6), 14), THEN, b)
    for i, (c, w) in enumerate(cracks):
        s.line([T(*p) for p in c], w * lw, THEN, seed * 7 + i)
    for i, (x, y, rx, ry) in enumerate(green):
        tuft(s, *T(x, y), rx * k * 1.06, ry * k * 1.06, seed * 11 + i)
