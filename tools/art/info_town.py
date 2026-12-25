"""Draws the information page's town: one tall front-on picture, from the sunset sky and the temple at
the top down to the town gate, with a landmark beside the road for each section of the page.

    pip install -r tools/art/requirements.txt
    python3 -B tools/art/info_town.py

Writes src/assets/art/town.webp. The road is centred on x=240 and each landmark stands beside it, at
the height where src/lib/walk.ts stops the hero, so move the two together. The column, menu and
window of the page cover everything but x=185 to 295 on a small laptop, so keep landmarks inside that.
All art is original.
"""
import math
import random
from pathlib import Path

from PIL import Image, ImageChops, ImageDraw

from lib import C, Canvas

OUT = Path(__file__).resolve().parents[2] / 'src' / 'assets' / 'art' / 'town.webp'
W, H = 480, 1000
O = '#2a1c30'
WOOD, WOOD_LIGHT, WOOD_DARK = '#a87048', '#c89068', '#6a4030'
GOLD, GOLD_LIGHT = '#e8b050', '#ffe090'
RED, RED_LIGHT, CREAM = '#c84838', '#f07858', '#f4efd8'

ORANGE = ('#a84c2c', '#d87030', '#f09c38', '#ffd064')
CRIMSON = ('#8c2c38', '#b84040', '#e06048', '#ff9c6c')
YELLOW = ('#b4842c', '#dca838', '#f4cc4c', '#fff098')
PINE = ('#28503c', '#38684c', '#4c8458', '#78a860')

rnd = random.Random(21)


class Art(Canvas):
    """Canvas whose translucent fills only touch their own box, so a tall picture draws quickly."""

    def _overlay(s, box, draw):
        x0, y0 = max(0, int(box[0])), max(0, int(box[1]))
        x1, y1 = min(s.w, int(box[2]) + 1), min(s.h, int(box[3]) + 1)
        if x1 <= x0 or y1 <= y0:
            return
        layer = Image.new('RGBA', (x1 - x0, y1 - y0), (0, 0, 0, 0))
        draw(ImageDraw.Draw(layer), x0, y0)
        s.im.alpha_composite(layer, (x0, y0))

    def blendpoly(s, pts, c, a):
        xs, ys = [p[0] for p in pts], [p[1] for p in pts]
        s._overlay((min(xs), min(ys), max(xs), max(ys)), lambda d, ox, oy: d.polygon(
            [(px - ox, py - oy) for px, py in pts], fill=C(c, a)))

    def blendell(s, x, y, w, h, c, a):
        s._overlay((x, y, x + w, y + h), lambda d, ox, oy: d.ellipse(
            [x - ox, y - oy, x + w - 1 - ox, y + h - 1 - oy], fill=C(c, a)))


cv = Art(W, H, '#7ca04c')


def shadow(pts, a=95):
    cv.blendpoly(pts, '#3a2058', a)


def soft(x, y, w, h, a=90):
    cv.blendell(x, y, w, h, '#2a1840', a)


# ====================================================================== sky and ground
def sky():
    cv.gradient(0, 62, [(0, '#4a3c86'), (0.35, '#a4568c'), (0.7, '#ee8a66'), (1, '#ffd282')])
    cv.ell(330, 18, 40, 40, '#fff0b0')
    cv.blendell(318, 6, 64, 64, '#ffd080', 60)
    for x, y, w in [(40, 12, 60), (150, 22, 44), (392, 14, 70)]:
        cv.rect(x, y, w, 3, '#ffb08a')
        cv.rect(x + 10, y - 2, w - 24, 2, '#ffc8a0')
        cv.rect(x + 6, y + 3, w - 10, 1, '#8a4a80')

    def ridge(base, amp, colour, seed, step):
        r = random.Random(seed)
        pts = [(0, 66)]
        x = 0
        while x <= W + step:
            pts.append((x, base - r.randrange(amp)))
            x += step
        pts.append((W, 66))
        cv.poly(pts, colour)

    ridge(48, 20, '#7a5288', 3, 44)
    ridge(58, 14, '#56406c', 7, 26)
    for x in range(-4, W, 8):
        h = rnd.randrange(9, 18)
        cv.poly([(x, 66), (x + 6, 66 - h), (x + 12, 66)], '#3c3654')


def grass():
    cv.rect(0, 62, W, H - 62, '#7ca04c')
    for _ in range(9800):
        x, y = rnd.randrange(W), rnd.randrange(64, H)
        cv.rect(x, y, 2, 1, rnd.choice(['#6c9044', '#8cb054', '#6c9044', '#94b45c']))
        if rnd.random() < 0.25:
            cv.px(x + 1, y - 1, '#a4c264')
    cv.rect(0, 62, W, 3, '#5c7c3c')


def cobbles(x0, y0, w, h, edge=True):
    cv.rect(x0, y0, w, h, '#b89478')
    for j in range(0, h, 6):
        off = (j // 6 % 2) * 4
        for i in range(-off, w, 9):
            xx, yy = x0 + max(0, i), y0 + j
            ww = min(8, x0 + w - xx, i + 8 if i < 0 else 8)
            hh = min(5, y0 + h - yy)
            if ww <= 1 or hh <= 1:
                continue
            cv.rect(xx, yy, ww, hh, rnd.choice(['#d8b896', '#cca888', '#e2c6a2']))
            cv.rect(xx, yy, ww, 1, '#eed6b2')
    if edge:
        cv.rect(x0 - 1, y0, 1, h, '#8a6a58')
        cv.rect(x0 + w, y0, 1, h, '#8a6a58')


# (x, y, colours, sign) of the houses south of the canal, and the lane that leads to each.
SLATE = ('#5c5890', '#8884b8', '#3c3868')
RED_ROOF = ('#a84438', '#d86850', '#702830')
BLUE_ROOF = ('#3c5c9c', '#6088c8', '#28386c')
TEAL_ROOF = ('#2f7c7c', '#54a89c', '#1e5460')
THATCH = ('#c8943c', '#e8c060', '#8c5c24')
HOUSES = [
    (44, 330, RED_ROOF, None), (348, 318, THATCH, None), (330, 432, TEAL_ROOF, None),
    (54, 586, BLUE_ROOF, None), (362, 668, SLATE, None), (60, 756, THATCH, None),
]
LANES = [
    (87, 408, 224), (256, 396, 402), (256, 510, 384),
    (97, 664, 160), (256, 746, 412), (103, 834, 224),
]


def paths():
    cobbles(152, 142, 176, 52)  # temple plaza
    cobbles(70, 164, 82, 20, False)  # to the inn
    cobbles(328, 164, 86, 20, False)  # to the shop
    cobbles(224, 194, 32, 726)  # the road, from the bridge to the gate
    cobbles(188, 292, 104, 34, False)  # market square
    cobbles(172, 420, 52, 20, False)  # workshop yard
    cobbles(70, 554, 340, 18, False)  # crossroads
    cobbles(256, 828, 56, 18, False)  # post office step
    for x0, y0, x1 in LANES:
        cobbles(x0, y0, x1 - x0, 14, False)


def meadow():
    """Darker and lighter patches, tufts and flowers, so the open ground is not one flat green."""
    for _ in range(90):
        x, y = rnd.randrange(-20, W), rnd.randrange(246, H - 40)
        cv.blendell(x, y, rnd.randrange(24, 70), rnd.randrange(10, 26),
                    rnd.choice(['#5c8038', '#a4c264']), 60)
    for _ in range(260):
        x, y = rnd.randrange(8, W - 8), rnd.randrange(246, H - 50)
        colour = rnd.choice(['#fff0a0', '#ffb0c8', '#f0f0ff'])
        cv.px(x, y, colour)
        cv.px(x + 2, y + 1, colour)
        cv.px(x + 1, y - 1, '#4c7c38')


def fallen_leaves():
    for _ in range(1500):
        x, y = rnd.randrange(W), rnd.randrange(68, H)
        if 204 < y < 238:
            continue
        cv.rect(x, y, 2, 1, rnd.choice(['#f09c38', '#e06048', '#ffd064', '#d87030']))


# ====================================================================== standing things
def roof(x0, x1, y0, y1, colour, light, dark, ridge, slope=22):
    cv.poly([(x0, y1), (x0 + slope, y0), (x1 - slope, y0), (x1, y1)], colour, O)
    count = int((x1 - x0) // 8)
    for i in range(count):
        xa = x0 + 4 + i * 8
        xb = x0 + slope + i * (x1 - x0 - slope * 2) / count
        cv.line([(xa, y1 - 1), (int(xb), y0 + 1)], dark)
    for yy in range(y0 + 6, y1 - 2, 7):
        t = (yy - y0) / (y1 - y0)
        cv.line([(int(x0 + slope * (1 - t)) + 2, yy), (int(x1 - slope * (1 - t)) - 2, yy)], light)
    cv.rect(x0 + slope - 2, y0 - 3, x1 - x0 - slope * 2 + 4, 4, ridge)
    cv.rect(x0 + slope - 2, y0 - 3, x1 - x0 - slope * 2 + 4, 1, '#fff0b0')
    cv.rect(x0 - 4, y1 - 1, x1 - x0 + 8, 3, dark)
    cv.rect(x0 - 4, y1 - 1, 6, 2, ridge)
    cv.rect(x1 - 2, y1 - 1, 6, 2, ridge)


def temple():
    shadow([(312, 70), (352, 96), (352, 146), (312, 146)])
    cv.box(178, 82, 124, 56, '#f0dcb8', O)
    for x in (184, 206, 268, 290):
        cv.box(x, 84, 8, 54, RED, O)
        cv.rect(x + 1, 85, 2, 52, RED_LIGHT)
    cv.rect(178, 82, 124, 6, '#8c3430')
    cv.ell(222, 92, 36, 32, GOLD, O)
    cv.rect(222, 108, 36, 30, GOLD)
    cv.rect(221, 108, 1, 30, O)
    cv.rect(258, 108, 1, 30, O)
    cv.ell(226, 96, 28, 26, '#4a2430')
    cv.rect(226, 108, 28, 30, '#4a2430')
    cv.rect(234, 112, 12, 26, '#f8c060')
    cv.rect(236, 116, 8, 22, '#ffe098')
    for x in (197, 279):
        cv.box(x - 4, 98, 12, 18, '#ffd878', O)
        cv.rect(x + 1, 99, 1, 16, '#8c5430')
        cv.rect(x - 3, 106, 10, 1, '#8c5430')
    roof(164, 316, 54, 86, '#2f7c7c', '#54a89c', '#1e5460', GOLD)
    roof(196, 284, 28, 56, '#2f7c7c', '#54a89c', '#1e5460', GOLD)
    cv.box(212, 54, 56, 12, '#f0dcb8', O)
    cv.ell(234, 54, 12, 12, GOLD, O)
    cv.ell(238, 58, 4, 4, '#8c3430')
    cv.rect(239, 14, 2, 12, GOLD)
    cv.ell(236, 10, 8, 8, '#ffd860', O)
    for i, y in enumerate((138, 142, 146)):
        cv.rect(212 - i * 5, y, 56 + i * 10, 4, '#d4c4b4')
        cv.rect(212 - i * 5, y + 3, 56 + i * 10, 1, '#9a847c')


# The inn's sign, the same bed as on the game's inn (build.py).
BED = [
    'kkkk..................',
    'kWwk..................',
    'kWwk..kkk.............',
    'kWwk.kpppk.kkkkkkkkkkk',
    'kWwkkpppppkGGGGGGGkWwk',
    'kWwkksssssgggggggggWwk',
    'kWwwwwwwwwwwwwwwwwwWwk',
    'kWwkkkkkkkkkkkkkkkkWwk',
    'kWwk..............kWwk',
    'kkkk..............kkkk',
]
BED_COLOURS = {'k': O, 'w': '#8a5434', 'W': '#b8844c', 'p': '#ffffff', 's': '#c8c4dc',
               'g': '#5c8c68', 'G': '#8cb48c'}


def house(x, y, w, colours, sign):
    """A town house 80 art px tall. (x, y) is its top left."""
    shadow([(x + w - 4, y + 6), (x + w + 18, y + 22), (x + w + 18, y + 74), (x + w - 4, y + 74)], 80)
    cv.box(x + 8, y + 34, w - 16, 46, '#e8d0a8', O)
    for beam in (x + 10, x + w // 2 - 2, x + w - 15):
        cv.rect(beam, y + 34, 4, 45, '#80503c')
    cv.rect(x + 9, y + 54, w - 18, 3, '#80503c')
    roof(x, x + w, y + 4, y + 38, *colours, '#f0c878')
    cv.box(x + w - 32, y - 4, 10, 16, '#9a8890', O)
    door = x + w // 2 - 8
    cv.box(door, y + 56, 17, 24, '#8a5434', O)
    cv.rect(door + 8, y + 58, 1, 21, '#5c3424')
    cv.px(door + 12, y + 68, '#ffd860')
    for wx in (x + 18, x + w - 34):
        cv.box(wx, y + 60, 16, 13, '#ffd068', O)
        cv.rect(wx + 7, y + 61, 2, 11, '#80503c')
        cv.rect(wx + 1, y + 66, 14, 1, '#80503c')
        cv.rect(wx - 1, y + 74, 18, 3, '#80503c')
        for k in range(4):
            cv.rect(wx + 1 + k * 4, y + 72, 2, 2, ['#ff7a7a', '#ffd848', '#ff9ac8', '#ffffff'][k])
    sx = x + w // 2 - 13
    if sign is None:
        cv.ell(sx + 8, y + 41, 11, 11, '#ffd068', O)
        cv.rect(sx + 13, y + 42, 1, 9, '#80503c')
        return
    cv.box(sx, y + 40, 26, 13, '#fff0cc', O)
    if sign == 'inn':
        cv.sprite(sx + 2, y + 41, BED, BED_COLOURS)
    elif sign == 'shop':
        cv.ell(sx + 9, y + 43, 9, 9, '#48a8d8', O)
        cv.rect(sx + 12, y + 41, 3, 3, O)
        cv.px(sx + 11, y + 46, '#ffffff')
    elif sign == 'post':
        cv.box(sx + 6, y + 42, 15, 9, '#ffffff', O)
        cv.line([(sx + 7, y + 43), (sx + 13, y + 47), (sx + 19, y + 43)], O)
        cv.rect(sx + 12, y + 46, 3, 2, RED)


def tree(x, y, r, colours):
    """(x, y) is the foot of the trunk."""
    cv.blendpoly([(x, y - 3), (x + r * 2 + 6, y + 3), (x + r * 2, y + 9), (x + 2, y + 5)],
                 '#3a2058', 80)
    cv.rect(x - 3, y - 12, 7, 13, WOOD_DARK)
    cv.rect(x - 3, y - 12, 2, 13, '#8c5c44')
    cy = y - 12 - r + 4
    blobs = [(0, 0, r), (-r * .62, r * .28, r * .64), (r * .62, r * .28, r * .64),
             (-r * .28, -r * .5, r * .62), (r * .4, -r * .36, r * .6)]
    for bx, by, br in blobs:
        cv.ell(int(x + bx - br - 1), int(cy + by - br - 1), int(br * 2 + 2), int(br * 2 + 2), O)
    for bx, by, br in blobs:
        cv.ell(int(x + bx - br), int(cy + by - br), int(br * 2), int(br * 2), colours[0])
    for bx, by, br in blobs:
        cv.ell(int(x + bx - br * .95), int(cy + by - br), int(br * 1.6), int(br * 1.5), colours[1])
    for bx, by, br in blobs[3:] + blobs[:2]:
        cv.ell(int(x + bx - br * .75), int(cy + by - br * .8), int(br * .9), int(br * .75),
               colours[2])
    for _ in range(int(r * 3)):
        a = rnd.random() * 6.28
        d = rnd.random() ** .5 * r
        px, py = int(x + math.cos(a) * d), int(cy + math.sin(a) * d * .85)
        cv.rect(px, py, 2, 1, colours[3] if py < cy else colours[0])


def bed(x, y, w):
    cv.box(x, y, w, 9, '#7a4c38', '#4a2c28')
    for i in range(3, w - 3, 5):
        cv.rect(x + i, y - 2, 2, 5, '#4c7c38')
        cv.rect(x + i - 1, y - 3, 4, 3, rnd.choice(['#ff7a7a', '#ffd848', '#ffffff', '#c890f0']))


def crate(x, y):
    soft(x - 1, y + 8, 16, 6)
    cv.box(x, y, 10, 12, '#a8703c', O)
    cv.rect(x + 1, y + 3, 8, 1, WOOD_DARK)
    cv.rect(x + 1, y + 8, 8, 1, WOOD_DARK)


LAMPS = []


def lamp(x, y):
    """A stone lantern. (x, y) is the middle of its light box."""
    soft(x - 6, y + 14, 20, 6)
    cv.rect(x - 4, y + 13, 9, 4, '#8c8090')
    cv.rect(x - 2, y + 3, 5, 11, '#a89cac')
    cv.box(x - 5, y - 7, 11, 10, '#b8acbc', O)
    cv.rect(x - 3, y - 5, 7, 6, GOLD_LIGHT)
    cv.poly([(x - 8, y - 7), (x, y - 14), (x + 8, y - 7)], '#8c8090', O)
    LAMPS.append((x, y))


def canal():
    cv.rect(0, 206, W, 30, '#6a5a88')
    for y, c in [(206, '#d87870'), (212, '#a86488'), (220, '#6a5a98'), (228, '#484a88')]:
        cv.rect(0, y, W, 8, c)
    for _ in range(170):
        x, y = rnd.randrange(W), rnd.randrange(209, 234)
        cv.rect(x, y, rnd.randrange(4, 14), 1, rnd.choice(
            ['#ffd890', '#f0a878', '#8878b0', '#ffc080'] if y < 220
            else ['#8878b0', '#a898d0', '#f0a878']))
    for y in (202, 234):
        cv.rect(0, y, W, 5, '#b8a8a8')
        cv.rect(0, y, W, 1, '#e4d4c8')
        cv.rect(0, y + 4, W, 1, '#6a5668')
        for x in range(0, W, 14):
            cv.rect(x, y + 1, 1, 3, '#8a7884')
    for x, y in [(40, 216), (52, 224), (392, 214), (430, 226), (130, 222)]:
        cv.ell(x, y, 11, 6, '#4c8c50', O)
        cv.rect(x + 5, y, 2, 3, '#6a5a98')
        if x % 3 == 0:
            cv.rect(x + 3, y + 1, 3, 2, '#ffb0d0')
    cv.rect(214, 200, 52, 42, WOOD)
    for y in range(201, 242, 5):
        cv.rect(214, y, 52, 1, '#70442c')
        cv.rect(214, y + 1, 52, 1, WOOD_LIGHT)
    for x in (212, 263):
        cv.rect(x, 196, 5, 48, '#c04838')
        cv.rect(x + 1, 196, 1, 48, RED_LIGHT)
        for y in (196, 218, 240):
            cv.box(x - 1, y - 4, 7, 8, '#c04838', O)
            cv.rect(x + 1, y - 6, 3, 2, GOLD)


def lantern_string(a, b, sag, count=4):
    pts = [(int(a[0] + (b[0] - a[0]) * i / 30),
            int(a[1] + (b[1] - a[1]) * i / 30 + math.sin(math.pi * i / 30) * sag))
           for i in range(31)]
    cv.line(pts, '#3a2438')
    for k in range(count):
        x, y = pts[round((k + 1) * 30 / (count + 1))]
        glow(x, y + 4, 9, '#ff9840', 120)
        cv.ell(x - 3, y + 1, 7, 8, '#f06038' if k % 2 else '#ffb040', O)
        cv.rect(x - 1, y + 3, 2, 3, '#ffe8a0')


def fence(x, y, w):
    soft(x, y + 6, w, 4, 60)
    cv.rect(x, y + 2, w, 2, WOOD)
    cv.rect(x, y + 6, w, 2, WOOD)
    for i in range(0, w - 2, 8):
        cv.box(x + i, y, 4, 10, WOOD_LIGHT, O)


def bush(x, y, colours):
    soft(x - 1, y + 6, 18, 6, 70)
    for bx, by, r in [(0, 2, 9), (7, 0, 10), (4, 3, 9)]:
        cv.ell(x + bx - 1, y + by - 1, r + 2, r + 2, O)
    for bx, by, r in [(0, 2, 9), (7, 0, 10), (4, 3, 9)]:
        cv.ell(x + bx, y + by, r, r, colours[1])
        cv.ell(x + bx + 1, y + by + 1, r - 4, r - 5, colours[2])


def rock(x, y):
    soft(x - 1, y + 4, 14, 5, 70)
    cv.ell(x, y, 12, 8, '#a89cac', O)
    cv.rect(x + 3, y + 2, 4, 1, '#d4c4b4')


def well(x, y):
    soft(x - 2, y + 16, 26, 7)
    cv.box(x, y + 10, 20, 11, '#b8acbc', O)
    cv.ell(x, y + 6, 20, 8, '#8c8090', O)
    cv.ell(x + 4, y + 8, 12, 4, '#3c3060')
    for px in (x + 1, x + 17):
        cv.rect(px, y - 6, 2, 16, WOOD_DARK)
    roof(x - 2, x + 22, y - 12, y - 5, '#a84438', '#d86850', '#702830', '#f0c878', slope=6)


def pole(x, y):
    """A post for a string of lanterns. (x, y) is its top."""
    soft(x - 3, y + 22, 10, 4)
    cv.box(x - 1, y - 2, 4, 28, WOOD, O)


# ====================================================================== the landmarks
def greeting_board():
    """About: a welcome board with four speech bubbles, one for each language."""
    x, y = 188, 160
    soft(x, y + 26, 36, 7)
    cv.rect(x + 3, y + 20, 3, 10, O)
    cv.rect(x + 27, y + 20, 3, 10, O)
    cv.box(x, y, 33, 23, WOOD, O)
    cv.rect(x + 2, y + 2, 29, 19, '#3c3060')
    for bx, by, mark in [(3, 3, RED), (18, 3, '#4a5cc0'), (3, 12, '#38684c'), (18, 12, '#b4842c')]:
        cv.box(x + bx, y + by, 12, 8, CREAM, O)
        cv.rect(x + bx + 3, y + by + 3, 2, 2, mark)
        cv.rect(x + bx + 7, y + by + 3, 2, 2, mark)
        cv.px(x + bx + 3, y + by + 8, O)


def trophy(x, y):
    cv.rect(x, y, 9, 6, GOLD)
    cv.rect(x + 1, y, 2, 5, GOLD_LIGHT)
    cv.rect(x - 2, y + 1, 2, 1, GOLD)
    cv.rect(x - 2, y + 2, 1, 2, GOLD)
    cv.rect(x + 9, y + 1, 2, 1, GOLD)
    cv.rect(x + 10, y + 2, 1, 2, GOLD)
    cv.rect(x + 3, y + 6, 3, 2, GOLD)
    cv.rect(x + 1, y + 8, 7, 2, WOOD_DARK)


def coins(x, y, n):
    for i in range(n):
        cv.box(x, y - i * 2, 6, 3, GOLD_LIGHT, '#9c7430')


def stall(x, y, goods, awning=(RED, CREAM)):
    """A market stall 36 wide. (x, y) is the top left of its awning."""
    soft(x, y + 28, 38, 9)
    cv.rect(x + 2, y + 9, 2, 25, O)
    cv.rect(x + 32, y + 9, 2, 25, O)
    cv.box(x, y + 24, 36, 12, WOOD, O)
    cv.rect(x + 1, y + 25, 34, 2, WOOD_LIGHT)
    goods(x, y)
    cv.rect(x - 2, y, 40, 10, O)
    for i in range(7):
        w = 6 if i < 6 else 2
        cv.rect(x - 1 + i * 6, y + 1, w, 8, awning[i % 2])
    for i in range(6):
        cv.rect(x + i * 6, y + 9, 5, 2, awning[i % 2])


def market():
    """Business: a stall that shows off a trophy and takings, and a fruit stall across the road."""
    def prizes(x, y):
        trophy(x + 5, y + 14)
        coins(x + 20, y + 21, 3)
        coins(x + 27, y + 21, 5)

    def fruit(x, y):
        for i, c in enumerate([RED, GOLD, '#38684c', RED, GOLD, '#38684c']):
            cv.box(x + 2 + i * 5, y + 19, 6, 6, c, O)

    stall(258, 270, prizes)
    stall(184, 262, fruit, ('#3c5c9c', CREAM))
    crate(298, 296)
    crate(174, 290)


def cog(x, y):
    for dx, dy in [(4, 0), (4, 9), (0, 4), (9, 4), (1, 1), (8, 1), (1, 8), (8, 8)]:
        cv.rect(x + dx, y + dy, 3 if dx == 4 else 2, 3 if dy == 4 else 2, '#c4ccdc')
    cv.ell(x + 2, y + 2, 7, 7, '#c4ccdc', O)
    cv.rect(x + 4, y + 4, 3, 3, O)


def screen(x, y):
    """A bench with a lit screen of code."""
    soft(x - 1, y + 19, 28, 6)
    cv.box(x, y + 13, 26, 5, WOOD, O)
    cv.rect(x + 2, y + 18, 3, 6, O)
    cv.rect(x + 21, y + 18, 3, 6, O)
    cv.box(x + 2, y - 4, 22, 16, '#17205a', O)
    for i, (indent, w, c) in enumerate([(0, 9, '#58c8f8'), (2, 12, '#e89038'), (4, 8, '#58a860'),
                                        (2, 10, '#d870e8'), (0, 6, '#58c8f8')]):
        cv.rect(x + 4 + indent, y - 2 + i * 3, w, 1, c)
    cv.rect(x + 11, y + 12, 3, 2, O)


def workshop():
    """Tech: a workshop with a cog over the door, code on a screen and stacked program blocks."""
    shadow([(216, 370), (236, 388), (236, 430), (216, 430)], 80)
    cv.box(168, 386, 52, 42, '#e8d0a8', O)
    cv.rect(170, 386, 4, 41, '#80503c')
    cv.rect(214, 386, 4, 41, '#80503c')
    cv.box(204, 356, 9, 18, '#9a8890', O)
    for x, y, r, a in [(202, 345, 10, 160), (193, 336, 12, 120), (182, 326, 14, 80)]:
        cv.blendell(x, y, r, r - 2, '#f4eef8', a)
    roof(162, 226, 366, 390, *SLATE, '#f0c878', slope=13)
    cv.box(188, 402, 16, 26, '#8a5434', O)
    cv.rect(196, 404, 1, 23, '#5c3424')
    cv.box(174, 398, 11, 12, '#7ce0ff', O)
    cv.rect(179, 399, 1, 10, '#2c6c8c')
    cog(206, 394)
    for i, (dx, c) in enumerate([(0, '#4a8ce0'), (2, '#e89038'), (0, '#58a860'), (3, '#9c6cd0')]):
        cv.box(168 + dx, 440 - i * 7, 20, 8, c, O)
        cv.rect(172 + dx, 440 - i * 7, 4, 1, c)
        cv.rect(172 + dx, 443 - i * 7, 10, 1, CREAM)
    screen(196, 420)


def signpost(x, y):
    """(x, y) is the foot of the post."""
    soft(x - 6, y - 3, 18, 6)
    cv.rect(x, y - 34, 3, 35, WOOD_DARK)
    for dy, left in [(-34, True), (-25, False), (-16, True)]:
        bx = x - 13 if left else x - 2
        cv.box(bx, y + dy, 18, 8, '#c89058', O)
        cv.rect(bx + 3, y + dy + 3, 11, 1, O)
        tip = bx - 3 if left else bx + 18
        cv.poly([(tip, y + dy + 4), (tip + (3 if left else -1), y + dy),
                 (tip + (3 if left else -1), y + dy + 7)], '#c89058', O)


def map_board():
    """Background: a map with the places on a route pinned to it."""
    x, y = 261, 520
    soft(x, y + 40, 40, 8)
    cv.rect(x + 3, y + 30, 3, 15, O)
    cv.rect(x + 32, y + 30, 3, 15, O)
    cv.box(x - 2, y - 2, 42, 35, WOOD, O)
    cv.rect(x + 1, y + 1, 36, 29, '#3c5c9c')
    for i in range(14):
        cv.rect(x + 3 + (i * 17) % 31, y + 3 + (i * 11) % 25, 2, 1, '#6c8cc8')
    cv.poly([(x + 3, y + 4), (x + 16, y + 3), (x + 19, y + 10), (x + 12, y + 14), (x + 4, y + 12)],
            '#8aa24c', O)
    cv.poly([(x + 17, y + 17), (x + 27, y + 14), (x + 30, y + 24), (x + 22, y + 27),
             (x + 16, y + 23)], '#8aa24c', O)
    cv.poly([(x + 30, y + 4), (x + 35, y + 6), (x + 34, y + 14), (x + 30, y + 11)], '#8aa24c', O)
    pins = [(x + 8, y + 8), (x + 21, y + 22), (x + 27, y + 16), (x + 32, y + 8)]
    for a, b in zip(pins, pins[1:]):
        for i in range(1, 6, 2):
            cv.px(a[0] + (b[0] - a[0]) * i // 6, a[1] + (b[1] - a[1]) * i // 6, CREAM)
    for px, py in pins:
        cv.box(px - 2, py - 3, 5, 5, RED, O)
        cv.px(px - 1, py - 2, GOLD_LIGHT)
    roof(x - 4, x + 42, y - 10, y - 2, '#a84438', '#d86850', '#702830', '#f0c878', slope=6)


def festival_stage():
    """Activities: a small stage with a curtain and a microphone. (262, 350) is about its top left."""
    soft(260, 380, 40, 8)
    cv.box(264, 350, 32, 26, '#a83848', O)
    for x in range(267, 294, 6):
        cv.rect(x, 352, 2, 22, '#c84838')
    cv.rect(262, 348, 36, 4, O)
    cv.rect(263, 349, 34, 2, GOLD)
    cv.box(261, 375, 38, 9, WOOD, O)
    cv.rect(262, 376, 36, 2, WOOD_LIGHT)
    cv.rect(279, 363, 1, 12, O)
    cv.ell(277, 358, 5, 6, '#c4ccdc', O)
    for x, y in [(268, 357), (290, 362)]:
        cv.rect(x + 2, y, 1, 6, GOLD_LIGHT)
        cv.rect(x + 3, y, 2, 1, GOLD_LIGHT)
        cv.rect(x, y + 5, 3, 2, GOLD_LIGHT)


def exchange_globe():
    """AFS: a globe on a stone stand between two pennants. (264, 468) is about its top left."""
    soft(258, 500, 40, 8)
    for x, colour, side in [(262, RED, 1), (290, '#4a5cc0', -1)]:
        cv.rect(x, 468, 2, 36, O)
        cv.poly([(x + (2 if side > 0 else -1), 469), (x + side * 11, 473),
                 (x + (2 if side > 0 else -1), 477)], colour, O)
    cv.box(268, 495, 18, 9, '#b0a0b8', O)
    cv.rect(269, 496, 16, 2, '#d0c4d8')
    cv.rect(275, 491, 4, 5, O)
    cv.ell(268, 475, 18, 17, '#4a78c0', O)
    cv.poly([(271, 480), (276, 478), (278, 482), (275, 486), (272, 484)], '#8aa24c')
    cv.poly([(280, 481), (284, 482), (283, 488), (279, 486)], '#8aa24c')
    cv.rect(273, 477, 3, 1, CREAM)


def crossroads():
    signpost(216, 552)
    map_board()
    # A pond with a rowing boat: the sea the route crosses.
    cv.ell(160, 578, 58, 30, '#c0b0b0', O)
    cv.ell(163, 581, 52, 24, '#585290')
    for x, y, w in [(172, 586, 9), (196, 590, 7), (180, 598, 12), (168, 594, 5)]:
        cv.rect(x, y, w, 1, '#b8a8e0')
    cv.poly([(182, 588), (204, 588), (200, 595), (186, 595)], WOOD, O)
    cv.rect(186, 589, 14, 1, WOOD_LIGHT)
    cv.rect(192, 577, 1, 11, O)
    cv.poly([(193, 577), (201, 584), (193, 585)], CREAM, O)


def music_note(x, y, c):
    cv.rect(x + 4, y, 2, 9, c)
    cv.rect(x + 6, y, 2, 2, c)
    cv.rect(x + 7, y + 2, 2, 3, c)
    cv.ell(x, y + 7, 6, 4, c, O)


def playing_card(x, y, red):
    cv.box(x, y, 8, 11, '#ffffff', O)
    c = RED if red else O
    cv.rect(x + 3, y + 4, 2, 3, c)
    cv.rect(x + 2, y + 5, 4, 1, c)


def green():
    """Hobbies: a noodle stall, a telescope watching a flying saucer, and packed suitcases."""
    cv.ell(164, 658, 62, 76, '#8cb054')

    def noodles(x, y):
        for bx in (x + 5, x + 20):
            cv.rect(bx + 7, y + 12, 1, 7, WOOD_DARK)
            cv.rect(bx + 9, y + 13, 1, 6, WOOD_DARK)
            cv.ell(bx, y + 17, 11, 9, CREAM, O)
            cv.rect(bx + 2, y + 19, 7, 2, GOLD_LIGHT)
            cv.rect(bx + 2, y + 22, 7, 1, RED)
            cv.rect(bx + 2, y + 14, 2, 1, '#ffffff')
            cv.rect(bx + 3, y + 12, 2, 1, '#ffffff')

    stall(176, 636, noodles)
    cv.ell(169, 649, 9, 11, RED, O)
    cv.rect(171, 648, 5, 2, O)
    cv.rect(171, 659, 5, 2, O)
    cv.rect(173, 652, 1, 5, GOLD_LIGHT)

    # A flying saucer with its beam, and a telescope pointed at it.
    cv.blendpoly([(179, 696), (188, 696), (196, 716), (171, 716)], '#c8f0ff', 90)
    cv.ell(177, 681, 13, 13, '#9ce0f8', O)
    cv.ell(168, 688, 31, 10, '#b8bcd0', O)
    for x in (172, 179, 186, 193):
        cv.rect(x, 693, 2, 2, GOLD_LIGHT)
    soft(199, 713, 20, 5)
    for foot in (201, 208, 215):
        cv.poly([(208, 704), (foot - 1, 716), (foot + 1, 716), (210, 704)], O)
    cv.poly([(202, 694), (206, 691), (217, 701), (213, 706)], '#5878b8', O)
    cv.ell(199, 689, 7, 7, GOLD, O)

    # Suitcases.
    soft(174, 729, 40, 6)
    cv.box(183, 716, 9, 6, WOOD_DARK, O)
    cv.box(177, 720, 21, 14, '#a8703c', O)
    cv.rect(180, 723, 5, 5, RED)
    cv.rect(188, 726, 6, 4, '#58c8f8')
    cv.rect(182, 730, 4, 2, CREAM)
    cv.box(202, 722, 8, 4, WOOD_DARK, O)
    cv.box(200, 725, 13, 9, '#5878b8', O)
    cv.rect(203, 728, 4, 3, GOLD_LIGHT)


def postbox(x, y):
    """(x, y) is the top left of its cap."""
    soft(x - 3, y + 18, 18, 6)
    cv.box(x, y + 4, 12, 18, RED, O)
    cv.rect(x + 2, y + 6, 2, 14, RED_LIGHT)
    cv.box(x - 1, y, 14, 6, RED, O)
    cv.rect(x + 4, y - 1, 4, 1, O)
    cv.rect(x + 3, y + 9, 7, 2, O)
    cv.rect(x + 3, y + 13, 7, 4, CREAM)


def post_office():
    """Contact: the post office, its red postbox by the road and a letter on the way."""
    house(264, 758, 64, ('#a84438', '#d86850', '#702830'), 'post')
    postbox(259, 818)
    cv.box(276, 744, 17, 12, CREAM, O)
    cv.line([(277, 745), (284, 750), (291, 745)], O)
    cv.rect(283, 749, 3, 3, RED)
    for x, y, w in [(262, 747, 11), (266, 753, 8), (259, 741, 7)]:
        cv.rect(x, y, w, 1, CREAM)


def town_gate():
    """Where the road leaves town."""
    soft(212, 906, 62, 10)
    for x in (216, 259):
        cv.box(x, 872, 6, 40, '#c04838', O)
        cv.rect(x + 1, 873, 2, 38, RED_LIGHT)
        cv.box(x - 1, 908, 8, 6, '#8c8090', O)
    cv.box(212, 882, 57, 5, '#c04838', O)
    cv.poly([(204, 870), (277, 870), (272, 876), (209, 876)], '#c04838', O)
    cv.poly([(200, 865), (281, 865), (277, 870), (204, 870)], '#3c2440', O)
    cv.box(234, 874, 13, 9, '#3c2440', O)
    cv.rect(237, 877, 7, 2, GOLD)


def forest():
    for row, (y, step) in enumerate([(958, 26), (978, 24), (1000, 22), (1016, 20)]):
        x = (row % 2) * 12 - 6
        while x < W + 10:
            if not (214 < x < 266 and row < 2):
                tree(x, y + rnd.randrange(-4, 5), rnd.randrange(13, 19),
                     rnd.choice([PINE, PINE, ORANGE, CRIMSON, YELLOW]))
            x += step


# ====================================================================== light
def glow(x, y, r, colour, a):
    for k, f in ((1.0, 0.3), (0.66, 0.32), (0.36, 0.42)):
        rr = int(r * k)
        cv.blendell(x - rr, y - rr, rr * 2, rr * 2, colour, int(a * f))


def evening():
    """The violet wash of early evening, deepest from just below the first screen down."""
    rgb = cv.im.convert('RGB')
    wash = Image.new('RGB', (W, H))
    draw = ImageDraw.Draw(wash)
    for y in range(H):
        colour = (255, 255, 255)
        if y >= 66:
            t = min(1, (y - 66) / 234)
            colour = (int(255 - 26 * t), int(226 - 36 * t), int(212 - 10 * t))
        draw.line([(0, y), (W, y)], fill=colour)
    cv.im = ImageChops.multiply(rgb, wash).convert('RGBA')
    cv.d = ImageDraw.Draw(cv.im)


def lights():
    for x, y in LAMPS:
        glow(x, y - 2, 19, '#ffb850', 150)
        cv.rect(x - 2, y - 4, 5, 4, '#fff4c0')
    # House windows and the temple's door.
    for x, y in [(56, 152), (100, 152), (372, 152), (416, 152), (197, 107), (279, 107),
                 (179, 404), (290, 824)]:
        glow(x, y, 17, '#ffb848', 110)
    glow(240, 128, 30, '#ffc860', 100)
    for x, y, _, _ in HOUSES:
        glow(x + 26, y + 66, 15, '#ffb848', 100)
        glow(x + 60, y + 66, 15, '#ffb848', 100)
    # A little warmth on each landmark, so that it reads through the page's dimming.
    for x, y, r in [(204, 172, 26), (276, 294, 30), (206, 428, 32), (280, 535, 30), (277, 488, 26), (280, 366, 26),
                    (196, 668, 30), (270, 826, 28), (240, 884, 30)]:
        glow(x, y, r, '#ffcc70', 75)


# ====================================================================== the town
def trees(rows):
    for x, y, r, colours in rows:
        tree(x, y, r, colours)


def houses(rows):
    for x, y, colours, sign in rows:
        house(x, y, 86, colours, sign)


def build():
    sky()
    grass()
    meadow()
    paths()

    temple()
    house(30, 86, 104, ('#a84438', '#d86850', '#702830'), 'inn')
    house(346, 86, 104, ('#3c5c9c', '#6088c8', '#28386c'), 'shop')
    canal()
    lamp(196, 144)
    lamp(284, 144)
    for x, y, r, c in [(16, 118, 17, ORANGE), (154, 102, 14, YELLOW), (330, 102, 14, CRIMSON),
                       (465, 126, 17, YELLOW), (14, 196, 18, CRIMSON), (52, 202, 14, PINE),
                       (120, 200, 13, ORANGE), (380, 200, 15, PINE), (466, 196, 18, ORANGE),
                       (430, 202, 12, YELLOW)]:
        tree(x, y, r, c)
    crate(112, 142)
    crate(366, 190)
    greeting_board()
    lantern_string((132, 112), (172, 86), 10)
    lantern_string((308, 86), (348, 112), 10)

    # South of the canal, top to bottom, so that nearer things cover farther ones.
    bed(84, 252, 48)
    bed(344, 250, 48)
    bed(140, 252, 40)
    bed(304, 248, 30)
    lamp(214, 256)
    lamp(266, 256)
    trees([(22, 290, 19, YELLOW), (66, 312, 17, ORANGE), (112, 284, 14, PINE),
           (156, 318, 16, CRIMSON), (326, 300, 17, ORANGE), (376, 282, 14, YELLOW),
           (424, 310, 19, CRIMSON), (468, 280, 16, PINE)])
    market()
    for x, y in [(150, 330), (220, 336), (260, 336), (330, 330)]:
        pole(x, y)
    lantern_string((150, 330), (220, 336), 8, 3)
    lantern_string((260, 336), (330, 330), 8, 3)

    trees([(20, 372, 17, CRIMSON), (156, 380, 14, PINE),
           (318, 364, 13, PINE), (462, 376, 17, ORANGE)])
    houses(HOUSES[:2])
    fence(132, 390, 26)
    fence(290, 420, 40)
    bed(264, 420, 34)
    lamp(266, 444)
    workshop()
    festival_stage()
    exchange_globe()
    bush(150, 432, PINE)
    rock(316, 446)
    trees([(36, 462, 16, ORANGE), (96, 470, 19, PINE), (146, 484, 15, ORANGE),
           (300, 472, 18, CRIMSON), (458, 452, 15, ORANGE)])
    houses(HOUSES[2:3])
    well(150, 494)
    lamp(214, 488)
    bed(96, 504, 40)
    bed(392, 528, 40)

    trees([(40, 544, 17, PINE), (104, 546, 15, CRIMSON), (318, 548, 14, YELLOW),
           (436, 546, 18, CRIMSON), (462, 508, 15, PINE)])
    crossroads()
    bush(336, 578, ORANGE)
    lamp(266, 592)
    trees([(30, 620, 18, ORANGE), (140, 612, 14, YELLOW), (304, 626, 17, ORANGE),
           (362, 610, 15, CRIMSON), (428, 634, 19, PINE), (276, 660, 15, CRIMSON)])
    houses(HOUSES[3:4])
    fence(166, 624, 46)

    green()
    bed(262, 690, 36)
    lamp(266, 712)
    rock(150, 690)
    trees([(30, 704, 19, CRIMSON), (146, 734, 14, PINE), (326, 706, 18, PINE),
           (456, 700, 16, YELLOW)])
    houses(HOUSES[4:5])
    fence(160, 736, 56)
    trees([(24, 790, 15, PINE), (158, 778, 15, CRIMSON), (200, 782, 14, YELLOW),
           (356, 800, 17, YELLOW), (420, 782, 18, PINE), (468, 808, 15, CRIMSON)])
    houses(HOUSES[5:])
    lamp(214, 800)
    bed(176, 814, 36)
    post_office()
    bush(336, 838, CRIMSON)
    fence(330, 826, 30)
    trees([(40, 872, 17, YELLOW), (176, 860, 16, ORANGE), (312, 874, 17, CRIMSON),
           (370, 860, 15, PINE), (440, 870, 19, ORANGE), (122, 878, 17, PINE)])
    lamp(214, 852)
    lamp(266, 866)
    town_gate()
    trees([(26, 918, 18, CRIMSON), (88, 928, 15, ORANGE), (150, 914, 18, YELLOW),
           (194, 932, 14, PINE), (290, 930, 15, ORANGE), (338, 912, 18, PINE),
           (408, 928, 16, CRIMSON), (462, 916, 18, YELLOW)])
    forest()

    fallen_leaves()
    evening()
    lights()
    cv.im.convert('RGB').save(OUT, lossless=True, method=6)


if __name__ == '__main__':
    build()
