"""Makes the files of the Vietnam skin from the raw layers of layers.cjs: lays the grain of the paper over them, cuts out what
changes from one step to the next, and writes src/assets/vietnam and src/lib/vietnam.json. See README.md."""
import functools, json, os, sys
from concurrent.futures import ProcessPoolExecutor
import numpy as np
from PIL import Image
from scipy import ndimage as nd

RAW = os.environ.get("RAW", "/tmp/vietnam-raw")
HERE = os.path.dirname(os.path.abspath(__file__))
OUT = os.path.join(HERE, "../../src/assets/vietnam")
META = json.load(open(f"{RAW}/layers.json"))
DAY, NIGHT = 0.18, 0.28  # how strongly the marks of the dry brush show
steps, sizes = {}, {}
os.makedirs(OUT, exist_ok=True)


def grain(kind, m):
    return tooth_and_brush(kind, m["w"], m["h"])


@functools.lru_cache(8)
def tooth_and_brush(kind, w, h):
    im = Image.open(f"{RAW}/grain-{kind}-{w}-{h}.png").convert("RGBA")
    return np.asarray(im, np.float32) / 255


def overlay(under, over, alpha):
    mixed = np.where(under <= 0.5, 2 * under * over, 1 - 2 * (1 - under) * (1 - over))
    return under + (mixed - under) * alpha


@functools.lru_cache(8)
def raw(name):
    return np.asarray(Image.open(f"{RAW}/{name}.png").convert("RGBA"), np.float32) / 255


def paint(name, dry, ground=None, at=np.s_[:, :]):
    """a layer, or the part of it `at`, with the grain of the paper on it, and on a ground if it has none of its own"""
    a = raw(name)[at]
    if ground:
        g = np.array([int(ground[i : i + 2], 16) for i in (1, 3, 5)], np.float32) / 255
        a = np.dstack([a[..., :3] * a[..., 3:] + g * (1 - a[..., 3:]), np.ones(a.shape[:2], np.float32)])
    c = a[..., :3]
    for kind, much in (("dry", dry), ("tooth", 0.16)):
        t = grain(kind, META[name])[at]
        t = t[: c.shape[0], : c.shape[1]]
        c = overlay(c, t[..., :3], t[..., 3:] * much)
    return np.dstack([np.clip(c, 0, 1), a[..., 3]])


def save(name, a, q=72, alpha=55):
    im = Image.fromarray((np.clip(a, 0, 1) * 255 + 0.5).astype(np.uint8))
    if a.shape[2] == 4 and a[..., 3].min() > 0.996:
        im = im.convert("RGB")
    im.save(f"{OUT}/{name}.webp", quality=q, alpha_quality=alpha, method=6)


def changed(a, b):
    """where two pictures differ, with a soft rim"""
    pa, pb = (np.dstack([x[..., :3] * x[..., 3:], x[..., 3]]) for x in (a, b))
    d = np.abs(pa - pb).max(2)
    m = nd.binary_closing(np.pad(d > 0.035, 4), iterations=2)[4:-4, 4:-4]
    m = nd.binary_opening(m) | (d > 0.2)
    return np.clip(nd.gaussian_filter(nd.binary_dilation(m, iterations=1).astype(np.float32), 0.7), 0, 1)


def boxof(m, pad=2):
    ys, xs = np.where(m > 0.02)
    if not len(ys):
        return None
    return max(0, xs.min() - pad), max(0, ys.min() - pad), min(m.shape[1], xs.max() + 1 + pad), min(m.shape[0], ys.max() + 1 + pad)


def pack(parts, k, wide):
    """lays parts side by side on one sheet; returns the sheets, and in units of the drawing where each part lies"""
    order = sorted(range(len(parts)), key=lambda i: -parts[i][1].shape[0])
    x = y = row = 0
    at = {}
    for i in order:
        h, w = parts[i][1].shape[:2]
        if x + w > wide:
            x, y, row = 0, y + row + 2, 0
        at[i] = (x, y)
        x, row = x + w + 2, max(row, h)
    H = y + row
    sheets = [np.zeros((H, wide, parts[0][j].shape[2]), np.float32) for j in range(1, len(parts[0]))]
    out = []
    for i, p in enumerate(parts):
        ax, ay = at[i]
        h, w = p[1].shape[:2]
        for s, sheet in enumerate(sheets):
            sheet[ay : ay + h, ax : ax + w] = p[s + 1]
        out.append([round(v / k, 2) for v in (p[0][0], p[0][1], w, h, ax, ay)])
    return sheets, {"sheet": [round(wide / k, 2), round(H / k, 2)], "at": out}


def series(name, first, names, dry, ground=None, wide=1600, q=74):
    """one part for every step: what the step changes in the picture before it"""
    k, before, parts = META[names[0]]["k"], first, []
    for n in names:
        x0, y0, x1, y1 = boxof(np.abs(raw(n) - raw(before)).max(2) > 0.03, 8)
        at = np.s_[y0:y1, x0:x1]
        cut = paint(n, dry, ground, at)
        m = changed(paint(before, dry, ground, at), cut)
        cut[..., 3] *= m
        u0, v0, u1, v1 = boxof(m)
        parts.append(((x0 + u0, y0 + v0), cut[v0:v1, u0:u1]))
        before = n
    (sheet,), steps[name] = pack(parts, k, wide)
    save(f"{name}-steps", sheet, q)


def glow(name, dark, lit, dry, ground, q=66):
    """the light alone: the app lets it come up as the lamps are lit"""
    a, b, k = paint(dark, dry, ground), paint(lit, dry, ground), META[lit]["k"]
    m = changed(a, b)
    x0, y0, x1, y1 = boxof(m)
    cut = b[y0:y1, x0:x1].copy()
    cut[..., 3] = m[y0:y1, x0:x1]
    save(name, cut, q)
    sizes[name] = [round(v / k, 2) for v in (x0, y0, x1 - x0, y1 - y0)]


def dyed(black, white):
    """a drawing done once with black and once with white for the colour of a project: what lies over that colour, and the shape of both"""
    alpha = np.maximum(black[..., 3:], white[..., 3:])
    pb, pw = black[..., :3] * black[..., 3:], white[..., :3] * white[..., 3:]
    way = np.clip((pw - pb).mean(2, keepdims=True) / np.maximum(alpha, 1e-3), 0, 1)
    over = 1 - way
    ink = np.clip(pb / np.maximum(alpha, 1e-3) / np.maximum(over, 1e-3), 0, 1)
    both = np.dstack([np.where(over > 0.01, ink, 0), over])
    # beyond its edge the drawing goes on in the colours it ended with, or the file would bring a dark rim to the edge
    near = nd.distance_transform_edt(alpha[..., 0] < 0.6, return_distances=False, return_indices=True)
    return both[near[0], near[1]], alpha


def shape(name, alpha):
    save(name, np.dstack([np.ones(alpha.shape[:2] + (3,), np.float32), alpha]), 40, 60)


SEQ = lambda a, b, f: [f.format(n) for n in range(a, b + 1)]


def timer_day():
    save("timer-day", paint("timer-day-0", DAY), 74)
    series("timer-day", "timer-day-0", SEQ(1, 25, "timer-day-{}"), DAY)


def timer_night():
    ink = "#0c1a36"
    save("timer-night", paint("timer-night-out", NIGHT, ink), 70)
    glow("timer-night-glow", "timer-night-out", "timer-night-big", NIGHT, ink)
    glow("timer-night-glow-2", "timer-night-big", "timer-night-0", NIGHT, ink)
    series("timer-night", "timer-night-0", SEQ(1, 25, "timer-night-{}"), NIGHT, ink)


def wall():
    save("wall", paint("wall", DAY), 60)
    save("ground", paint("ground", DAY), 68)
    shape("lime", raw("lime")[..., 3:])
    save("door", paint("door-0", DAY), 72)
    series("door", "door-0", SEQ(1, 100, "door-{}"), DAY, q=70)


def bikes():
    save("bikes", np.concatenate([paint(f"bike-{i}", DAY) for i in range(5)], 1), 74)
    k, parts, kinds = META["bike-0"]["k"], [], {}
    for kind in range(4):
        before = [raw(f"bunch-{kind}-0-{c}") for c in ("black", "white")]
        for n in range(1, 11):
            now = [raw(f"bunch-{kind}-{n}-{c}") for c in ("black", "white")]
            m = np.maximum(changed(before[0], now[0]), changed(before[1], now[1]))
            x0, y0, x1, y1 = boxof(m)
            over, solid = dyed(*[a[y0:y1, x0:x1] for a in now])
            parts.append(((x0, y0), over, m[y0:y1, x0:x1, None] * solid))
            before = now
    (over, form), steps["bunch"] = pack(parts, k, 900)
    save("bunch", over, 66)
    shape("bunch-shape", form)


def lilies():
    save("water", paint("deep", NIGHT, "#0a1833"), 58)
    s, m = paint("shore", NIGHT), META["shore"]
    land = np.array([0x20, 0x2E, 0x4E], np.float32) / 255  # it ends in the colour of the page
    s[..., :3] = land + (s[..., :3] - land) * np.clip(s[..., 3:] * 4 - 0.4, 0, 1)
    cut = lambda x0, y0, x1, y1: s[int((y0 - m["y"]) * m["k"]) : int((y1 - m["y"]) * m["k"]), int((x0 - m["x"]) * m["k"]) : int((x1 - m["x"]) * m["k"])]
    save("shore-side", cut(684, -700, 860, 610), 70)
    save("shore-foot", cut(-420, 456, 684, 630), 70)
    save("pond", paint("pond", NIGHT), 72)
    save("bloom", paint("bloom", NIGHT), 72)
    save("crews", np.concatenate([paint(f"crew-{i}", NIGHT) for i in range(5)], 1), 72)
    save("berths", np.concatenate([paint(f"berth-{i}", NIGHT) for i in range(5)], 1), 72)
    over, form = dyed(raw("lilies-black"), raw("lilies-white"))
    save("lilies", over, 66)
    shape("lilies-shape", form)


def focus():
    for t, dry in (("day", DAY), ("night", NIGHT)):
        save(f"pass-{t}", paint(f"pass-{t}", dry), 70)
        save(f"riders-{t}", np.concatenate([paint(f"rider-{i}-{t}", dry) for i in range(5)], 1), 78)
    save("beam", paint("beam", 0), 60)


def inbox():
    save("field", paint("field", DAY), 64)
    save("bay", paint("bay", NIGHT), 64)
    save("buckets", np.concatenate([paint(f"bucket-{i}", DAY) for i in range(3)], 1), 74)
    save("boats", np.concatenate([paint(f"boat-{i}", NIGHT) for i in range(3)], 0), 62)


def frame():
    save("today-day", paint("today-day-0", DAY, "#0f4059"), 74)
    series("today-day", "today-day-0", SEQ(1, 8, "today-day-{}"), DAY, "#0f4059", 420)
    save("today-night", paint("today-night-out", NIGHT, "#0a1833"), 74)
    glow("today-night-glow", "today-night-out", "today-night-0", NIGHT, "#0a1833")
    series("today-night", "today-night-0", SEQ(1, 8, "today-night-{}"), NIGHT, "#0a1833", 420)
    for t, dry, sea, page in (("day", DAY, "#0f4059", "#f8f5ea"), ("night", NIGHT, "#0a1833", "#202e4e")):
        save(f"menu-{t}", paint(f"menu-{t}", dry, sea), 55)
        save(f"page-{t}", paint(f"page-{t}", 0.1, page), 55)
        save(f"corner-{t}", paint(f"corner-{t}", 0.1), 66)


PARTS = {f.__name__: f for f in (timer_day, timer_night, wall, bikes, lilies, focus, inbox, frame)}


def make(name):
    PARTS[name]()
    return steps, sizes


if __name__ == "__main__":
    NUMBERS = os.path.join(HERE, "../../src/lib/vietnam.json")
    out = json.load(open(NUMBERS)) if os.path.exists(NUMBERS) else {"steps": {}, "glow": {}}
    with ProcessPoolExecutor(4) as pool:
        for s, g in pool.map(make, sys.argv[1:] or PARTS):
            out["steps"].update(s)
            out["glow"].update(g)
    json.dump({k: dict(sorted(v.items())) for k, v in out.items()}, open(NUMBERS, "w"), separators=(",", ":"))
    files = sorted(os.listdir(OUT))
    for f in files:
        print(f"{os.path.getsize(f'{OUT}/{f}') / 1024:7.0f} KB  {f}")
    print(f"{sum(os.path.getsize(f'{OUT}/{f}') for f in files) / 1024:7.0f} KB  in all")
