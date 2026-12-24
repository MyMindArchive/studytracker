"""Every picture of the Vietnam skin, cut into the layers the app puts together, and written to src/assets/vietnam."""

import fnmatch
import math
import os
import sys
from multiprocessing import Pool

import cv2
import numpy as np

import thread
from things import (
    DARK,
    GOLD,
    Print,
    buffalo,
    carp,
    cloud,
    curve,
    dragon,
    fb,
    fill,
    hat,
    lantern,
    leaf,
    lotus,
    pagoda,
    palm,
    person,
    petal,
    rgb,
    rubbed,
    sampan,
    sea,
    shop,
    st,
    stem,
    stilts,
    sun,
    tower,
    vn,
)

OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', 'src', 'assets', 'vietnam', '')

# The workshop next door mixes its inks for lacquer. These are the threads for them, by day ...
SILKS = {
    '#2b7f77': '#5fb9b4',
    '#226a66': '#3f9fa0',
    '#46a08f': '#8fd2c8',
    '#8fcbb2': '#e2f4ea',
    '#123f3f': '#2b7a80',
    '#1a5450': '#2b7a80',
    '#1d4d40': '#17705c',
    '#2f7552': '#2f9a78',
    '#1a4a44': '#2b7a80',
    '#bf8a44': '#cfe3dc',
    '#b9773a': '#e0906a',
    '#dba75c': '#f7c58f',
    '#8f5729': '#b8604a',
    '#9c4424': '#d77a8c',
    '#cf8a45': '#f3b3b0',
    '#6e2c1a': '#b85273',
    '#3f5a34': '#5aa56a',
    '#cf9a48': '#e6c6d6',
    '#fbf0cf': '#cfe6ee',
    '#dcb468': '#e6c6d6',
    '#fbf0ce': '#f9bd8f',
    '#c98f3f': '#f7a48a',
    '#7a3a24': '#a8523a',
    '#1c1210': DARK,
    '#4a2a1c': '#8a5a4a',
    '#2f5a34': '#3f8f5a',
    '#a4660e': '#d98a2a',
}
# ... and in the old town at night, where every window is lit
LAMPLIT = {
    '#226a66': '#1b3a70',
    '#2b7f77': '#264f8c',
    '#bf8a44': '#2f3566',
    '#54382a': '#4a4a86',
    '#7a3a24': '#7a3a5c',
    '#dba75c': '#c98aa0',
    '#3c1a12': '#3d1f45',
    '#1c1210': '#15122c',
    DARK: '#15122c',
    '#123f3f': '#122750',
    '#2f6b5c': '#2f8a82',
    '#dcb468': '#e2b85f',
    '#8c5023': '#8a4a4a',
    '#573020': '#3a3a70',
    '#3a1f17': '#2a2a58',
    '#8f5729': '#7a4a6a',
    '#5a2718': '#8a5a4a',
    '#e0a22e': '#d9942e',
    '#d98f2b': '#c9744a',
    '#c98422': '#b85a5a',
    '#e8b04a': '#e6ab45',
    '#fbf0ce': '#e9bd5c',
    '#c98f3f': '#f3d58c',
}
PAGODA = {'#7a3a24': '#8a3f34', '#e2b85f': '#eec060', '#dba75c': '#f0b48a', '#3c1a12': '#5a2430', '#dcb468': '#f0c79a', '#8c5023': '#a8523a'}


PAGODA_LIT = {
    **PAGODA,
    '#7a3a24': '#6d3a5e',
    '#dba75c': '#a8708c',
    '#3c1a12': '#3a1f45',
    '#b9b3c4': '#6f6ca6',
    '#d8d3de': '#9a97cc',
    '#7d7690': '#4a4784',
    '#4a4460': '#2a2858',
    '#c0573a': '#b0563f',
    '#9a4030': '#8a4048',
    '#d98a4a': '#c97a45',
    '#8a3f34': '#7a3a4c',
    '#a8523a': '#9a4a45',
    '#f6d9a0': '#f7c552',
    '#4a1f2a': '#d9782e',
    DARK: '#15122c',
}


def moonlit(im):
    """The same scene at night: darker, bluer, and what was white keeps the most light."""
    return (im / 255) ** 1.45 * np.array([92, 104, 150], np.float32) + np.array([20, 22, 56], np.float32)


class Dusk(dict):
    """Every ink by moonlight, except the ones that shine themselves."""

    def __init__(self, inks, **own):
        super().__init__(inks)
        self.own = {'#' + k[1:]: v for k, v in own.items()}

    def get(self, c, _=None):
        own = self.own.get(c)
        return own or '#%02x%02x%02x' % tuple(int(v) for v in moonlit(rgb(super().get(c, c))))


MOON = dict(_f7a48a='#d99a2e', _f9bd8f='#f7d774', _fbf0ce='#f7d774', _c98f3f='#d99a2e')


# ------------------------------------------------ the dashboard: a pond with a lotus for every project

SHORE, FOOT = 690, 834


def hills(s):
    for x, w, h, c in (
        (-60, 420, 44, '#cfe3dc'),
        (240, 380, 58, '#bcd9d4'),
        (520, 400, 40, '#cfe3dc'),
        (1000, 440, 50, '#bcd9d4'),
        (770, 380, 34, '#cfe3dc'),
        (1330, 380, 40, '#cfe3dc'),
    ):
        tower(s, x, w, h, SHORE + 2, c, x + 91, jitter=0.07)


def pond(s):
    d = np.clip((s.y - 688) / 146, 0, 1)[..., None]
    w = fb(s.x / 90, s.y / 5, 70, 3)
    s.im[:] = rgb('#a9dcd6') * (1 - d) + rgb('#3f9fa0') * d
    s.put(st(w - 0.10, 5), '#d9f0e6', o=0.75)
    s.put(st(-w - 0.16, 5), '#2f8c92', o=0.6)


def sky(s):
    for g, c in ((62, '#f7a48a'), (47, '#f9bd8f')):
        fill(s, [(1150 + g * math.cos(t), 96 + g * math.sin(t)) for t in np.linspace(0, 6.2, 40)], c, g, 0.4, 0.5)
    for a, c, l in ((1060, 60, 120), (880, 118, 90), (1130, 142, 100)):
        for i, (dy, q) in enumerate(((0, 1), (9, 0.62), (-9, 0.5))):
            s.line(
                curve([(a - l * q, c + dy), (a - l * q * 0.3, c + dy - 4), (a + l * q * 0.3, c + dy + 3), (a + l * q, c + dy - 1)]),
                7 - i,
                '#cfe6ee' if i else '#e6c6d6',
                a + i,
                ends=0.15,
            )
    for a, c, q in ((800, 214, 1.0), (842, 190, 0.8), (766, 246, 0.7)):
        egret(s, a, c, q)


def egret(s, a, c, q=1.0):
    for g, up, tip, sd in ((-1, 9, 24, 0), (1, 14, 22, 1)):
        s.line(curve([(a + g * tip * q, c - up * q), (a + g * 9 * q, c - 13 * q), (a, c)]), 5 * q, '#ffffff', a + sd, ends=0.1)
        s.line(curve([(a + g * tip * q, c - (up + 2) * q), (a + g * 9 * q, c - 15 * q), (a, c - 2)]), 1.3, '#6d8aa0', a + sd + 2)
    s.line([(a, c), (a - 14 * q, c + 5 * q)], 3 * q, '#ffffff', a + 4)
    s.line([(a - 14 * q, c + 5 * q), (a - 20 * q, c + 6 * q)], 1.8, '#e8a92e', a + 5)
    s.line([(a + 2, c), (a + 18 * q, c + 5 * q)], 1.6, '#4a4460', a + 6)


def parapet(s):
    fill(s, [(792, 694), (1240, 690), (1240, 716), (792, 712)], '#d8cfc4', 5, 0.8, 0.5, lw=1.4, line='#6d5f66')
    for i in range(23):
        s.line([(800 + i * 20, 694), (800 + i * 20, 712)], 1.6, '#a39aa6', i, ends=1)
    s.line([(790, 692), (1240, 688)], 4.4, '#2a8a78', 6, ends=1)
    s.reflect(940, 1060, 716, 60, '#8a6a8a', 8, 0.7)


def leaves(s):
    for x, y, r, e, t in (
        (60, 742, 56, -0.05, 1),
        (300, 736, 50, 0.04, 0),
        (520, 744, 54, -0.03, 1),
        (742, 738, 46, 0.05, 2),
        (960, 746, 52, 0, 1),
        (1190, 742, 48, 0.03, 0),
        (1370, 740, 50, -0.03, 1),
    ):
        leaf(s, x, y, r, r * 0.27, x, e, t)
    for x, y, r, e, t in (
        (158, 690, 40, -0.18, 0),
        (262, 672, 36, 0.22, 2),
        (398, 664, 38, 0.16, 1),
        (566, 690, 44, -0.14, 0),
        (642, 640, 34, 0.2, 1),
        (826, 676, 40, -0.16, 2),
        (1068, 700, 36, 0.12, 0),
        (24, 660, 38, 0.14, 1),
        (1290, 668, 38, -0.15, 0),
        (1410, 690, 34, 0.1, 2),
    ):
        stem(s, [(x + 6, 788), (x - 3, (y + 780) / 2), (x, y + 3)], 4, x)
        leaf(s, x, y, r, r * 0.40, x + 1, e, t)


def front(s):
    for x, y, r, e, t in (
        (10, 800, 78, 0, 0),
        (190, 806, 70, 0.02, 1),
        (322, 810, 60, -0.02, 2),
        (452, 800, 74, 0.02, 0),
        (612, 810, 66, 0, 1),
        (786, 802, 78, -0.02, 0),
        (902, 812, 52, 0.02, 2),
        (1040, 802, 72, 0, 1),
        (1206, 806, 70, 0, 0),
        (1330, 810, 62, 0.02, 2),
        (1430, 802, 60, 0, 1),
    ):
        leaf(s, x, y, r, r * 0.28, x + 5, e, t)


def dragonfly(s):
    x, y = 24, 20
    for g in (-1, 1):
        for a in (0.25, -0.25):
            fill(
                s, curve([(x, y), (x + g * 13, y - 9 + a * 24), (x + g * 21, y - 8 + a * 34), (x + g * 12, y - 3 + a * 26), (x, y)]), '#bfe3ec', 5, 0.2, 0.4, lw=0.9, line='#4a7f96'
            )
    s.line([(x - 1, y - 7), (x + 3, y + 18)], 3.4, '#c2366b', 7, ends=0.4)


LOTUS, OPEN = (-70, -74, 70, 22), (0.15, 0.42, 0.64, 0.88, 1.0)


def flower(o):
    def draw(s, way):
        # the pale foot of a petal is silk white whatever the project's colour
        lotus(s, 0, 4, 38, o, way, 1000 + int(o * 100) * 7)

    return draw


def leaping(s):
    carp(s, 112, 36, 112, -0.62, '#f0a03a', 100, 0.80)


def risen(s):
    """the carp that got over the gate"""
    dragon(s, [(14, 128), (36, 104), (60, 112), (80, 134), (104, 130), (120, 98), (142, 80), (166, 96), (190, 94), (204, 62), (232, 44)], 1.0, w=10, head=1.05, flip=1)


# ------------------------------------------------ Focus: a terrace for every task, planted as far as it is done

TOPS = (82, 112, 150, 197, 252, 330)


def edge(z, x, j=0, n=3):
    """the rim of a terrace, and of the steps in it"""
    if z > 4:
        return np.full_like(x, 400)
    y0, y1 = TOPS[z], TOPS[z + 1]
    wave = fb(x / 210 + z * 3.1, x * 0 + z + 0.17 * j, 40 + z, 2) + 0.40 * np.sin(x / (96 + 26 * z) + z * 2 + j * 0.34)
    return y0 + (y1 - y0) * (j / n) ** 1.12 + (y1 - y0) * 0.62 * (1 - 0.35 * j / n) * wave


def far(s):
    bare = s.im.copy()
    s.put(st((s.y - 26 + 20 * fb(s.x / 240, s.y / 50, 5, 3)) / 30, 20) * st((edge(0, s.x) + 3 - s.y) * s.z * 0.5, 1), '#e8c883')
    for x, w, h, c, t, v in (
        (-60, 420, 70, '#bf8a44', None, None),
        (250, 380, 84, '#b9773a', '#dba75c', '#8f5729'),
        (560, 460, 66, '#bf8a44', None, None),
        (880, 420, 98, '#9c4424', '#cf8a45', '#6e2c1a'),
        (1230, 420, 74, '#bf8a44', None, None),
    ):
        tower(s, x, w, h, 104, c, 500 + w + x % 7, t, v, 0.06)
    cloud(s, 330, 62, 170, 9, 4)
    cloud(s, 860, 74, 150, 8, 7)
    cloud(s, 1380, 58, 130, 8, 9)
    field = s.y > edge(0, s.x) + 1  # the fields lie in front of the hills, also where they are only pencilled
    s.im[field] = bare[field]


def terrace(z, ripe=True):
    def draw(s, way='#5fa58f'):
        X, Y, k = s.x, s.y, (TOPS[z + 1] - TOPS[z]) / 72
        within = st((edge(z + 1, X) + 1.5 - Y) * s.z * 0.5, 1)
        for j in range(3):
            e = edge(z, X, j)
            m, lip = st((Y - e) * s.z * 0.5, 1) * within, 7 * k + 1.5
            s.put(m, '#4a2a1c')
            s.put(m * st(fb(X / 6, Y / 2.6, 60 + z + j, 3) - 0.05, 6), '#2f5a34')
            s.put(m * st(1 - np.abs(Y - e - 0.6) / 1.5, 2), GOLD)
            crop, row = m * st((Y - e - lip) * s.z * 0.5, 1), 5.2 * k + 1.6
            s.put(crop, way)
            if not ripe:
                continue
            r, g = np.floor((Y - e) / row), ((Y - e) / row) % 1
            ears = vn(X / (1.7 * k + 0.7) + r * 13.7, r * 5.1, 100 + z)
            s.put(crop * st(ears * 0.6 + 0.15 - np.abs(g - 0.45), 6), '#1c1210', o=0.30)
            s.put(crop * st(ears - 0.18 - 1.1 * np.abs(g - 0.30), 6), GOLD, o=0.95)

    return draw


def terraces(s):
    for z in range(5):
        terrace(z, ripe=False)(s)


def stands(n=33, wide=1600):
    """where somebody stands in each terrace: src/lib/vietnam.ts holds these numbers"""
    x = np.linspace(0, wide, n).astype(np.float32)[None]
    return [[min(306, round(float(v))) for v in (edge(z, x, 1) + (TOPS[z + 1] - TOPS[z]) * 0.34)[0]] for z in range(5)]


def farmer(shirt, bent):
    return lambda s: person(s, 26, 58, 52, shirt, bent, 141)


# ------------------------------------------------ the timer: the old town of Hoi An, and four lanterns

QUAY = 548
LANTERNS = ((110, 208, 74, '#c23a1c', 0), (282, 262, 66, '#e07f1f', 3), (452, 196, 72, '#1f7f6c', 0), (620, 226, 62, '#8a4a93', 2))
TALL = (1.7, 2.6, 2.0, 2.2)


def rope(x):
    return 66 + 46 * math.sin(math.pi * min(1, max(0, (x + 30) / 790))) + 7 * math.sin(x / 70)


def garland(s):
    s.line([(x, rope(x)) for x in range(-300, 1030, 9)], 2.6, GOLD, 8, ends=1)


def hung(i, lit):
    x, y, r, c, kind = LANTERNS[i]
    return lambda s: lantern(s, x, y, r, c, lit, kind, 900 + i * 7, True, rope(x))


def hung_in(i):
    x, y, r, _, kind = LANTERNS[i]
    return x - r - 12, rope(x) - 2, x + r + 12, y + r * TALL[kind] / 2 + r * 0.78


def town(s):
    q = QUAY
    for x, w, h in ((-250, 300, 130), (-40, 260, 120), (180, 300, 168), (450, 330, 140), (700, 300, 120)):
        tower(s, x, w, h, q - 60, '#bf8a44', x + 377, jitter=0.08)
    fill(s, [(537 + 27 * math.cos(t), 306 + 27 * math.sin(t)) for t in np.linspace(0, 6.2, 30)], '#fbf0ce', 6, 0.5, 0.5)
    b = s.box(s.x0, q, s.x1, s.y1)
    X, Y = s.at(b)
    s.put(np.ones_like(X), '#226a66', b)
    s.put(st(fb(X / 60, Y / 9, 70, 3) - 0.05, 12), '#2b7f77', b)
    row = (
        (92, 148, '#e0a22e', 2),
        (74, 104, '#d98f2b', 1),
        (104, 166, '#c98422', 2),
        (78, 122, '#e8b04a', 2),
        (92, 98, '#d98f2b', 1),
        (100, 152, '#e0a22e', 2),
        (84, 116, '#c98422', 1),
        (110, 158, '#e0a22e', 2),
    )
    x = -200
    for i in range(13):
        w, h, c, floors = row[(i + 6) % 8]
        shop(s, x, q, w, h, c, 400 + i * 13, floors, 0.40)
        x += w + 2
    inks = ['#c23a1c', '#e2a02f', '#2b7350', '#7b3f78', '#bb3f1b', '#235a8c']
    for r, (y0, dip) in enumerate(((q - 86, 20), (q - 52, 13))):
        sag = lambda x: y0 + dip * math.sin(math.pi * ((x % 242) / 242))
        s.line([(x, sag(x)) for x in range(-200, 930, 11)], 1.2, GOLD, 5 + r, 0.8, ends=1)
        for i, x in enumerate(range(-186 + r * 18, 917, 40)):
            lantern(s, x, sag(x) + 13, 9.5, inks[(i * 2 + r) % 6], 1, (i + r) % 4, 800 + i + r * 40, True)
    fill(s, [(-200, q - 2), (930, q - 3), (930, q + 13), (-200, q + 14)], '#54382a', 3, 1.4, 1)
    s.line([(-200, q - 2), (360, q - 3), (930, q - 2)], 2.6, GOLD, 4, ends=1)
    for i, (x, c) in enumerate(((-120, '#235a8c'), (70, '#7b3f78'), (92, '#235a8c'), (300, '#b5301b'), (452, '#e2a02f'), (640, '#2b7350'), (662, '#7b3f78'), (830, '#b5301b'))):
        person(s, x, q + 3, 38, c, 0, 20 + i)
    r = np.random.default_rng(4)  # the river keeps every light, broken by the ripples
    for i, x in enumerate(range(-186, 917, 27)):
        s.reflect(x - 9, x + 9, q + 14, 60 + 60 * r.random(), ['#e9a93a', '#c23a1c', '#e2b85f', '#2f8a72', '#a86cb3'][i % 5], 300 + i, 0.85)
    s.put(st(0.07 - rubbed(X, Y - q, 150, 11 + (Y - q) * 0.035, 77, 4), 9), '#e2b85f', b, 0.55)
    sampan(s, 170, 742, 250, 9, True, True, '', 1, '#7a3a24', '#b5301b')
    s.line(curve([(72, 722), (62, 690), (50, 664), (34, 660)]), 2.4, '#c08a45', 90, ends=0.6)
    lantern(s, 36, 678, 11, '#c23a1c', 1, 0, 91, True, 661)
    floats = (
        (356, 640, 0.7),
        (430, 668, 0.8),
        (520, 628, 0.6),
        (400, 726, 1.05),
        (498, 752, 1.2),
        (590, 690, 0.9),
        (668, 738, 1.1),
        (610, 794, 1.4),
        (420, 806, 1.45),
        (330, 790, 1.25),
        (690, 640, 0.65),
        (-60, 700, 0.9),
        (-130, 780, 1.3),
        (780, 700, 0.9),
        (850, 790, 1.35),
        (770, 790, 1.2),
    )
    for i, (x, y, z) in enumerate(floats):  # paper flowers with a candle, set adrift for luck
        s.reflect(x - 11 * z, x + 11 * z, y + 5 * z, 34 * z, '#e9a93a', 600 + i, 0.9)
        for g in (-1.15, -0.6, 0, 0.6, 1.15):
            fill(
                s,
                curve([(x, y + 6 * z), (x + g * 13 * z - 3 * z, y - 3 * z), (x + g * 14 * z, y - 10 * z + 4 * abs(g) * z), (x + g * 13 * z + 3 * z, y - z), (x, y + 6 * z)]),
                ['#e2487a', '#e9a93a', '#e0603c', '#f0c766'][i % 4],
                610 + i,
                0.3,
                0.4,
                lw=0.9 * z,
                line='#5c160c',
            )
        fill(s, [(x - 3.4 * z, y - 3 * z), (x, y - 15 * z), (x + 3.4 * z, y - 3 * z), (x, y)], '#fbe6a6', 620 + i, 0.3, 0.4)


# ------------------------------------------------ the inbox: the floating market

BANK = 236


def bank(s):
    h = BANK
    sun(s, 742, 96, 44)
    for x, y, w, t, sd in ((842, 122, 150, 14, 1), (640, 66, 110, 11, 6), (1120, 60, 130, 12, 8), (1440, 90, 120, 12, 3)):
        cloud(s, x, y, w, t, sd)
    for x, w, t in ((0, 300, 36), (330, 330, 28), (700, 380, 40), (1180, 420, 34)):
        tower(s, x, w, t, h, '#bf8a44', x + 31, jitter=0.1)
    fill(s, [(-10, h - 8), (240, h - 10), (560, h - 4), (600, h + 3), (420, h + 9), (-10, h + 13)], '#3f5a34', 4, 3, 1.4)
    fill(s, [(790, h + 2), (860, h - 6), (1232, h - 12), (1610, h - 9), (1610, h + 14), (1232, h + 16), (960, h + 10)], '#3f5a34', 5, 3, 1.4)
    r = np.random.default_rng(12)
    for i, x in enumerate((30, 84, 122, 236, 268, 392, 430, 505, 846, 890, 1010, 1046, 1168, 1204, 1310, 1350, 1480, 1540, 1580)):
        palm(s, x, h - 2, r.uniform(74, 132), r.uniform(-0.16, 0.16), 20 + i)
    for x, w, q in ((146, 78, 1), (308, 70, 2), (924, 76, 3), (1080, 80, 4), (1392, 74, 6)):
        stilts(s, x, h + 8, w, 50 + q)


def river(s):
    sea(s, BANK)
    s.reflect(0, 560, BANK + 10, 22, '#1d4d40', 70, 0.6)
    s.reflect(830, 1600, BANK + 12, 24, '#1d4d40', 71, 0.6)


def loaded(cargo, pole, shirt, sd):
    return lambda s: sampan(s, 0, 0, 300, sd, True, True, cargo, 1, '#7a3a24', shirt, pole)


# ------------------------------------------------ the menu, and the small view beside a title


def day_lotus(s):
    stem(s, [(98, 200), (88, 160), (94, 112)], 6, 3)
    leaf(s, 44, 176, 40, 15, 5, -0.1, 0)
    leaf(s, 150, 184, 36, 13, 6, 0.12, 2)
    lotus(s, 94, 116, 52, 0.75, '#e0558a', 8)


def heading(s):
    b = s.box(0, 34, 290, 46)
    X, Y = s.at(b)
    s.put(st(Y - 36 - 0.8 * np.sin(X / 9), 2), '#8fd2c8', b)
    s.put(st(fb(X / 26, Y / 3, 7, 2) - 0.1, 6) * (Y > 37), '#3f9fa0', b)
    for x, w, t in ((0, 120, 13), (92, 110, 9), (190, 104, 12)):
        tower(s, x, w, t, 37, '#bcd9d4', x + 5, jitter=0.07)
    sampan(s, 78, 39, 62, 61, False, True, '', 1, '#8a4a34', '#c2366b')
    for x, y, r, t in ((150, 40, 15, 0), (196, 42, 17, 1), (240, 40, 15, 2), (274, 42, 14, 0)):
        leaf(s, x, y, r, r * 0.26, x, 0, t)
    for x, y, r, o, c in ((172, 25, 10, 0.42, '#8a56b4'), (218, 20, 11, 0.88, '#e0558a'), (256, 28, 9, 0.15, '#d07c12')):
        stem(s, [(x + 2, 42), (x - 1, (y + 42) / 2), (x, y)], 2, x)
        lotus(s, x, y + 1, r, o, c, x)
    egret(s, 128, 14, 0.5)


# ------------------------------------------------ how a drawing becomes a file


def sheet(draw, region, z, inks=None, time='day', lit=None):
    im, m = thread.sheet(draw, region, z, inks, night=lit is not None)
    if time == 'night' and lit is None:
        im = moonlit(im)
    return im, m


def picture(draw, inks=None, lamps=None):
    """Stitched whole, or up to a share: the app cuts it. `lamps`: the inks of a night with its lights on."""

    def make(region, z, time):
        lit = lamps if time == 'night' else None
        return thread.stitched(*sheet(draw, region, z, inks if lit is None else lit, time, lit))

    return make


def bed(draw, inks=None):
    """Fills its frame, so it needs no silk to shine through."""

    def make(region, z, time):
        im, m = sheet(draw, region, z, inks, time)
        return thread.lay(im, np.ones_like(m), 0)

    return make


def plan(draw, inks=None):
    return lambda region, z, time: thread.drawn(*sheet(draw, region, z, inks))


def way(draw, inks=None):
    """What the thread does to the colour of a project. The app lays the colour under it."""

    def make(region, z, time):
        like, m = sheet(lambda s: draw(s, '#c2508c'), region, z, inks)
        return thread.dyed(like, m, *(sheet(lambda s: draw(s, c), region, z, inks)[0] for c in ('#000000', '#ffffff')))

    return make


def shape(draw, inks=None):
    return lambda region, z, time: thread.shape(*sheet(lambda s: draw(s, '#c2508c'), region, z, inks))


def cloth(day, night=None):
    return lambda region, z, time: thread.silk(region[3], region[2], night if time == 'night' and night else day)


BOTH, ONCE = ('day', 'night'), ('',)
# name: (what makes it, region, pixels to a unit, times, quality)
LAYERS = {
    'silk': (cloth('#fbf1e6', '#1d1d42'), (0, 0, 512, 512), 1, BOTH, 93),
    'silk-menu': (cloth('#0f4f48', '#141431'), (0, 0, 512, 512), 1, BOTH, 93),
    'hills': (picture(hills), (0, 624, 1440, 694), 1.5, BOTH, 66),
    'pond': (bed(pond), (0, 688, 1440, FOOT), 1.5, BOTH, 60),
    'sky': (picture(sky, None, Dusk({}, _ffffff='#c9cdee', **MOON)), (736, 24, 1240, 262), 1.7, BOTH, 70),
    'parapet': (picture(parapet), (784, 682, 1240, 780), 1.6, BOTH, 66),
    'pagoda': (picture(pagoda_at := lambda s: pagoda(s, 1000, 712, 318), PAGODA, PAGODA_LIT), (776, 266, 1224, 716), 1.7, BOTH, 68),
    'pagoda-plan': (plan(pagoda_at, PAGODA), (776, 266, 1224, 716), 1.7, ONCE, 40),
    'leaves': (picture(leaves), (0, 622, 1440, 792), 1.5, BOTH, 64),
    'front': (picture(front), (0, 774, 1440, FOOT), 1.5, BOTH, 62),
    'stem': (picture(lambda s: stem(s, [(16, 330), (6, 180), (14, 60), (12, 2)], 5, 903)), (0, 0, 24, 330), 2, ONCE, 74),
    'boat': (picture(lambda s: sampan(s, 88, 56, 150, 61, False, True, '', 1, '#8a4a34', '#c2366b'), SILKS), (0, 0, 176, 92), 2, ONCE, 74),
    'dragonfly': (picture(dragonfly), (0, -10, 48, 42), 2, ONCE, 78),
    'carp': (picture(leaping), (0, 0, 150, 200), 2, ONCE, 74),
    'dragon': (picture(risen), (0, -10, 280, 160), 2, ONCE, 74),
    'lotus-plan': (plan(lambda s: flower(0.88)(s, '#c2508c')), LOTUS, 2, ONCE, 40),
    'far': (picture(far, SILKS), (0, -4, 1600, 134), 1.5, BOTH, 62),
    'terraces-plan': (plan(terraces, SILKS), (0, 70, 1600, 324), 1.4, ONCE, 40),
    'farmer-0': (picture(farmer('#1f3d52', 0.9)), (0, 0, 60, 66), 2, ONCE, 76),
    'farmer-1': (picture(farmer('#8a3f34', 0.75)), (0, 0, 60, 66), 2, ONCE, 76),
    'buffalo': (picture(lambda s: (buffalo(s, 62, 92, 86, 5, -1), person(s, 68, 60, 40, '#b5301b', 0, 8, legs=False))), (0, 0, 124, 98), 2, ONCE, 74),
    'town': (picture(town, SILKS, LAMPLIT), (-190, 262, 917, 836), 1.4, BOTH, 58),
    'garland': (picture(garland), (-300, 52, 1027, 128), 1.4, ONCE, 60),
    'bank': (picture(bank, SILKS, Dusk(SILKS, **MOON)), (0, 24, 1600, 256), 1.4, BOTH, 62),
    'river': (bed(river, SILKS), (0, BANK, 1600, 675), 1.2, BOTH, 54),
    'sampan-0': (picture(loaded('egg', False, '#b5301b', 161), SILKS), (-172, -104, 172, 62), 1.7, ONCE, 68),
    'sampan-1': (picture(loaded('pumpkin', True, '#235a8c', 151), SILKS), (-172, -240, 172, 62), 1.7, ONCE, 68),
    'sampan-2': (picture(loaded('melon', True, '#7b3f78', 141), SILKS), (-172, -240, 172, 62), 1.7, ONCE, 68),
    'today': (picture(day_lotus), (0, 26, 188, 200), 2, ONCE, 78),
    'today-plan': (plan(day_lotus), (0, 26, 188, 200), 2, ONCE, 40),
    'heading': (picture(heading), (0, 0, 290, 46), 2, BOTH, 78),
}
for no, o in enumerate(OPEN):
    LAYERS[f'lotus-{no}-way'] = (way(flower(o)), LOTUS, 2, ONCE, 74)
    LAYERS[f'lotus-{no}-shape'] = (shape(flower(o)), LOTUS, 2, ONCE, 60)
for z in range(5):
    band = (0, TOPS[z] - 22 - 4 * z, 1600, min(324, TOPS[z + 1] + 26 + 5 * z))
    LAYERS[f'terrace-{z}-way'] = (way(terrace(z), SILKS), band, 1.4, ONCE, 56)
    LAYERS[f'terrace-{z}-shape'] = (shape(terrace(z), SILKS), band, 1, ONCE, 40)
for i in range(4):
    LAYERS[f'lantern-{i}'] = (picture(hung(i, 1.0)), hung_in(i), 2, ONCE, 72)
    LAYERS[f'lantern-{i}-plan'] = (plan(hung(i, 0)), hung_in(i), 2, ONCE, 40)


def save(job):
    name, time = job
    make, region, z, _, quality = LAYERS[name]
    thread.save(make(region, z, time or 'day'), f'{OUT}{name}{"-" + time if time else ""}.webp', quality)
    return name


if __name__ == '__main__':
    cv2.setNumThreads(1)
    asked = sys.argv[1:] or ['*']
    if asked == ['numbers']:
        print('STANDS', stands())
        print('LANTERNS', [[round(v) for v in hung_in(i)] + [round(y - r * TALL[k] / 2), round(y + r * TALL[k] / 2)] for i, (_, y, r, _, k) in enumerate(LANTERNS)])
        print('TERRACES', [LAYERS[f'terrace-{z}-way'][1] for z in range(5)])
        sys.exit()
    os.makedirs(OUT, exist_ok=True)
    with Pool(4) as pool:
        for done in pool.imap_unordered(save, [(n, t) for n, v in LAYERS.items() for t in v[3] if any(fnmatch.fnmatch(n, a) for a in asked)], chunksize=1):
            print(done, flush=True)
