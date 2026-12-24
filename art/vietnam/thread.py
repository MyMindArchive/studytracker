"""Lays a drawing in thread. Every stitch follows the shape it lies in, stops where the colour changes, and has a lit
and a shaded side. What is not stitched yet is only pencilled on the silk."""

import math

import cv2
import numpy as np
from PIL import Image

from things import Print, fb, rgb

# length, width, blur of the colour, how far it looks for its direction, how much detail it takes to use it
STITCHES = ((36, 3, 2.4, 13, None), (20, 2, 1.4, 6, 20), (11, 2, 0.7, 3, 60))


def sheet(draw, region, z, inks=None, night=False):
    """The drawing without a ground: its colours, and where there is any. `inks` changes some of them."""
    ink, Print.ink = Print.ink, lambda s, c: c if inks is None else inks.get(c, c)
    black, white = Print(region, z, night, '#000000'), Print(region, z, night, '#ffffff')
    draw(black)
    draw(white)
    Print.ink = ink
    a = np.clip(1 - (white.im - black.im).mean(-1) / 255, 0, 1)
    return np.clip(black.im / np.maximum(a, 0.2)[..., None], 0, 255).astype(np.float32), a > 0.5


def noise(h, w, cell, seed, o=2):
    y, x = np.mgrid[0:h, 0:w].astype(np.float32)
    return fb(x / cell, y / cell, seed, o)


def lay(im, m, ground, paint=None, relief=True, seed=3):
    """The stitches on a ground of one colour. `paint`: take the colours from there, and only the directions from `im`."""
    h, w = m.shape
    r, paint = np.random.default_rng(seed), im if paint is None else paint
    out = np.ones((h, w, 3), np.float32) * ground
    if relief:  # the thread stands a little above the silk
        under = np.zeros((h, w), np.float32)
        under[4:, 3:] = m[:-4, :-3]
        out *= 1 - 0.30 * cv2.GaussianBlur(under, (0, 0), 3.2, borderType=cv2.BORDER_CONSTANT)[..., None] * ~m[..., None]
    out[m] = paint[m] * (0.86 if relief else 1)
    lab = cv2.cvtColor(im.astype(np.uint8), cv2.COLOR_RGB2LAB).astype(np.float32)
    slope = 0
    for c in range(3):
        a = cv2.GaussianBlur(np.where(m, lab[..., c], 200).astype(np.float32), (0, 0), 1.6)
        gx, gy = cv2.Sobel(a, 5, 1, 0), cv2.Sobel(a, 5, 0, 1)
        slope = slope + np.stack([gx * gx, gy * gy, gx * gy], -1)
    small = cv2.GaussianBlur(cv2.resize(slope, None, fx=0.25, fy=0.25, interpolation=cv2.INTER_AREA), (0, 0), 14)
    wide = cv2.resize(small, (w, h)) * 0.10 + np.array([0, 0.6, 0], np.float32)  # far from any edge they lie level
    detail = cv2.GaussianBlur(np.sqrt(slope[..., 0] + slope[..., 1]), (0, 0), 4)
    for length, width, blur, reach, least in STITCHES:
        j = cv2.GaussianBlur(slope, (0, 0), reach) + wide
        along = 0.5 * np.arctan2(2 * j[..., 2], j[..., 0] - j[..., 1]) + np.pi / 2
        colours, cell = cv2.GaussianBlur(paint, (0, 0), blur * 0.6), math.sqrt(length * width) * 0.5
        gy, gx = np.mgrid[0:h:cell, 0:w:cell]
        x, y = ((g + r.uniform(-0.5, 0.5, g.shape) * cell).ravel() for g in (gx, gy))
        order = r.permutation(len(x))
        x, y = x[order], y[order]
        xi, yi = np.clip(x, 0, w - 1).astype(int), np.clip(y, 0, h - 1).astype(int)
        ok = m[yi, xi] & (detail[yi, xi] > least if least else True)
        x, y, xi, yi = x[ok], y[ok], xi[ok], yi[ok]
        turn = along[yi, xi] + r.normal(0, 0.07, len(x))
        dx, dy, own, most = np.cos(turn), np.sin(turn), lab[yi, xi], length * 0.5 * r.uniform(0.6, 1.15, (2, len(x)))
        ends = []
        for side in (0, 1):
            going, far, sign = np.ones(len(x), bool), np.zeros(len(x)), side * 2 - 1
            for k in range(1, 9):
                d = most[side] * k / 8
                a, b = np.clip(x + sign * dx * d, 0, w - 1).astype(int), np.clip(y + sign * dy * d, 0, h - 1).astype(int)
                going &= m[b, a] & (np.abs(lab[b, a] - own).sum(-1) < 34)
                far = np.where(going, d, far)
            ends.append((np.stack([x + sign * dx * far, y + sign * dy * far], 1) * 8).astype(int).tolist())
        # silk shines by the way it lies
        shine = (1 + 0.085 * np.cos(2 * (turn - 0.9)) + r.normal(0, 0.035, len(x)))[:, None] if relief else 1
        c = np.clip(colours[yi, xi] * shine, 0, 255)
        lit, shade = np.clip(c * 1.10 + 16, 0, 255), c * 0.80
        off = np.stack([-dy, dx], 1)
        off = (off * np.where(off[:, 1:] < 0, 1, -1) * width * 0.36 * 8).astype(int).tolist()
        canvas = np.ascontiguousarray(np.clip(out, 0, 255).astype(np.uint8))
        for a, b, o, mid, hi, lo in zip(*ends, off, c.tolist(), lit.tolist(), shade.tolist()):
            if relief:
                cv2.line(canvas, (a[0] - o[0], a[1] - o[1]), (b[0] - o[0], b[1] - o[1]), lo, width, cv2.LINE_AA, 3)
            cv2.line(canvas, a, b, mid, max(1, width - 1) if relief else width, cv2.LINE_AA, 3)
            if relief:
                cv2.line(canvas, (a[0] + o[0] // 2, a[1] + o[1] // 2), (b[0] + o[0] // 2, b[1] + o[1] // 2), hi, 1, cv2.LINE_AA, 3)
        out = canvas.astype(np.float32)
    return out


def stitched(im, m, paint=None):
    """Laid on black and on white: the difference is what the silk shows through."""
    black, white = lay(im, m, 0, paint), lay(im, m, 255, paint)
    a = np.clip(1 - (white - black).mean(-1) / 255, 0, 1)
    return np.dstack([np.clip(black / np.maximum(a, 1e-3)[..., None], 0, 255), a * 255])


def dyed(im, m, black, white):
    """The thread with the project's colour left out. The app lays any colour under it: drawn once with a black way and once
    with a white one, the difference is how much of that colour comes through."""
    black, white = lay(im, m, 0, black), lay(im, m, 255, white)
    a = np.clip(1 - (white - black).mean(-1) / 255, 0, 1)
    return np.dstack([np.clip(black / np.maximum(a, 1e-3)[..., None], 0, 255), a * 255])


def shape(im, m):
    """Where there is any thread at all."""
    return np.dstack([np.full((*m.shape, 3), 255.0), lay(im, m, 0, np.full_like(im, 255), relief=False).mean(-1)])


def drawn(im, m):
    """Only the lines, as a shape: the app fills it with pencil by day and with chalk by night."""
    g = cv2.cvtColor(np.where(m[..., None], im, 246).astype(np.uint8), cv2.COLOR_RGB2GRAY).astype(np.float32)
    g = cv2.GaussianBlur(cv2.copyMakeBorder(g, 8, 8, 8, 8, cv2.BORDER_REPLICATE), (0, 0), 1.6)
    edge = np.hypot(cv2.Sobel(g, 5, 1, 0), cv2.Sobel(g, 5, 0, 1))[8:-8, 8:-8]
    a = np.clip((edge - 26) / 60, 0, 1) * np.clip(noise(*m.shape, 5, 4) * 0.4 + 0.75, 0, 1)
    return np.dstack([np.full((*m.shape, 3), 255.0), a * 255])


def silk(h, w, c, seed=1):
    """Bare silk that runs on over every edge."""
    r = np.random.default_rng(seed)
    out = 0
    for sx, sy in ((9, 0.6), (0.6, 9)):
        a = r.normal(0, 1, (h, w)).astype(np.float32)
        a = cv2.GaussianBlur(np.tile(a, (3, 3)), (0, 0), sigmaX=sx, sigmaY=sy)[h : 2 * h, w : 2 * w]
        out = out + (0.0095 if rgb(c).mean() > 128 else 0.028) * a / a.std()
    return np.clip(rgb(c) * (1 + out[..., None]), 0, 255)


def save(a, path, quality):
    a = np.clip(a, 0, 255).round().astype(np.uint8)
    Image.fromarray(a, 'RGBA' if a.shape[2] == 4 else 'RGB').save(path, quality=quality, method=6, alpha_quality=max(40, min(80, quality)))
