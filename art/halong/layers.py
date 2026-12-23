"""Every picture of the Ha Long Bay skin, cut into the layers the app puts together. `python3 layers.py 'boat*'` draws some, without a name all."""
import fnmatch
import math
import sys
from multiprocessing import Pool
import numpy as np
from kit import *
import rocks

OUT = '../../src/assets/halong/'
HZ = 684  # the horizon of the large scene, which is 1440 wide like the window it was designed for


# ------------------------------------------------ the scenes

def trong_mai(s, x0, base, k, hz, right=True, chip=5.2, lw=None):
    """the two rocks with their dark foot and what the water shows of them"""
    T, q = lambda x, y: (x0 + (x - 42) * k, base - (786 - y) * k), k / .405
    lw = q ** .8 if lw is None else lw
    s.reflect(T(60, 0)[0], T(590, 0)[0], base - 5 * q, 56 * q, '#123f3f', 210)
    if right:
        s.reflect(T(870, 0)[0], T(1140, 0)[0], base - 2 * q, 54 * q, '#123f3f', 211)
        rock(s, [(540, 790), (560, 765), (620, 748), (680, 752), (725, 772), (770, 750), (805, 770), (820, 790)], T, k, [], [], [(540, 775), (820, 775), (820, 795), (540, 795)], 45, lambda l, h: .1, chip, q)
    rock(s, rocks.LEFT, T, k, rocks.LEFT_CRACKS, rocks.LEFT_SCRUB, rocks.LEFT_FOOT, 21, lambda l, h: .62 * (l - .62) + .30 * (h > .70) * (h < .8), chip, lw)
    if right:
        rock(s, rocks.RIGHT, T, k, rocks.RIGHT_CRACKS, rocks.RIGHT_SCRUB, rocks.RIGHT_FOOT, 33, lambda l, h: .8 * (l - .55) + .10, chip, lw)


def coast(s):
    s.reflect(968, 1104, HZ, 50, '#1a5450', 201)
    s.reflect(1185, 1440, HZ, 34, '#7a3a24', 202, .6)
    hill(s, [(1180, 684), (1196, 560), (1216, 470), (1240, 420), (1276, 392), (1318, 396), (1352, 430), (1392, 452), (1440, 440), (1440, 684)], HZ + 1, '#9c4424', 105, '#cf8a45', '#6e2c1a')
    hill(s, [(860, 684), (874, 656), (892, 630), (918, 614), (942, 624), (960, 650), (985, 684)], HZ + 1, '#b9773a', 104, '#dba75c', '#8f5729')
    hill(s, [(968, 684), (975, 612), (990, 540), (1006, 498), (1030, 470), (1062, 476), (1080, 510), (1094, 560), (1104, 684)], HZ + 1, '#2f6b5c', 106, '#c9a254', '#1d4d40')
    trong_mai(s, 948, 792, .405, HZ, lw=1)


def coast_sky(s):
    sun(s, 1150, 318, 42 if s.night else 50)
    for c in ((1290, 352, 190, 26, 1), (1050, 272, 130, 15, 2), (1385, 214, 120, 17, 5)):
        cloud(s, *c)
    flakes(s, 31, 120, (985, 60, 1436, 560), lambda x, y: not (y > 430 and x < 1090) and math.hypot(x - 1150, y - 318) > 54 and not (x > 1200 and y > 400))


def shore(s):
    """what lies far off on the left"""
    for x, w, h, seed in ((330, 260, 0, 101), (700, 100, 0, 103), (208, 92, 0, 102)):
        pts = {101: [(330, 684), (352, 668), (384, 655), (420, 657), (446, 672), (470, 664), (492, 650), (530, 646), (556, 660), (590, 684)],
               103: [(700, 684), (716, 650), (742, 640), (766, 652), (780, 672), (800, 684)], 102: [(208, 684), (208, 652), (236, 646), (262, 660), (300, 684)]}[seed]
        hill(s, pts, HZ + 1, '#bf8a44', seed)


def focus_coast(s):
    hz = 748
    tower(s, 1010, 90, 74, hz, '#b9773a', 511, '#dba75c', '#8f5729')
    tower(s, 1290, 170, 104, hz, '#9c4424', 512, '#cf8a45', '#6e2c1a')
    tower(s, 1116, 74, 88, hz, '#2f6b5c', 513, '#c9a254', '#1d4d40')
    trong_mai(s, 1140, 792, .205, hz, chip=3.6)


def inbox_coast(s):
    hz = 664
    tower(s, 850, 110, 96, hz, '#b9773a', 521, '#dba75c', '#8f5729')
    tower(s, 1190, 300, 330, hz, '#9c4424', 522, '#cf8a45', '#6e2c1a')
    tower(s, 940, 126, 236, hz, '#2f6b5c', 523, '#c9a254', '#1d4d40')
    trong_mai(s, 920, 802, .43, hz)


def inbox_sky(s):
    sun(s, 742, 366, 56)
    cloud(s, 850, 404, 160, 20, 1)
    cloud(s, 650, 324, 110, 13, 6)
    moonlight(s, 742, 664, 62, 240)


def timer_coast(s):
    hz = 676
    tower(s, 640, 250, 400, hz, '#9c4424', 532, '#cf8a45', '#6e2c1a')
    trong_mai(s, 640, 770, .40, hz, right=False)


def timer_sky(s):
    hz = 676
    sun(s, 300, 212, 42)
    cloud(s, 330, 250, 120, 18, 1)
    tower(s, 226, 96, 150, hz, '#2f6b5c', 533, '#c9a254', '#1d4d40')
    moonlight(s, 300, hz, 44, 200)


def heading(s):
    """the small view beside the title of a screen"""
    hz = 40
    for x, w, h, c in ((4, 54, 20, '#bf8a44'), (44, 40, 31, '#9c4424'), (76, 30, 24, '#2f6b5c'), (176, 44, 22, '#bf8a44'), (210, 36, 34, '#2f6b5c'), (238, 48, 26, '#9c4424')):
        tower(s, x, w, h, hz, c, int(x) + 7)
    s.line([(0, hz + 1.5), (290, hz + 1.5)], 2.4, '#2b7f77', 3, ends=.3)
    for x, w in ((20, 90), (150, 120)):
        s.line([(x, hz + 4), (x + w, hz + 4)], 1.4, '#2b7f77', x + 3, ends=.3)
    boat(s, 128, 41, .15, 811, dyed='#e04f31' if s.night else '#c23a1c')
    boat(s, 158, 40, .11, 812, dyed='#a86cb3' if s.night else '#7b3f78')


# ------------------------------------------------ the boats

"""A boat is measured from the water line below its mast, u to the right and v down. src/lib/halong.ts knows the same
curves, to dye a sail up to a percentage: redraw one and the other has to follow."""
BOAT = (-104, -245, 106, 95)
FORE, MAIN = (-52, -3, .60), (6, -5, 1)
# seed, lean, length of the hull, has a second sail: no two look alike
CUTS = [(401, .02, 1., True), (414, -.01, 1.05, True), (427, .01, .95, True), (440, .03, 1., False), (453, -.01, 1.04, True), (466, .02, .96, True)]
LARGE = (744, 0., 1., True)


def boat(s, x, y, k, seed, two=True, lean=0., hull=1., n=8, tidy=1, dyed=None, part='all'):
    """`dyed`: the whole boat in one colour. Without it, `part` is one of the layers the app dyes itself:
    plain, dye (what the dye does to the cloth), main and fore (the shapes of the sails), water (the reflection of the sails)"""
    K = lambda u, v: (x + u * k + lean * -v * k, y + v * k)
    steep, all_of_it, bare = 5 * max(1, k * 2.2), dyed is not None, dyed is not None or part == 'plain'
    if bare:
        s.reflect(x - 80 * k * hull, x + 76 * k * hull, y + 8 * k, 40 * k, '#123f3f', seed + 1, .85)
    if all_of_it or part == 'water':
        s.reflect(x - 26 * k, x + 62 * k, y + 18 * k, 72 * k, dyed or '#ffffff', seed + 2, .85)

    keel = [K(-92 * hull, -25), K(-70 * hull, -14), K(-20 * hull, -8), K(40 * hull, -9), K(94 * hull, -22), K(86 * hull, -4), K(66 * hull, 13), K(44 * hull, 17), K(-52 * hull, 17), K(-76 * hull, 8)]

    def outline(ox, oy, z, sd):
        r = np.random.default_rng(sd)
        t = np.concatenate([[0], np.sort((np.arange(1, n) + r.uniform(-.12, .12, n - 1) * tidy) / n), [1]])
        luff = lambda v: K(ox + (-22 + 17 * v) * z, oy - (16 + 130 * v) * z)
        leech = lambda v: K(ox + (66 + 30 * math.sin(math.pi * min(1, .10 + v * .82)) - 58 * v ** 2.3) * z, oy - (14 + 214 * v - 20 * v * v) * z)
        edge = []
        for a, b in zip(t, t[1:]):
            A, B = leech(a), leech(b)
            dx = 6 * z * k * r.uniform(.7, 1.2)
            edge += [A, ((A[0] * .6 + B[0] * .4) - dx, A[1] * .6 + B[1] * .4), ((A[0] * .2 + B[0] * .8) - dx * .5, A[1] * .2 + B[1] * .8)]
        return [luff(0)] + edge + [leech(1), luff(1)], t, luff, leech, r

    def sail(ox, oy, z, sd):
        out, t, luff, leech, r = outline(ox, oy, z, sd)
        b = s.around(out)
        X, Y = s.at(b)
        m = s.poly(out, b, .9, 6, sd, .7)
        across, gold = (X - out[0][0]) / (90 * k * z) - .5, bool(all_of_it or part == 'dye')
        folds = lambda seed, at: st(fb((X + .5 * Y) / (24 * k * z), (Y + .34 * X) / (16 * k * z), seed, 3) - at + .4 * across, steep)
        if bare:
            s.line([K(ox + 10 * z, oy + 4), K(ox + 15 * z, oy - 110 * z), K(ox + 17 * z, oy - 229 * z)], 4.4 * z * k, MAST, sd + 1)
            s.put(m, CLOTH, b)
            s.put(m * folds(sd + 3, .14), '#ddbd7c', b)
        if gold:
            if all_of_it:
                s.put(m, dyed, b)
            s.put(m * folds(sd + 6, .12), '#000000', b, .28)
            veins = rubbed(X + .4 * Y, Y + .3 * X, 44 * k * z, 26 * k * z, sd + 8, 3)
            s.put(m * st(.10 - veins, 9 * steep / 5) * (fb(X / 18, Y / 18, sd + 9, 2) > (.05 if k < 1.5 else .16)), GOLD, b, .85)
        for i, v in enumerate(t):
            A, B, rim = luff(v), leech(v), i in (0, n)
            mid = ((A[0] + B[0]) / 2, (A[1] + B[1]) / 2 + 1.6 * k * z * r.uniform(-.4, 1))
            s.line([(A[0] - 3 * k, A[1] + .5), mid, (B[0] + 2.5 * k, B[1])], (3.4 if rim else 2.1) * k ** .6 * z ** .5, GOLD if gold and not rim else THEN, sd + 20 + i, ends=.7)
        s.put(m * st(.68 - s.blur(m, 1.1), 12), THEN, b)

    def shape(sd, what, over=()):
        """a sail alone, without what stands in front of it"""
        out = outline(*what, sd)[0]
        b = s.box(s.x0, s.y0, s.x1, s.y1)
        m = s.poly(out, b, .9, 6, sd, .7) * (1 - s.poly(keel, b, 1, 6, seed + 4, .7))
        for other, osd in over:
            m = m * (1 - s.poly(outline(*other, osd)[0], b, .9, 6, osd, .7))
        s.put(m, '#ffffff', b)

    if part == 'main' and not all_of_it:
        return shape(seed * 3 + 2, MAIN)
    if part == 'fore' and not all_of_it:
        return shape(seed * 3 + 1, FORE, [(MAIN, seed * 3 + 2)]) if two else None
    if part == 'water' and not all_of_it:
        return None
    if two:
        sail(*FORE, seed * 3 + 1)
    sail(*MAIN, seed * 3 + 2)
    if not bare:
        return None
    b = s.around(keel)
    X, Y = s.at(b)
    m = s.poly(keel, b, 1, 6, seed + 4, .7)
    s.put(m, '#5a2718', b)
    s.put(m * st((Y - y) / (12 * k) + .4 * fb(X / 20, Y / 4, seed + 5, 3) - .2, 6), THEN, b)
    s.line([K(-91 * hull, -24), K(-66 * hull, -11), K(-18 * hull, -5), K(40 * hull, -6), K(93 * hull, -21)], 3.2 * k, GOLD, seed + 6, ends=.6)
    s.line([K(-80 * hull, -6), K(-40 * hull, 6), K(40 * hull, 6), K(80 * hull, -5)], 1.5 * k ** .5, '#c98a3c', seed + 7)
    if all_of_it:
        s.line([K(23, -233), K(40, -229), K(60, -236)], 7 * k, SON, seed + 9, ends=.3)


def afloat(cut, k, part, **how):
    seed, lean, hull, two = cut
    return lambda s: boat(s, 0, 0, k, seed, two, lean, hull, part=part, **how)


# ------------------------------------------------ the sail at the foot of the menu, a panel for every quarter of the day

def today(dye):
    def draw(s):
        luff = lambda v: (48 + 12 * v, 214 - 150 * v)
        leech = lambda v: (150 + 26 * math.sin(math.pi * (.12 + v * .75)) - 46 * v ** 2.2, 206 - 190 * v + 12 * v * v)
        edge = [luff(0)]
        for i in range(4):
            A, B = leech(i / 4), leech((i + 1) / 4)
            edge += [A, ((A[0] + B[0]) / 2 - 9, (A[1] + B[1]) / 2)]
        b = s.box(20, 0, 206, 232)
        X, Y = s.at(b)
        m = s.poly(edge + [leech(1), luff(1)], b, 1, 6, 4, .8)
        if dye:
            s.put(m, SON, b)
            s.put(m * st(.13 - rubbed(X, Y, 70, 40, 9, 3), 9), GOLD, b, .8)
        else:
            s.line([(92, 222), (98, 120), (101, 14)], 5, '#9c6b34', 3)
            s.put(m, '#3a231b', b)
        for i in range(5):
            A, B = luff(i / 4), leech(i / 4)
            s.line([(A[0] - 4, A[1]), ((A[0] + B[0]) / 2, (A[1] + B[1]) / 2 + 2), (B[0] + 4, B[1])], 4 if i in (0, 4) else 2.6, GOLD, 20 + i, ends=.7)
    return draw


def pennant(s):
    s.line([(2, 9), (19, 13), (39, 6)], 7, SON, 410, ends=.3)


# ------------------------------------------------ name: (draws it, region, pixels per unit, times, has a clear ground, quality)

BOTH, ONCE = ('day', 'night'), ('',)
LAYERS = {
    'ground': (ground, (0, 0, 1440, 984), 1, BOTH, False, 72),
    'haze': (lambda s: haze(s, HZ), (0, 440, 1440, HZ), 1, BOTH, True, 72),
    'sea': (lambda s: sea(s, HZ), (0, HZ, 1440, 984), 2, BOTH, False, 68),
    'shore': (shore, (200, 630, 850, 740), 2, BOTH, True, 78),
    'coast': (coast, (840, 380, 1440, 860), 2, BOTH, True, 74),
    'coast-sky': (coast_sky, (900, 60, 1440, 570), 2, BOTH, True, 76),
    'focus-coast': (focus_coast, (990, 630, 1440, 820), 2, BOTH, True, 76),
    'inbox-coast': (inbox_coast, (836, 320, 1440, 870), 2, BOTH, True, 74),
    'inbox-sky': (inbox_sky, (500, 290, 1090, 910), 2, BOTH, True, 76),
    'timer-coast': (timer_coast, (620, 260, 844, 830), 2, BOTH, True, 76),
    'timer-sky': (timer_sky, (208, 160, 520, 880), 2, BOTH, True, 76),
    'heading': (heading, (0, 0, 290, 46), 2, BOTH, True, 84),
    'today-plain': (today(False), (18, 0, 206, 232), 2, ONCE, True, 82),
    'today-dyed': (today(True), (18, 0, 206, 232), 2, ONCE, True, 82),
    'pennant': (pennant, (0, 0, 42, 18), 2, ONCE, True, 86),
}
for no, cut in enumerate(CUTS):
    for part, times in (('plain', BOTH), ('dye', ONCE), ('main', ONCE), ('fore', ONCE), ('water', ONCE)):
        if part != 'fore' or cut[3]:
            LAYERS[f'boat-{no}-{part}'] = (afloat(cut, 1, part), BOAT, 2, times, True, 80)
for part, times in (('plain', BOTH), ('dye', ONCE), ('main', ONCE), ('fore', ONCE), ('water', ONCE)):
    LAYERS[f'boat-large-{part}'] = (afloat(LARGE, 2.62, part, n=4, tidy=0), tuple(v * 2.62 for v in BOAT), 1.5, times, True, 76)


def save(job):
    name, time = job
    draw, region, z, _, clear, quality = LAYERS[name]
    im = (cut_out if clear else whole)(draw, region, z, time == 'night')
    im.save(f'{OUT}{name}{"-" + time if time else ""}.webp', quality=quality, method=6, alpha_quality=80)


if __name__ == '__main__':
    asked = sys.argv[1:] or ['*']
    with Pool(4) as pool:
        pool.map(save, [(n, t) for n, v in LAYERS.items() for t in v[3] if any(fnmatch.fnmatch(n, a) for a in asked)], chunksize=1)
