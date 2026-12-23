"""The pictures of Wish Lanterns: the sky seen from the hilltop, the sky lantern and the wish tag.

They are kept in files of their own, apart from the town's atlas. build.py calls build(), and this file
can also be run by itself.
"""
import math
import random
from pathlib import Path

from lib import C, Canvas

ART = Path(__file__).resolve().parents[2] / 'src' / 'assets' / 'game'
O = '#2a1c30'

# The sky the lanterns fly in. The same numbers are in src/game/data/wish.ts.
WIDTH, HEIGHT = 180, 200
FRAME = 4


def sky():
    w, h = WIDTH, HEIGHT
    cv = Canvas(w, h)
    cv.gradient(0, h, [(0, '#140e34'), (0.3, '#2a2260'), (0.52, '#4a3c86'), (0.68, '#8a508c'),
                       (0.8, '#d4766c'), (0.88, '#f4a870'), (1, '#ffd282')])
    local = random.Random(17)
    for _ in range(64):
        x, y = local.randrange(w), 3 + int(local.random() ** 1.3 * 100)
        cv.px(x, y, local.choice(['#fff8d0', '#c8c0f0', '#9c94d0']))
    for x, y in [(22, 18), (148, 10), (96, 40), (164, 62)]:
        cv.rect(x - 1, y, 3, 1, '#fff8d0')
        cv.rect(x, y - 1, 1, 3, '#fff8d0')
    # A thin moon, high to one side: a disc with a second disc taken out of it.
    for y in range(18, 34):
        for x in range(130, 148):
            if (x - 138) ** 2 + (y - 26) ** 2 <= 40 and (x - 134) ** 2 + (y - 23) ** 2 > 40:
                cv.px(x, y, '#fff0c0')
    # Far hills, then the town's roofs and lamps below the hill.
    cv.poly([(0, 164), (34, 150), (70, 168), (112, 148), (150, 166), (180, 156), (180, 200), (0, 200)],
            '#6c4880')
    x = 0
    while x < w:
        bw, bh = local.randrange(14, 24), local.randrange(8, 17)
        cv.rect(x, 182 - bh, bw, bh + 18, '#43305c')
        cv.poly([(x - 2, 182 - bh), (x + bw // 2, 182 - bh - 7), (x + bw + 1, 182 - bh)], '#342448')
        for _ in range(2):
            lx = x + local.randrange(2, max(3, bw - 4))
            cv.rect(lx, 182 - bh + local.randrange(2, 6), 2, 2, '#ffd068')
        x += bw
    # The hilltop itself.
    hill = [(0, 188), (20, 182), (48, 178), (90, 176), (132, 178), (160, 182), (180, 188), (180, 200), (0, 200)]
    cv.poly(hill, '#4a6448')
    cv.line(hill[:-2], '#7c9460')
    for _ in range(130):
        gx, gy = local.randrange(w), local.randrange(180, 199)
        if cv.im.getpixel((gx, gy))[:3] == C('#4a6448')[:3]:
            cv.rect(gx, gy, 2, 1, local.choice(['#5c7850', '#3c543c', '#c89c48']))
    golden_tree(cv, 22, 184)
    wish_rack(cv, 140, 164)
    return cv


def golden_tree(cv, x, y):
    """The tree of the hilltop, with its foot at (x, y)."""
    cv.rect(x - 3, y - 14, 6, 15, '#5c3424')
    cv.rect(x - 3, y - 14, 2, 15, '#8c5c44')
    blobs = [(x, y - 28, 15), (x - 11, y - 20, 9), (x + 11, y - 21, 10), (x - 4, y - 38, 9), (x + 7, y - 35, 8)]
    for bx, by, r in blobs:
        cv.ell(bx - r - 1, by - r - 1, r * 2 + 2, r * 2 + 2, O)
    for bx, by, r in blobs:
        cv.ell(bx - r, by - r, r * 2, r * 2, '#b4842c')
    for bx, by, r in blobs:
        cv.ell(bx - r, by - r, r * 17 // 10, r * 16 // 10, '#dca838')
    local = random.Random(5)
    for _ in range(46):
        bx, by, r = local.choice(blobs)
        px, py = bx + local.randrange(-r + 2, r - 2), by + local.randrange(-r + 2, r - 3)
        cv.rect(px, py, 2, 1, '#f4cc4c' if py < y - 24 else '#8c6428')


def wish_rack(cv, x, y):
    """The frame of wishes, with its top left at (x, y)."""
    for px in (x, x + 28):
        cv.box(px, y, 4, 20, '#6a4030', O)
    cv.box(x - 2, y + 1, 36, 4, '#8c5c44', O)
    for i, c in enumerate(['#c84838', '#ffd064', '#f0a0b8', '#c84838']):
        drop = 1 + (i * 3) % 4
        cv.rect(x + 7 + i * 6, y + 5, 1, drop, O)
        cv.box(x + 5 + i * 6, y + 5 + drop, 5, 8, c, O)


def framed(picture):
    """The sky in a window's border: a dark ring, cream, then the pale inner ring."""
    w, h = WIDTH + FRAME * 2, HEIGHT + FRAME * 2
    cv = Canvas(w, h)
    for inset, colour in enumerate(['#191240', '#f4efd8', '#f4efd8', '#8292dc']):
        cv.rect(inset, inset, w - inset * 2, h - inset * 2, colour)
    cv.im.alpha_composite(picture.im, (FRAME, FRAME))
    for x, y in [(0, 0), (1, 0), (0, 1)]:
        for px, py in [(x, y), (w - 1 - x, y), (x, h - 1 - y), (w - 1 - x, h - 1 - y)]:
            cv.im.putpixel((px, py), (0, 0, 0, 0))
    return cv


def lanterns():
    """A sky lantern, wide at the top and open below, in two frames of its flame."""
    w, h = 17, 22
    cv = Canvas(w * 2, h)
    for frame in range(2):
        x = frame * w
        cv.poly([(x + 3, 0), (x + 13, 0), (x + 16, 4), (x + 12, 18), (x + 4, 18), (x, 4)], '#ffb040', O)
        cv.poly([(x + 4, 3), (x + 10, 3), (x + 9, 16), (x + 6, 16)], '#ffd068')
        cv.poly([(x + 5, 7), (x + 8, 7), (x + 8, 15), (x + 7, 15)], '#fff0a0')
        cv.line([(x + 12, 3), (x + 10, 16)], '#e08030')
        cv.rect(x + 4, 18, 9, 1, '#4a2430')
        cv.rect(x + 6 + frame, 19, 3, 2, '#ffe090')
        cv.rect(x + 7 + frame, 21, 1, 1, '#ff9840')
    return cv


def tag():
    """A red strip of paper with a wish on it, hung by a string."""
    cv = Canvas(9, 17)
    cv.rect(4, 0, 1, 3, '#f4efd8')
    cv.box(1, 3, 7, 14, '#c84838', O)
    cv.rect(2, 4, 1, 12, '#f07858')
    for y, width in [(5, 3), (7, 1), (9, 3), (11, 1), (13, 2)]:
        cv.rect(3 if width == 3 else 4, y, width, 1, '#ffe39a')
    return cv


def glow():
    """A soft round light to put behind a lantern."""
    r = 20
    cv = Canvas(r * 2, r * 2)
    for y in range(r * 2):
        for x in range(r * 2):
            d = math.hypot(x + 0.5 - r, y + 0.5 - r)
            step = 46 if d < 9 else 30 if d < 14 else 14 if d < 20 else 0
            if step:
                cv.im.putpixel((x, y), C('#ffc860', step))
    return cv


def build(art=ART):
    art.mkdir(parents=True, exist_ok=True)
    framed(sky()).save(art / 'wish-sky.png')
    lanterns().save(art / 'wish-lantern.png')
    tag().save(art / 'wish-tag.png')
    glow().save(art / 'wish-glow.png')


if __name__ == '__main__':
    build()
