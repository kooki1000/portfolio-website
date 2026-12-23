"""Draws Lantern Town: a ground picture, an atlas of standing objects, character sheets, the four
mini-game pictures and the stamps, into src/assets/game/, plus the town plan in
src/game/data/town.json.

    pip install -r tools/art/requirements.txt
    python3 tools/art/build.py

All art is original. The pictures and town.json are committed, so building the site needs no Python.
Change the town here (and in layout.py), never in the output files.
"""
import json
import math
import random
from pathlib import Path

from PIL import Image, ImageChops, ImageDraw

from layout import (BOAT, CAT_BRIDGE, EDGE, GUEST, H, MAIN_BRIDGE, PLACES, PLATES, POND, RIVER, START, STREET, W, block,
                    blocked, spot, spots)
from lib import C, BODY, Canvas
from party import CHILD, ELDER, FISHER, HERO, sheet
import guest
import stall as stall_art
import wish

ROOT = Path(__file__).resolve().parents[2]
ART = ROOT / 'src' / 'assets' / 'game'
DATA = ROOT / 'src' / 'game' / 'data' / 'town.json'
O = '#2a1c30'
rnd = random.Random(44)

ORANGE = ('#a84c2c', '#d87030', '#f09c38', '#ffd064')
RED = ('#8c2c38', '#b84040', '#e06048', '#ff9c6c')
GOLD = ('#b4842c', '#dca838', '#f4cc4c', '#fff098')
PINE = ('#28503c', '#38684c', '#4c8458', '#78a860')


class Art(Canvas):
    """Canvas whose translucent fills only touch their own box, so a big world draws quickly."""

    def _overlay(s, box, draw):
        x0, y0 = max(0, int(box[0])), max(0, int(box[1]))
        x1, y1 = min(s.w, int(box[2]) + 1), min(s.h, int(box[3]) + 1)
        if x1 <= x0 or y1 <= y0:
            return
        ov = Image.new('RGBA', (x1 - x0, y1 - y0), (0, 0, 0, 0))
        draw(ImageDraw.Draw(ov), x0, y0)
        s.im.alpha_composite(ov, (x0, y0))

    def blend(s, x, y, w, h, c, a):
        s._overlay((x, y, x + w, y + h), lambda d, ox, oy: d.rectangle(
            [x - ox, y - oy, x + w - 1 - ox, y + h - 1 - oy], fill=C(c, a)))

    def blendpoly(s, pts, c, a):
        xs, ys = [p[0] for p in pts], [p[1] for p in pts]
        s._overlay((min(xs), min(ys), max(xs), max(ys)), lambda d, ox, oy: d.polygon(
            [(px - ox, py - oy) for px, py in pts], fill=C(c, a)))

    def blendell(s, x, y, w, h, c, a):
        s._overlay((x, y, x + w, y + h), lambda d, ox, oy: d.ellipse(
            [x - ox, y - oy, x + w - 1 - ox, y + h - 1 - oy], fill=C(c, a)))


ground = Art(W, H, '#7ca04c')
sprites = {}  # name -> (image, anchor x, anchor y)
props = []  # [name, x, y, base]
lights = []  # [kind, x, y]: what lights the town after dark
windows = []  # [x, y, width, height]: glass and doorways that stay bright after dark
glowing = []  # [sprite, x, y]: whole things that stay bright after dark
strings = []  # [x, y, game]: hanging lanterns, lit by that game's stamp


def sprite(name, w, h, ax, ay, draw):
    """A standing object. (ax, ay) is the point of the picture that sits on the ground."""
    if name not in sprites:
        cv = Art(w, h)
        draw(cv)
        sprites[name] = (cv.im, ax, ay)


def place(name, x, y, base=None):
    """Put sprite `name` with its anchor at (x, y). `base` decides who stands in front."""
    props.append([name, int(x), int(y), int(y if base is None else base)])


def shadow(pts, a=92):
    ground.blendpoly(pts, '#3a2058', a)


def soft(x, y, w, h, a=95):
    ground.blendell(x - w // 2, y - h // 2, w, h, '#3a2058', a)


# ====================================================================== ground
def grass():
    for _ in range(23000):
        x, y = rnd.randrange(W), rnd.randrange(H)
        ground.rect(x, y, 2, 1, rnd.choice(['#6c9044', '#8cb054', '#6c9044', '#94b45c']))
        if rnd.random() < 0.2:
            ground.px(x + 1, y - 1, '#a4c264')
    for _ in range(520):
        x, y = rnd.randrange(30, W - 30), rnd.randrange(30, H - 20)
        c = rnd.choice(['#fff0a0', '#ffb0c8', '#f0f0ff'])
        ground.px(x, y, c)
        ground.px(x + 2, y + 1, c)
        ground.px(x + 1, y - 1, '#4c7c38')


def cobbles(x0, y0, w, h):
    ground.rect(x0 - 1, y0 - 1, w + 2, h + 2, '#8a6a58')
    ground.rect(x0, y0, w, h, '#b89478')
    for j in range(0, h, 6):
        off = (j // 6 % 2) * 4
        for i in range(-off, w, 9):
            xx = x0 + max(0, i)
            ww = min(8, x0 + w - xx, i + 8 if i < 0 else 8)
            hh = min(5, h - j)
            if ww <= 1 or hh <= 1:
                continue
            ground.rect(xx, y0 + j, ww, hh, rnd.choice(['#d8b896', '#cca888', '#e2c6a2']))
            ground.rect(xx, y0 + j, ww, 1, '#eed6b2')


def paths():
    top, bottom = STREET
    cobbles(64, top, 1024, bottom - top)  # main street
    cobbles(440, 176, 272, 124)  # temple courtyard
    cobbles(552, 300, 48, 16)
    cobbles(560, 352, 32, 104)  # to the main bridge
    cobbles(560, 520, 32, 196)  # south road
    cobbles(372, 290, 24, 26)  # inn door
    cobbles(756, 290, 24, 26)  # shop door
    cobbles(236, 244, 24, 72)  # hill stairs to street
    cobbles(1040, 240, 24, 76)  # roof stairs to street
    cobbles(248, 352, 32, 104)  # to the cat bridge
    cobbles(248, 520, 32, 60)
    cobbles(280, 556, 280, 24)  # south lane, west
    cobbles(592, 556, 96, 24)  # south lane to the pond
    cobbles(664, 580, 24, 52)
    cobbles(940, 500 + 40, 64, 20)  # landing by the boat
    cobbles(944, 560, 24, 8)
    # medallion in the courtyard
    cx, cy = 576, 240
    ground.ell(cx - 30, cy - 24, 60, 49, '#8a6a58')
    ground.ell(cx - 28, cy - 22, 56, 45, '#e8cca4')
    ground.ell(cx - 21, cy - 17, 42, 35, '#b87860')
    ground.ell(cx - 17, cy - 14, 34, 29, '#e8cca4')
    for k in range(8):
        a = k * math.pi / 4
        ground.line([(cx, cy), (int(cx + math.cos(a) * 20), int(cy + math.sin(a) * 17))], '#c89878')
    ground.ell(cx - 7, cy - 7, 15, 15, '#c84838', O)
    ground.ell(cx - 3, cy - 3, 7, 7, '#ffd860')


def river():
    top, bottom = RIVER
    ground.rect(0, top, W, bottom - top, '#584c84')
    for y, h, c in [(top, 6, '#4c4478'), (top + 6, 14, '#585290'), (top + 20, 26, '#6a62a0'),
                    (top + 46, 18, '#585290')]:
        ground.rect(0, y, W, h, c)
    for _ in range(720):
        x, y = rnd.randrange(W), rnd.randrange(top + 6, bottom - 4)
        ground.rect(x, y, rnd.randrange(3, 12), 1,
                    rnd.choice(['#ffd890', '#f0a878', '#9888c0', '#b8a8e0', '#8878b4']))
    for y in (top - 6, bottom):
        ground.rect(0, y, W, 6, '#c0b0b0')
        ground.rect(0, y, W, 1, '#ead8cc')
        ground.rect(0, y + 5, W, 1, '#6a5668')
        for x in range(0, W, 13):
            ground.rect(x, y + 1, 1, 4, '#8a7884')
    for x, y in [(40, 466), (80, 500), (156, 478), (372, 470), (470, 502), (664, 474), (742, 498),
                 (1040, 470), (1096, 502)]:
        ground.ell(x, y, 11, 7, '#4c8c50', O)
        ground.line([(x + 5, y + 3), (x + 10, y + 1)], '#6a62a0')
        if x % 3 == 0:
            ground.rect(x + 3, y + 1, 3, 2, '#ffb0d0')


def bridge(x0, x1, red=True):
    top, bottom = RIVER
    y0, y1 = top - 10, bottom + 10
    ground.blendpoly([(x1 + 4, top), (x1 + 16, top + 4), (x1 + 16, bottom), (x1 + 4, bottom)], '#201848', 110)
    ground.rect(x0 - 2, y0, x1 - x0 + 4, y1 - y0, '#a87048')
    for y in range(y0 + 1, y1 - 2, 5):
        ground.rect(x0 - 2, y, x1 - x0 + 4, 1, '#70442c')
        ground.rect(x0 - 2, y + 1, x1 - x0 + 4, 1, '#c89068')
    rail, light, dark = ('#c04838', '#f07858', '#7c2830') if red else ('#8c5c3c', '#c89068', '#5c3424')
    for x in (x0 - 6, x1):
        ground.rect(x, y0, 6, y1 - y0, rail)
        ground.rect(x + 1, y0, 2, y1 - y0, light)
        ground.rect(x + 5, y0, 1, y1 - y0, dark)
        for y in (y0 - 2, (y0 + y1) // 2 - 3, y1 - 6):
            ground.box(x - 1, y, 8, 7, rail, O)
            ground.rect(x + 1, y + 1, 4, 2, '#f0c860')


def river_blocks():
    top, bottom = RIVER
    y, h = top - 6, bottom - top + 12
    edges = [0, CAT_BRIDGE[0], CAT_BRIDGE[1], MAIN_BRIDGE[0], MAIN_BRIDGE[1], W]
    for a, b in zip(edges[::2], edges[1::2]):
        block(a, y, b - a, h)


def hill():
    """A raised lawn in the north-west with a rocky face and stone steps."""
    shadow([(52, 232), (312, 232), (346, 254), (80, 256)])
    ground.d.rounded_rectangle([30, 76, 330, 244], radius=34, fill=C('#7a5c68'), outline=C(O))
    # rock blocks, kept inside the face
    face = Image.new('RGBA', (W, 260), (0, 0, 0, 0))
    stone = Art(W, 260)
    stone.im, stone.d = face, ImageDraw.Draw(face)
    for j in range(196, 244, 10):
        off = (j // 10 % 2) * 9
        for i in range(30 - off, 332, 19):
            stone.box(i, j, 20, 11, rnd.choice(['#8a6a74', '#7a5c68', '#9a7880']), '#4c3448')
            stone.rect(i + 1, j + 1, 18, 1, '#b4949c')
    mask = Image.new('L', (W, 260), 0)
    ImageDraw.Draw(mask).rounded_rectangle([31, 150, 329, 243], radius=33, fill=255)
    ground.im.paste(face, (0, 0), ImageChops.multiply(mask, face.split()[3]))
    ground.d = ImageDraw.Draw(ground.im)
    # the lawn on top
    ground.d.rounded_rectangle([34, 60, 326, 202], radius=32, fill=C('#b8d070'), outline=C('#4c6c34'))
    ground.d.rounded_rectangle([37, 63, 323, 198], radius=29, fill=C('#94b45c'))
    for _ in range(1700):
        x, y = rnd.randrange(50, 308), rnd.randrange(72, 192)
        ground.rect(x, y, 2, 1, rnd.choice(['#8cb054', '#a4c264', '#7ca04c']))
    for x, y, w in [(30, 150, 13), (38, 72, 11), (312, 70, 13), (318, 150, 14), (60, 236, 15), (292, 236, 17),
                    (206, 238, 11), (270, 240, 9)]:
        ground.ell(x, y, w, int(w * .7), '#9c8494', O)
        ground.rect(x + 3, y + 2, w // 2, 1, '#c4acb8')
    # steps
    ground.rect(231, 190, 34, 56, O)
    for y in range(192, 246, 6):
        ground.rect(233, y, 30, 4, '#d8c0b0')
        ground.rect(233, y + 4, 30, 2, '#8a6a74')
    block(30, 56, 298, 18)
    block(30, 56, 16, 190)
    block(314, 56, 16, 190)
    block(30, 196, 202, 50)
    block(264, 196, 66, 50)


def rooftop():
    """Three houses in a row in the north-east, with a wooden viewing deck laid across the roofs."""
    x0, x1 = 856, 1096
    shadow([(x1, 90), (x1 + 34, 116), (x1 + 34, 246), (x1, 236)])
    ground.box(x0 + 6, 186, x1 - x0 - 12, 50, '#e8d0a8', O)
    for bx in range(x0 + 8, x1 - 8, 39):
        ground.rect(bx, 188, 3, 47, '#80503c')
    ground.rect(x0 + 7, 232, x1 - x0 - 14, 3, '#80503c')
    for x in (872, 912, 990):
        window(ground, x, 204, 14, 13)
        lights.append(['pane', x + 7, 210])
        windows.append([x + 1, 205, 12, 11])
    for x, cloth in ((948, '#2c5c8c'), (1012, '#a02c44')):
        ground.box(x, 208, 20, 28, '#8a5434', O)
        ground.rect(x - 2, 206, 24, 9, cloth)
        for k in range(1, 4):
            ground.rect(x - 2 + k * 6, 209, 1, 6, '#fff0cc')
    for a, lit, mid, dim in [(x0, '#d86850', '#b85040', '#94382e'), (x0 + 80, '#54a89c', '#38888a', '#2a6c74'),
                             (x0 + 160, '#6088c8', '#48689c', '#365080')]:
        ground.box(a, 66, 81, 124, mid, O)
        for row, y in enumerate(range(70, 186, 6)):
            ground.rect(a + 1, y + 5, 79, 1, dim)
            for i in range(a + 4 + (row % 2) * 4, a + 78, 8):
                ground.rect(i, y, 1, 5, dim)
                ground.rect(i + 1, y, 2, 1, lit)
        ground.box(a + 2, 68, 77, 7, lit, O)
        ground.rect(a + 3, 69, 75, 2, '#f0c878')
        ground.rect(a + 1, 185, 79, 3, dim)
    # deck, raised a little above the tiles
    ground.blend(874, 98, 212, 80, '#201030', 120)
    ground.box(870, 92, 212, 82, '#a87048', O)
    for y in range(96, 172, 7):
        ground.rect(871, y, 210, 1, '#70442c')
        ground.rect(871, y + 1, 210, 1, '#c89068')
        for i in range(880 + (y % 3) * 17, 1076, 52):
            ground.rect(i, y + 2, 1, 5, '#70442c')
    ground.rect(871, 93, 210, 2, '#e0b078')
    # back and side rails
    ground.box(870, 90, 212, 4, '#c04838', O)
    for x in (869, 1079):
        ground.box(x, 90, 4, 82, '#c04838', O)
    for y in range(90, 172, 20):
        for x in (867, 1077):
            ground.box(x, y, 7, 8, '#c04838', O)
            ground.rect(x + 2, y + 1, 3, 2, '#f0c860')
    for x in range(890, 1070, 30):
        ground.box(x, 86, 5, 9, '#c04838', O)
    # stairs
    ground.rect(1037, 170, 30, 72, O)
    for y in range(172, 240, 6):
        ground.rect(1039, y, 26, 4, '#c89068')
        ground.rect(1039, y + 4, 26, 2, '#70442c')
    for x in (1035, 1066):
        ground.box(x, 168, 4, 74, '#8c5c44', O)
    block(x0 - 4, 56, x1 - x0 + 8, 46)  # behind the deck
    block(x0 - 4, 100, 880 - x0 + 4, 140)
    block(1074, 100, x1 + 4 - 1074, 140)
    block(880, 172, 1037 - 880, 68)
    block(1067, 172, 7, 68)


def pond():
    cx, cy, rx, ry = POND
    ground.ell(cx - rx - 6, cy - ry - 5, rx * 2 + 12, ry * 2 + 11, '#8a7884', O)
    for k in range(46):
        a = k / 46 * math.tau
        x, y = int(cx + math.cos(a) * (rx + 2)), int(cy + math.sin(a) * (ry + 1))
        ground.ell(x - 5, y - 4, 11, 8, rnd.choice(['#b8a8b4', '#c8b8c0', '#a0909c']), '#5c4c60')
    ground.ell(cx - rx, cy - ry, rx * 2, ry * 2, '#4c4c88', O)
    ground.ell(cx - rx + 14, cy - ry + 8, rx * 2 - 40, ry, '#5c5c9c')
    for _ in range(70):
        a, d = rnd.random() * math.tau, rnd.random() ** 0.5 * 0.86
        ground.rect(int(cx + math.cos(a) * d * rx), int(cy + math.sin(a) * d * ry), rnd.randrange(3, 9), 1,
                    rnd.choice(['#7874b4', '#9888c0', '#f0a878']))
    for x, y in [(748, 612), (762, 656), (872, 660), (890, 598)]:
        ground.ell(x, y, 12, 8, '#4c8c50', O)
        ground.line([(x + 6, y + 4), (x + 11, y + 1)], '#4c4c88')
    block_ellipse(cx, cy, rx + 4, ry + 3)


def block_ellipse(cx, cy, rx, ry, step=8):
    for y in range(cy - ry, cy + ry, step):
        mid = (y + step / 2 - cy) / ry
        if abs(mid) < 1:
            half = int(rx * math.sqrt(1 - mid * mid))
            block(cx - half, y, half * 2, step)


def plot(x, y, w, h):
    ground.box(x, y, w, h, '#7a4c38', '#4a2c28')
    for j in range(y + 5, y + h - 3, 8):
        ground.rect(x + 2, j + 2, w - 4, 1, '#5c3828')
        for i in range(x + 5, x + w - 5, 8):
            ground.rect(i, j - 2, 2, 4, '#4c7c38')
            ground.rect(i - 2, j - 3, 6, 2, '#8cbc48')
            ground.px(i, j - 4, rnd.choice(['#ff7a7a', '#ffd848', '#8cbc48']))
    block(x, y, w, h)


def jetty():
    ground.rect(944, 504, 24, 38, O)
    for y in range(505, 540, 5):
        ground.rect(945, y, 22, 4, '#a87048')
        ground.rect(945, y, 22, 1, '#c89068')
    for x in (942, 966):
        for y in (502, 522):
            ground.box(x, y, 5, 8, '#6a4030', O)
    # open the river where the jetty stands
    split_block_for_jetty()


def split_block_for_jetty():
    """The visitor can step out along the jetty, so cut it out of the river's blocked box."""
    for i, (x, y, w, h) in enumerate(list(blocked)):
        if y == RIVER[0] - 6 and x <= 944 < x + w:
            blocked[i] = (x, y, 944 - x, h)
            block(968, y, x + w - 968, h)
            block(944, y, 24, 508 - y)
            return


# ====================================================================== standing objects
def window(cv, x, y, w=13, h=12):
    cv.box(x, y, w, h, '#ffd878', O)
    cv.rect(x + w // 2, y + 1, 1, h - 2, '#8c5430')
    cv.rect(x + 1, y + h // 2, w - 2, 1, '#8c5430')


def roof(cv, x0, y0, x1, y1, lit, mid, dim, dark, cap):
    d = min((y1 - y0) // 2, (x1 - x0) // 2)
    ym = y0 + d
    a, b = x0 + d, x1 - d
    cv.poly([(x0, y0), (x1, y0), (b, ym), (a, ym)], dim)
    cv.poly([(x0, y1), (a, ym), (b, ym), (x1, y1)], mid)
    cv.poly([(x0, y0), (a, ym), (x0, y1)], lit)
    cv.poly([(x1, y0), (b, ym), (x1, y1)], dark)
    for k in range(5, d, 5):
        cv.line([(x0 + k + 1, y0 + k), (x1 - k - 1, y0 + k)], dark)
        cv.line([(x0 + k + 1, y1 - k), (x1 - k - 1, y1 - k)], dim)
        cv.line([(x0 + k, y0 + k + 1), (x0 + k, y1 - k - 1)], mid)
        cv.line([(x1 - k, y0 + k + 1), (x1 - k, y1 - k - 1)], dim)
    for i in range(x0 + 6, x1 - 4, 7):
        top = ym + max(0, (a - i), (i - b))
        if y1 - 2 > top + 2:
            cv.line([(i, top + 2), (i, y1 - 2)], dim)
    for p, q in [((x0, y0), (a, ym)), ((x0, y1), (a, ym)), ((x1, y0), (b, ym)), ((x1, y1), (b, ym))]:
        cv.line([p, q], cap, 2)
    cv.rect(a - 1, ym - 2, b - a + 3, 4, cap)
    cv.rect(a - 1, ym - 2, b - a + 3, 1, '#fff0b0')
    cv.line([(x0, y0), (x1, y0), (x1, y1), (x0, y1), (x0, y0)], O)
    cv.rect(x0, y1, x1 - x0 + 1, 3, dark)
    cv.rect(x0, y1 + 2, x1 - x0 + 1, 1, O)
    for cx, cy, sx in ((x0, y1, -1), (x1, y1, 1), (x0, y0, -1), (x1, y0, 1)):
        cv.rect(cx + sx * 2 - 1, cy - 3, 3, 3, cap)
        cv.px(cx + sx * 3, cy - 4, '#fff0b0')


def temple():
    """Sprite origin is world (480, 32)."""
    ox, oy = 480, 32

    def draw(cv):
        cv.box(16, 90, 160, 44, '#f0dcb8', O)
        for x in (22, 46, 140, 164):
            cv.box(x, 92, 9, 42, '#c84838', O)
            cv.rect(x + 1, 93, 2, 40, '#f07858')
        cv.ell(76, 96, 40, 28, '#e8b050', O)
        cv.rect(76, 110, 40, 24, '#e8b050')
        cv.ell(81, 101, 30, 24, '#4a2430')
        cv.rect(81, 112, 30, 22, '#4a2430')
        cv.rect(87, 114, 18, 20, '#f8c060')
        cv.rect(90, 117, 12, 17, '#ffe098')
        window(cv, 33, 103, 11, 15)
        window(cv, 148, 103, 11, 15)
        roof(cv, 4, 8, 188, 98, '#54a89c', '#38888a', '#2a6c74', '#1e5460', '#e8b050')
        roof(cv, 58, 20, 134, 70, '#6cc0ac', '#44989a', '#327880', '#245c6a', '#f0c060')
        cv.ell(88, 34, 17, 17, '#e8b050', O)
        cv.ell(91, 37, 11, 11, '#ffd860')
        cv.rect(94, 39, 3, 2, '#fff8d0')

    sprite('temple', 192, 136, 0, 0, draw)
    place('temple', ox, oy, base=oy + 134)
    shadow([(ox + 180, oy + 24), (ox + 230, oy + 50), (ox + 230, oy + 144), (ox + 176, oy + 134)])
    for i, y in enumerate((166, 170, 174)):
        ground.rect(548 - i * 5, y, 56 + i * 10, 4, '#e0d0c0')
        ground.rect(548 - i * 5, y + 3, 56 + i * 10, 1, '#9a847c')
    lights.extend([['temple', 518, 142], ['temple', 633, 142], ['doorway', 576, 155]])
    windows.extend([[514, 136, 9, 13], [629, 136, 9, 13], [567, 146, 18, 20]])
    block(ox + 6, oy + 40, 180, 96)
    spot('temple', 'Enter', 576, 182, 16, (548, 130, 56, 46))


# The inn's sign: a bed from the side, headboard and pillow to the left, standing on its legs. It
# keeps to wood, white and a soft green, so that it can't be read as a flag.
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


def house(name, x, y, colours, sign, door=True):
    """(x, y) is the top left of the roof."""
    lit, mid, dim, dark = colours

    def draw(cv):
        cv.box(8, 50, 77, 34, '#e8d0a8', O)
        for bx in (10, 45, 80):
            cv.rect(bx, 51, 3, 32, '#80503c')
        cv.box(38, 60, 17, 24, '#8a5434', O)
        cv.rect(46, 62, 1, 21, '#5c3424')
        cv.px(50, 73, '#ffd860')
        window(cv, 18, 62)
        window(cv, 62, 62)
        roof(cv, 2, 4, 91, 54, lit, mid, dim, dark, '#f0c878')
        cv.box(64, 0, 10, 14, '#9a8890', O)
        cv.rect(63, 0, 12, 3, '#6a5a68')
        if sign:
            cv.box(34, 44, 26, 13, '#fff0cc', O)
        if sign == 'inn':
            cv.sprite(36, 45, BED, {'k': O, 'w': '#8a5434', 'W': '#b8844c', 'p': '#ffffff', 's': '#c8c4dc',
                                    'g': '#5c8c68', 'G': '#8cb48c'})
        elif sign == 'shop':
            cv.ell(43, 47, 9, 9, '#48a8d8', O)
            cv.rect(46, 45, 3, 3, O)
            cv.px(45, 50, '#ffffff')
            for k in range(6):
                cv.rect(59 + k * 4, 57, 4, 5, '#c84838' if k % 2 == 0 else '#fff0cc')
        elif sign == 'tea':
            cv.rect(42, 48, 10, 6, '#4c8c50')
            cv.rect(52, 49, 3, 3, '#4c8c50')
            cv.rect(44, 46, 1, 2, '#9a8890')
            cv.rect(48, 45, 1, 3, '#9a8890')

    sprite(name, 96, 86, 0, 0, draw)
    place(name, x, y, base=y + 84)
    shadow([(x + 90, y + 24), (x + 122, y + 42), (x + 122, y + 92), (x + 84, y + 84)])
    for px in (x + 24, x + 68):
        lights.append(['pane', px, y + 68])
        windows.append([px - 5, y + 63, 11, 10])
    lights.append(['door', x + 46, y + 80])
    block(x + 2, y + 34, 90, 51)


def farmhouse(x, y):
    """Straw thatch, as on Blossom Road."""

    def draw(cv):
        cv.box(8, 48, 76, 30, '#d8b890', O)
        for bx in (10, 44, 79):
            cv.rect(bx, 49, 3, 28, '#6a4030')
        cv.box(36, 54, 18, 24, '#6a4030', O)
        window(cv, 18, 56)
        window(cv, 62, 56)
        cv.poly([(14, 6), (78, 6), (92, 52), (0, 52)], '#c89c48', O)
        cv.poly([(14, 6), (30, 6), (16, 50), (2, 50)], '#e0b860')
        for i in range(8, 88, 5):
            top = 8 + max(0, 16 - i) * 2 + max(0, i - 76) * 2
            for j in range(top, 48, 7):
                cv.rect(i + (j % 3), j, 1, 5, '#9c7430')
        cv.rect(0, 50, 93, 4, '#9c7430')
        cv.rect(0, 53, 93, 1, O)
        cv.box(16, 2, 60, 9, '#8c6430', O)
        cv.rect(18, 3, 56, 2, '#e0b860')

    sprite('farmhouse', 93, 80, 0, 0, draw)
    place('farmhouse', x, y, base=y + 78)
    shadow([(x + 86, y + 20), (x + 114, y + 36), (x + 114, y + 86), (x + 84, y + 78)])
    for px in (x + 24, x + 68):
        lights.append(['pane', px, y + 62])
        windows.append([px - 5, y + 57, 11, 10])
    block(x + 4, y + 36, 84, 43)


def tree_art(cv, x, y, r, c, seed):
    local = random.Random(seed)
    cv.rect(x - 3, y - 8, 7, 9, '#6a4030')
    cv.rect(x - 3, y - 8, 2, 9, '#8c5c44')
    cy = y - 8 - r + 5
    blobs = [(0, 0, r), (-r * .6, r * .24, r * .66), (r * .6, r * .24, r * .66),
             (-r * .26, -r * .46, r * .66), (r * .36, -r * .34, r * .62)]
    for bx, by, br in blobs:
        cv.ell(int(x + bx - br - 1), int(cy + by - br - 1), int(br * 2 + 2), int(br * 2 + 2), O)
    for bx, by, br in blobs:
        cv.ell(int(x + bx - br), int(cy + by - br), int(br * 2), int(br * 2), c[0])
    for bx, by, br in blobs:
        cv.ell(int(x + bx - br * .98), int(cy + by - br), int(br * 1.6), int(br * 1.5), c[1])
    for bx, by, br in blobs[3:] + blobs[:2]:
        cv.ell(int(x + bx - br * .8), int(cy + by - br * .82), int(br * .95), int(br * .8), c[2])
    for _ in range(int(r * 3.4)):
        a = local.random() * math.tau
        d = local.random() ** .5 * r
        px, py = int(x + math.cos(a) * d), int(cy + math.sin(a) * d * .9)
        cv.rect(px, py, 2, 1, c[3] if py < cy and px < x + 3 else c[0])


def tree(x, y, r, colours, solid=True, shade=True):
    """(x, y) is the foot of the trunk."""
    tag = {ORANGE: 'o', RED: 'r', GOLD: 'g', PINE: 'p'}[colours]
    name = f'tree-{tag}{r}'
    w, h = int(r * 2.6) + 4, int(r * 2.5) + 14
    sprite(name, w, h, w // 2, h - 2, lambda cv: tree_art(cv, w // 2, h - 2, r, colours, r * 7))
    place(name, x, y)
    if shade:
        ground.blendell(x - 2, y - 7, int(r * 2.6), int(r * .9), '#3a2058', 95)
    if solid:
        block(x - 5, y - 8, 11, 9)


def lamp(x, y):
    def draw(cv):
        cv.rect(3, 20, 9, 4, '#8c8090')
        cv.rect(5, 12, 5, 9, '#a89cac')
        cv.box(2, 5, 11, 8, '#b8acbc', O)
        cv.rect(4, 7, 7, 4, '#ffe090')
        cv.poly([(0, 5), (7, -1), (14, 5)], '#8c8090', O)

    sprite('lamp', 15, 24, 7, 22, draw)
    place('lamp', x, y)
    ground.blendpoly([(x + 3, y), (x + 18, y + 5), (x + 16, y + 9), (x, y + 5)], '#3a2058', 100)
    lights.append(['lamp', x, y - 13])
    windows.append([x - 3, y - 15, 7, 4])
    block(x - 4, y - 3, 9, 6)


def barrel(x, y):
    def draw(cv):
        cv.ell(0, 0, 12, 13, '#a8703c', O)
        cv.ell(2, 2, 8, 7, '#c89060', O)
        cv.rect(1, 9, 10, 1, '#5c3424')

    sprite('barrel', 12, 13, 6, 12, draw)
    place('barrel', x, y)
    soft(x + 3, y - 1, 16, 7, 100)
    block(x - 6, y - 6, 12, 7)


def crate(x, y):
    def draw(cv):
        cv.box(0, 0, 11, 10, '#b07c48', O)
        cv.line([(1, 1), (9, 8)], '#70442c')

    sprite('crate', 11, 10, 5, 9, draw)
    place('crate', x, y)
    block(x - 5, y - 6, 11, 7)


def signpost(x, y):
    def draw(cv):
        cv.rect(9, 9, 3, 11, '#6a4030')
        cv.box(1, 0, 19, 12, '#c89058', O)
        cv.rect(4, 3, 13, 1, O)
        cv.rect(4, 7, 9, 1, O)

    sprite('sign', 21, 20, 10, 19, draw)
    place('sign', x, y)
    block(x - 4, y - 3, 9, 5)
    spot('sign', 'Check', x, y + 10, 16, (x - 10, y - 20, 21, 22))


def well(x, y):
    def draw(cv):
        cv.ell(0, 0, 26, 22, '#b8acbc', O)
        cv.ell(4, 3, 18, 14, '#382c60', O)
        cv.rect(8, 11, 7, 1, '#9888c0')

    sprite('well', 26, 22, 13, 20, draw)
    place('well', x, y)
    soft(x + 6, y - 2, 30, 14, 100)
    block(x - 12, y - 14, 24, 16)
    spot('well', 'Check', x, y + 10, 18, (x - 13, y - 20, 26, 22))


def fire_tubes(x, y):
    def draw(cv):
        cv.box(0, 14, 40, 8, '#8c5c44', O)
        for i, h in enumerate((10, 14, 12, 15)):
            cv.box(3 + i * 9, 16 - h, 7, h, '#5c6478', O)
            cv.rect(4 + i * 9, 17 - h, 1, h - 3, '#98a0b8')
            cv.rect(3 + i * 9, 16 - h + 3, 7, 2, '#c84838')

    sprite('tubes', 40, 22, 20, 20, draw)
    place('tubes', x, y)
    block(x - 20, y - 8, 40, 9)


def rail(x, y, w):
    name = f'rail{w}'

    def draw(cv):
        cv.box(0, 2, w, 4, '#c04838', O)
        cv.rect(1, 3, w - 2, 1, '#f07858')
        for i in range(0, w - 3, 22):
            cv.box(i, 0, 5, 12, '#c04838', O)
            cv.rect(i + 1, 1, 3, 2, '#f0c860')
        cv.box(w - 5, 0, 5, 12, '#c04838', O)

    sprite(name, w, 12, 0, 11, draw)
    place(name, x, y)


def bench(x, y):
    def draw(cv):
        cv.box(0, 0, 26, 6, '#a87048', O)
        cv.rect(1, 1, 24, 1, '#c89068')
        cv.rect(3, 6, 3, 4, '#6a4030')
        cv.rect(20, 6, 3, 4, '#6a4030')

    sprite('bench', 26, 10, 13, 9, draw)
    place('bench', x, y)
    block(x - 13, y - 6, 26, 7)


def merge_stall(x, y):
    """A low table of paper lanterns in the courtyard."""

    def draw(cv):
        cv.box(0, 18, 48, 12, '#a02c44', O)
        cv.rect(1, 19, 46, 2, '#d0485c')
        cv.rect(1, 28, 46, 1, '#e8b050')
        for lx, ly, r, c in [(2, 8, 12, '#f06038'), (12, 6, 14, '#ffb040'), (27, 10, 10, '#e06048'),
                             (35, 4, 13, '#f09c38'), (18, 0, 9, '#ffd064')]:
            cv.ell(lx, ly, r, r + 2, c, O)
            cv.rect(lx + r // 3, ly + 1, r // 3 + 1, 1, '#4a2430')
            cv.rect(lx + r // 3, ly + r // 2, 2, 3, '#ffe8a0')

    sprite('mergestall', 49, 31, 24, 29, draw)
    place('mergestall', x, y)
    lights.append(['table', x, y - 8])
    glowing.append(['mergestall', x, y])
    soft(x + 6, y - 2, 56, 12)
    block(x - 24, y - 12, 48, 13)


def wish_rack(x, y):
    """A frame hung with red wish tags."""

    def draw(cv):
        for px in (1, 40):
            cv.box(px, 2, 5, 34, '#6a4030', O)
        cv.box(0, 4, 46, 4, '#8c5c44', O)
        for i, c in enumerate(['#c84838', '#ffd064', '#c84838', '#f0a0b8', '#c84838']):
            drop = 3 + (i * 5) % 7
            cv.rect(9 + i * 7, 8, 1, drop, O)
            cv.box(7 + i * 7, 8 + drop, 6, 13, c, O)
            cv.rect(9 + i * 7, 11 + drop, 2, 6, '#fff0cc')

    sprite('wishrack', 46, 36, 23, 35, draw)
    place('wishrack', x, y)
    soft(x + 4, y - 1, 52, 9)
    block(x - 23, y - 5, 46, 6)


def stall(name, x, y, cloth, goods):
    """A dumpling stall: counter in front, striped awning above, keeper between them."""

    def counter(cv):
        cv.box(0, 0, 44, 16, '#a87048', O)
        cv.rect(1, 1, 42, 3, '#c89068')
        for i in range(3):
            if goods == 'steam':
                cv.ell(5 + i * 12, 0, 11, 7, '#e8c878', O)
                cv.ell(7 + i * 12, 1, 7, 4, '#fff0cc')
            else:
                cv.ell(5 + i * 12, 1, 11, 6, '#3c3448', O)
                cv.ell(7 + i * 12, 2, 7, 3, '#d89a38')

    def awning(cv):
        for px in (1, 46):
            cv.box(px, 8, 4, 34, '#6a4030', O)
        cv.poly([(4, 0), (46, 0), (50, 12), (0, 12)], cloth, O)
        for i in range(8, 46, 12):
            cv.poly([(i, 1), (i + 5, 1), (i + 6, 11), (i, 11)], '#fff0cc')
        for i in range(1, 49, 8):
            cv.ell(i, 9, 9, 7, cloth, O)

    sprite(name + '-counter', 44, 16, 22, 15, counter)
    sprite(name + '-awning', 51, 42, 25, 41, awning)
    place(name + '-counter', x, y)
    place(name + '-awning', x, y - 2, base=y - 1)
    soft(x + 8, y - 1, 58, 12)
    lights.append(['stall', x, y - 16])
    block(x - 24, y - 14, 48, 15)


def chimes(x, y):
    """A frame for four wind chimes; the chimes are drawn by the page so they can swing."""

    def draw(cv):
        for px in (1, 100):
            cv.box(px, 4, 6, 42, '#c04838', O)
        cv.box(0, 8, 108, 5, '#c04838', O)
        cv.rect(1, 9, 106, 1, '#f07858')
        cv.box(2, 1, 104, 6, '#38888a', O)

    sprite('chimeframe', 108, 46, 54, 45, draw)
    place('chimeframe', x, y)
    soft(x + 6, y - 1, 116, 10)
    for px in (x - 53, x + 46):
        block(px, y - 5, 8, 6)

    marks = [[(3, 18), (4, 18), (5, 18), (6, 18)], [(3, 20), (4, 19), (5, 18), (6, 17)],
             [(3, 17), (4, 19), (5, 19), (6, 17)], [(3, 17), (4, 18), (5, 19), (6, 20)]]
    for tone, mark in enumerate(marks):
        def chime(cv, mark=mark):
            cv.rect(4, 0, 1, 6, O)
            cv.ell(0, 5, 10, 10, '#a8e0e8', O)
            cv.rect(0, 11, 10, 4, (0, 0, 0, 0))
            cv.rect(0, 10, 10, 1, O)
            cv.rect(2, 7, 2, 2, '#ffffff')
            cv.rect(4, 11, 1, 4, O)
            cv.box(1, 14, 8, 11, '#fff0cc', O)
            for x, y in mark:
                cv.px(x, y, '#a02c44')

        sprite(f'chime{tone}', 10, 26, 4, 0, chime)


def boat():
    def draw(cv):
        cv.poly([(0, 24), (10, 34), (72, 34), (88, 20), (70, 24), (14, 24)], '#6a4030', O)
        cv.poly([(3, 25), (84, 23), (74, 29), (8, 29)], '#a87048')
        cv.rect(14, 24, 58, 2, '#c89068')
        # fisher with a straw cape and a black cap
        cv.box(40, 10, 13, 15, '#4a5a48', O)
        cv.rect(42, 18, 9, 1, '#c89c48')
        cv.rect(42, 21, 9, 1, '#c89c48')
        cv.box(42, 3, 9, 8, '#f4c7a1', O)
        cv.rect(41, 2, 11, 3, '#241c30')
        cv.px(45, 7, O)
        cv.px(48, 7, O)
        # fire basket hung off the bow
        cv.line([(72, 24), (83, 6)], '#5c3424', 2)
        cv.box(79, 8, 9, 8, '#3c3448', O)
        cv.poly([(80, 9), (83, 1), (85, 6), (87, 3), (87, 9)], '#ff9840')
        cv.rect(82, 6, 3, 4, '#ffe090')
        # cormorants on the rail
        for bx in (16, 27, 60):
            cv.ell(bx, 17, 9, 8, '#241c30', O)
            cv.rect(bx + 5, 11, 3, 8, '#241c30')
            cv.box(bx + 5, 9, 5, 4, '#241c30', O)
            cv.rect(bx + 9, 11, 3, 1, '#ffd064')
            cv.px(bx + 7, 10, '#90e8ff')

    sprite('boat', 90, 36, 45, 30, draw)
    # The fire basket at the bow, measured from where the boat floats.
    fx, fy = BOAT[0] + 38, BOAT[1] - 22
    lights.append(['fire', fx, fy])
    windows.append([fx - 3, fy - 5, 8, 8])

    def bird(cv):
        cv.ell(1, 4, 9, 8, '#241c30', O)
        cv.box(6, 0, 5, 6, '#241c30', O)
        cv.rect(10, 2, 3, 1, '#ffd064')

    sprite('bird', 13, 12, 6, 11, bird)

    def fish(cv):
        cv.ell(0, 1, 10, 6, '#f4cc4c', O)
        cv.poly([(9, 4), (13, 0), (13, 8)], '#f4cc4c', O)
        cv.px(2, 3, O)
        cv.rect(3, 2, 4, 1, '#fff8d0')

    sprite('goldfish', 14, 9, 7, 4, fish)


CAT = [
    "..k.....k...",
    "..kk...kk...",
    "..kfkkkfk...",
    ".kfffffffk..",
    ".kfefffefk..",
    ".kfffpfffk..",
    "..kfffffk...",
    "..kfffffkk..",
    ".kfffffffkk.",
    ".kffwfwffkfk",
    ".kffwfwffkfk",
    "..kkkkkkkkk.",
]


def cats():
    for name, fur, flip in [('cat-o', '#f0a050', False), ('cat-g', '#a8a0b8', True),
                            ('cat-w', '#f6ecdc', False), ('cat-b', '#584858', True)]:
        sprite(name, 12, 12, 6, 11, lambda cv: cv.sprite(0, 0, CAT, {
            'k': O, 'f': fur, 'e': '#2a1c30' if name != 'cat-b' else '#ffd064', 'p': '#ee9d90', 'w': '#fff4e4'}, flip))

    def table(cv):
        cv.box(0, 0, 22, 14, '#4c8c50', O)
        cv.rect(1, 1, 20, 1, '#6cac68')
        for x, y in [(4, 4), (13, 3), (8, 8), (15, 8)]:
            cv.box(x, y, 4, 5, '#ffffff', O)
            cv.px(x + 1 + (x % 2), y + 2, '#c84838' if y < 6 else O)
        cv.rect(2, 14, 2, 3, '#6a4030')
        cv.rect(18, 14, 2, 3, '#6a4030')

    sprite('cardtable', 22, 17, 11, 16, table)
    # The game sits to the west side of the bridge, so that walking down the middle goes past it.
    place('cardtable', 243, 491)
    place('cat-w', 243, 477)
    place('cat-o', 234, 499)
    place('cat-g', 253, 499)
    place('cat-b', 243, 508)
    block(228, 466, 31, 44)
    spot('cats', 'Check', 270, 490, 20, (229, 466, 30, 44))


def sleeping_cat(x, y):
    def draw(cv):
        cv.ell(0, 4, 15, 9, '#f0b060', O)
        cv.ell(9, 1, 9, 9, '#f0b060', O)
        cv.rect(9, 0, 2, 2, O)
        cv.rect(15, 0, 2, 2, O)
        cv.line([(2, 10), (11, 12)], '#c88040', 2)
        cv.rect(11, 5, 2, 1, O)

    sprite('napcat', 19, 14, 9, 12, draw)
    place('napcat', x, y)
    soft(x + 2, y, 20, 7, 90)
    block(x - 8, y - 5, 16, 6)
    spot('napcat', 'Check', x, y + 10, 18, (x - 9, y - 13, 19, 15))


def bush(x, y, colours):
    tag = {ORANGE: 'o', RED: 'r', GOLD: 'g', PINE: 'p'}[colours]

    def draw(cv):
        for bx, by, w, h in [(0, 4, 12, 10), (10, 4, 12, 10), (4, 0, 14, 12)]:
            cv.ell(bx, by, w, h, colours[0], O)
        cv.ell(5, 1, 11, 8, colours[1])
        cv.ell(2, 5, 7, 5, colours[1])
        cv.ell(7, 2, 6, 4, colours[2])
        for px, py in [(5, 8), (14, 7), (11, 10), (17, 9)]:
            cv.rect(px, py, 2, 1, colours[3])

    sprite(f'bush-{tag}', 23, 15, 11, 13, draw)
    place(f'bush-{tag}', x, y)
    soft(x + 3, y - 1, 24, 7, 90)
    block(x - 9, y - 6, 18, 7)


def haystack(x, y):
    def draw(cv):
        cv.ell(0, 4, 24, 16, '#c89c48', O)
        cv.ell(3, 0, 17, 13, '#e0b860', O)
        for px, py in [(5, 8), (10, 5), (14, 11), (7, 14), (17, 14), (12, 16)]:
            cv.rect(px, py, 1, 3, '#9c7430')

    sprite('hay', 24, 20, 12, 18, draw)
    place('hay', x, y)
    soft(x + 4, y - 1, 28, 9)
    block(x - 11, y - 9, 22, 10)


def flowers():
    local = random.Random(21)
    for x, y in [(400, 140), (740, 120), (790, 150), (820, 80), (360, 90), (420, 80), (130, 430), (380, 420),
                 (470, 410), (690, 390), (930, 410), (1050, 380), (340, 270), (690, 270), (840, 280),
                 (200, 548), (420, 540), (470, 620), (520, 600), (250, 610), (300, 700), (640, 610),
                 (980, 670), (1040, 590), (880, 540), (230, 290), (90, 300), (1010, 280)]:
        colour = local.choice(['#fff0a0', '#ffb0c8', '#f0f0ff', '#ff9c6c'])
        for _ in range(9):
            fx, fy = x + local.randrange(-13, 14), y + local.randrange(-7, 8)
            ground.rect(fx - 1, fy + 1, 3, 2, '#4c7c38')
            ground.rect(fx - 1, fy, 3, 1, colour)
            ground.rect(fx, fy - 1, 1, 3, colour)
            ground.px(fx, fy, '#ffd848')


def reeds():
    cx, cy, rx, ry = POND
    local = random.Random(31)
    for a0 in (0.55, 2.6, 4.1, 5.4):
        for _ in range(7):
            a = a0 + local.uniform(-0.18, 0.18)
            x, y = int(cx + math.cos(a) * (rx - 3)), int(cy + math.sin(a) * (ry - 2))
            h = local.randrange(8, 15)
            ground.rect(x, y - h, 1, h, '#4c7c38')
            ground.rect(x + 2, y - h + 3, 1, h - 3, '#6c9c48')
            if local.random() < 0.6:
                ground.rect(x - 1, y - h - 1, 3, 4, '#8c5430')


def fence(x0, y0, x1, y1):
    for x in range(x0, x1, 12):
        ground.box(x, y0 - 6, 4, 9, '#a87048', O)
        ground.box(x, y1 - 6, 4, 9, '#a87048', O)
    for y in (y0, y1):
        ground.rect(x0, y - 4, x1 - x0, 2, '#c89068')
        ground.rect(x0, y - 2, x1 - x0, 1, '#5c3424')
    for y in range(y0, y1, 14):
        for x in (x0, x1 - 4):
            ground.box(x, y - 6, 4, 9, '#a87048', O)


def hidden_lantern(key, x, y):
    """A plain paper lantern on a short hooked post. (x, y) is the foot of the post."""

    def draw(cv):
        cv.box(1, 3, 4, 31, '#6a4030', O)
        cv.box(1, 2, 15, 4, '#8c5c44', O)
        cv.rect(14, 5, 1, 4, O)
        cv.box(10, 8, 9, 3, '#4a2430', O)
        cv.ell(6, 10, 17, 18, '#f09c38', O)
        cv.ell(9, 11, 11, 16, '#ffc454')
        cv.ell(12, 13, 5, 12, '#ffe39a')
        for y in (14, 19, 23):
            cv.rect(8, y, 13, 1, '#c8602c')
        cv.box(10, 27, 9, 3, '#4a2430', O)
        cv.rect(14, 30, 1, 3, '#c84838')

    sprite('hidden-lantern', 24, 34, 12, 33, draw)
    place('hidden-lantern', x, y)
    lights.append(['hidden', x, y - 14])
    soft(x + 3, y, 14, 5, 90)
    spot(key, 'Check', x, y + 8, 22, (x - 12, y - 33, 24, 34))


def post(x, y):
    """A wooden pole that lanterns are strung from."""
    def draw(cv):
        cv.box(1, 1, 4, 24, '#a87048', O)
        cv.box(0, 0, 6, 3, '#c89068', O)

    sprite('post', 6, 25, 2, 24, draw)
    place('post', x, y)
    soft(x + 3, y, 9, 4, 90)
    block(x - 2, y - 3, 6, 5)


def lantern_string(name, a, b, sag, base, game):
    xs, ys = [a[0], b[0]], [a[1], b[1]]
    ox, oy = min(xs) - 5, min(ys) - 2
    w, h = max(xs) - ox + 10, max(ys) - oy + sag + 14

    def draw(cv):
        pts = [(int(a[0] - ox + (b[0] - a[0]) * i / 30),
                int(a[1] - oy + (b[1] - a[1]) * i / 30 + math.sin(math.pi * i / 30) * sag)) for i in range(31)]
        cv.line(pts, '#3a2438')
        for i in range(4, 30, 5):
            x, y = pts[i]
            cv.ell(x - 3, y + 1, 7, 8, '#f06038' if i % 2 else '#ffb040', O)
            cv.rect(x - 1, y + 3, 2, 3, '#ffe8a0')
            strings.append([x + ox, y + oy + 4, game])

    sprite(name, w, h, 0, 0, draw)
    place(name, ox, oy, base=base)


def horse():
    for n, legs in enumerate(([(8, 22, 5, 30), (13, 22, 15, 30), (26, 22, 23, 30), (31, 22, 36, 29)],
                              [(8, 22, 12, 30), (13, 22, 10, 30), (26, 22, 30, 30), (31, 22, 28, 30)])):
        def draw(cv, legs=legs):
            for x0, y0, x1, y1 in legs:
                cv.line([(x0, y0), (x1, y1)], O, 4)
                cv.line([(x0, y0), (x1, y1)], '#8c5434', 2)
            cv.ell(5, 12, 30, 14, '#a8683c', O)
            cv.poly([(27, 16), (33, 4), (39, 5), (36, 20)], '#a8683c', O)
            cv.ell(32, 2, 14, 9, '#a8683c', O)
            cv.rect(34, 1, 2, 3, O)
            cv.px(39, 5, O)
            cv.poly([(29, 6), (34, 3), (30, 18), (26, 17)], '#4a2c28')
            cv.poly([(7, 14), (0, 20), (2, 26), (9, 19)], '#4a2c28', O)
            cv.rect(16, 12, 10, 7, '#c84838')
            cv.rect(16, 17, 10, 2, '#f0c860')

        sprite(f'horse{n}', 47, 32, 22, 31, draw)


def extras():
    """Small things the page moves around: a rocket, a koi and a ray-of-light marker."""

    def rocket(cv):
        cv.poly([(0, 6), (3, 3), (12, 3), (17, 6), (12, 9), (3, 9)], '#f4ecd8', O)
        cv.rect(10, 5, 3, 3, '#48a8d8')
        cv.poly([(2, 3), (6, 3), (2, 0)], '#c84838', O)
        cv.poly([(2, 9), (6, 9), (2, 12)], '#c84838', O)

    sprite('rocket', 18, 13, 9, 6, rocket)

    for name, c in [('koi-o', '#ff8c48'), ('koi-w', '#fff4ec'), ('koi-r', '#ff6c48')]:
        sprite(name, 14, 7, 7, 3, lambda cv, c=c: (
            cv.ell(3, 1, 10, 5, c), cv.poly([(4, 3), (0, 0), (0, 6)], c), cv.px(10, 2, O)))


def forest():
    local = random.Random(9)
    for x in range(8, W, 22):
        if 470 < x < 690:
            continue
        if 40 < x < 320 or 850 < x < 1100:
            tree(x, 46 + local.randrange(-6, 2), 13, local.choice([PINE, PINE, ORANGE, GOLD]), shade=False)
        else:
            tree(x, 30 + local.randrange(-4, 4), 13, local.choice([PINE, PINE, ORANGE, RED]), shade=False)
    for x in (10, 1144):
        for y in range(66, H + 10, 26):
            if RIVER[0] - 8 < y < RIVER[1] + 34:
                continue
            tree(x + local.randrange(-4, 4), y, 14, local.choice([PINE, ORANGE, PINE, GOLD, PINE, RED]), shade=False)
    for x in range(34, W - 20, 24):
        if 534 < x < 618:
            continue
        tree(x, H + local.randrange(-6, 6), 15, local.choice([PINE, ORANGE, RED, GOLD, PINE]), shade=False)
    left, top, right, bottom = EDGE
    block(0, 0, left, RIVER[0])
    block(0, RIVER[1], left, H - RIVER[1])
    block(right, 0, W - right, RIVER[0])
    block(right, RIVER[1], W - right, H - RIVER[1])
    block(0, bottom, W, H - bottom)
    block(0, 0, W, top)


def build_town():
    grass()
    paths()
    river()
    bridge(*MAIN_BRIDGE)
    bridge(*CAT_BRIDGE, red=False)
    river_blocks()
    jetty()
    hill()
    rooftop()
    pond()
    reeds()
    flowers()
    forest()

    temple()
    house('inn', 338, 208, ('#d86850', '#b85040', '#94382e', '#702830'), 'inn')
    house('shop', 722, 208, ('#6088c8', '#48689c', '#365080', '#28386c'), 'shop')
    house('tea', 30, 350, ('#6cac68', '#4c8c50', '#38704a', '#285840'), 'tea')
    farmhouse(330, 594)
    spot('inn', 'Enter', 384, 300, 14, (370, 270, 30, 28))
    spot('shop', 'Enter', 768, 300, 14, (754, 270, 30, 28))
    spot('tea', 'Enter', 76, 442, 16, (64, 408, 30, 28))
    # the doors that have no card or sign: a light shows that they open
    spot('farmhouse', 'Enter', 375, 682, 14, (360, 646, 30, 30))
    lights.append(['door', 375, 672])
    for key, x in (('workshopWest', 958), ('workshopEast', 1022)):
        spot(key, 'Enter', x, 248, 14, (x - 14, 206, 28, 32))
        lights.append(['door', x, 236])

    for x, y in [(452, 196), (700, 196), (452, 296), (700, 296), (536, 312), (616, 312), (300, 314),
                 (860, 314), (120, 314), (548, 448), (604, 448), (548, 552), (604, 552), (1000, 540),
                 (282, 448), (548, 680), (604, 680),
                 # lights for the corners that get dim at night
                 (122, 184), (282, 170), (250, 402), (132, 400), (222, 540), (400, 556), (326, 678), (668, 562),
                 (956, 668), (726, 448), (868, 448), (986, 352)]:
        lamp(x, y)
    lantern_string('string-w', (434, 96), (494, 116), 12, 190, 'merge')
    lantern_string('string-e', (658, 116), (718, 96), 12, 190, 'merge')
    lantern_string('string-s', (536, 292), (616, 292), 9, 318, 'merge')
    lantern_string('string-roof-w', (880, 92), (968, 92), 8, 118, 'spark')
    lantern_string('string-roof-e', (984, 92), (1072, 92), 8, 118, 'spark')
    for x in (748, 820, 892):
        post(x, 564)
    lantern_string('string-pond-w', (748, 541), (820, 541), 8, 565, 'koi')
    lantern_string('string-pond-e', (820, 541), (892, 541), 8, 565, 'koi')
    lantern_string('string-hill-w', (112, 80), (178, 78), 9, 113, 'wish')
    lantern_string('string-hill-e', (222, 78), (284, 84), 9, 113, 'wish')

    for x, y in [(440, 296), (722, 296), (868, 250), (880, 252)]:
        barrel(x, y)
    for x, y in [(822, 294), (834, 298), (330, 296)]:
        crate(x, y)
    signpost(540, 372)
    well(312, 392)
    sleeping_cat(442, 318 - 24)

    # hilltop
    tree(96, 138, 24, GOLD)
    for x, y, r, c in [(56, 184, 14, RED), (296, 112, 17, ORANGE), (288, 188, 12, PINE)]:
        tree(x, y, r, c)
    wish_rack(200, 112)
    bench(150, 190)

    # rooftops
    fire_tubes(902, 116)
    fire_tubes(1046, 116)
    bench(978, 112)
    rail(870, 176, 167)
    rail(1068, 176, 14)

    merge_stall(664, 222)
    stall('steamed', 776, 392, '#c84838', 'steam')
    stall('fried', 864, 392, '#48689c', 'fry')
    chimes(184, 400)
    boat()
    cats()
    horse()
    extras()

    # south bank
    plot(64, 590, 70, 40)
    plot(142, 590, 70, 40)
    plot(64, 646, 70, 40)
    for x, y, r, c in [(236, 690, 16, ORANGE), (46, 560, 14, GOLD), (452, 660, 17, RED), (510, 696, 13, PINE),
                       (648, 690, 14, ORANGE), (976, 610, 16, GOLD), (616, 436, 12, GOLD), (512, 434, 12, RED),
                       (668, 298 - 126, 11, PINE), (430, 180, 14, GOLD), (724, 180, 15, RED), (330, 430, 13, ORANGE),
                       (426, 432, 11, PINE), (980, 430, 15, ORANGE), (1060, 420, 13, RED),
                       (1100, 300, 13, PINE), (356, 180, 14, PINE), (796, 178, 13, ORANGE), (980, 300 - 8, 11, GOLD),
                       (182, 556, 13, RED), (360, 540 + 4, 11, PINE), (900, 552, 12, PINE)]:
        tree(x, y, r, c)
    barrel(392, 676)
    crate(424, 674)
    crate(700, 566)
    fence(54, 580, 222, 694)
    haystack(302, 678)
    haystack(286, 658)
    bench(380, 444)
    bench(424, 546)
    for x, y, c in [(330, 298, PINE), (438, 290, GOLD), (714, 300, RED), (822, 266, PINE), (470, 174, ORANGE),
                    (684, 174, RED), (210, 444, PINE), (356, 446, RED), (466, 444, PINE),
                    (756, 446, ORANGE), (870, 444, PINE), (1110, 446, GOLD), (330, 546, PINE), (700, 540, GOLD),
                    (868, 548, ORANGE), (1056, 566, RED), (210, 546, ORANGE), (448, 612, PINE), (318, 690, PINE),
                    (1086, 376, PINE), (826, 180, ORANGE), (1004, 700, PINE), (536, 650, GOLD)]:
        bush(x, y, c)
    # the grove that half hides the second lantern
    hidden_lantern('lanternB', 1078, 650)
    for x, y, r, c in [(1064, 676, 17, ORANGE), (1104, 646, 15, PINE), (1100, 694, 16, RED), (1040, 640, 13, PINE)]:
        tree(x, y, r, c, solid=(x != 1062))
    # the first lantern peeks out from behind the big tree on the hill
    hidden_lantern('lanternA', 61, 122)


def fallen_leaves():
    for _ in range(2600):
        x, y = rnd.randrange(W), rnd.randrange(40, H)
        if RIVER[0] - 8 < y < RIVER[1] + 8 or (490 < x < 662 and y < 176) or (856 < x < 1096 and 92 < y < 240):
            continue
        if (x - POND[0]) ** 2 / POND[2] ** 2 + (y - POND[1]) ** 2 / POND[3] ** 2 < 1.1:
            continue
        ground.rect(x, y, 2, 1, rnd.choice(['#f09c38', '#e06048', '#ffd064', '#d87030']))


# ====================================================================== people
NEW_LOOKS = {
    'monk': dict(hair='#d8b090', shirt='#c86830', pants='#6a4030'),
    'pyro': dict(hair='#241c30', shirt='#2c5c8c', pants='#2c2c48', hat='band'),
    'wisher': dict(hair='#2a1c30', shirt='#d86890', pants='#5a3a6c'),
    'auntie': dict(hair='#5a3028', shirt='#c84838', pants='#5a3a48', hat='band'),
    'uncle': dict(hair='#3a3a48', shirt='#48689c', pants='#34344c', hat='band'),
    'guard': dict(hair='#40302c', shirt='#6a6478', pants='#38304c', hat='helm'),
    'scholar': dict(hair='#1f3a3c', shirt='#2c8c7c', pants='#24343c', hat='point'),
}
PEOPLE = ['hero', 'elder', 'child', 'fisher', 'monk', 'pyro', 'wisher', 'auntie', 'uncle',
          'guard', 'scholar']


def people():
    looks = dict(hero=HERO, elder=ELDER, child=CHILD, fisher=FISHER)
    strip = Image.new('RGBA', (32 * len(PEOPLE), 100), (0, 0, 0, 0))
    tmp = ART / '_sheet.png'
    for i, name in enumerate(PEOPLE):
        look = dict(looks.get(name) or NEW_LOOKS[name])
        band = look.get('hat') == 'band'
        if band:
            look.pop('hat')
        sheet(str(tmp), 1, **look)
        im = Image.open(tmp).convert('RGBA')
        if band:  # a white headband, one row across the brow of every frame
            d = ImageDraw.Draw(im)
            for row in range(4):
                for col in range(2):
                    d.rectangle([col * 16 + 3, row * 25 + 9, col * 16 + 12, row * 25 + 9], fill=C('#f6f1e8'))
        strip.paste(im, (i * 32, 0))
    tmp.unlink()
    strip.save(ART / 'chars.png')


def townsfolk():
    """[name, x, y, facing]: 0 down, 1 up, 2 left, 3 right."""
    folk = [
        ['monk', 636, 224, 0, 'merge', 'Play'],
        ['pyro', 912, 146, 0, 'spark', 'Play'],
        ['fisher', 684, 600, 3, 'koi', 'Play'],
        ['wisher', 164, 112, 0, 'wish', 'Play'],
        ['auntie', 776, 380, 3, 'steamed', 'Talk'],
        ['uncle', 864, 380, 2, 'fried', 'Talk'],
        ['elder', 474, 302, 3, 'elder', 'Talk'],
        ['child', 232, 404, 2, 'child', 'Talk'],
        ['guard', 1012, 344, 2, 'guard', 'Talk'],
        ['scholar', 412, 576, 0, 'scholar', 'Talk'],
    ]
    for name, x, y, face, key, verb in folk:
        if key in ('steamed', 'fried'):
            spot(key, verb, x, 408, 20, (x - 24, y - 24, 48, 38))
        else:
            block(x - 6, y - 5, 12, 7)
            # the visitor stops a few steps in front, so both can be seen
            spot(key, verb, x, y + 20, 34, (x - 9, y - 24, 18, 26))
    return [f[:4] + [f[4]] for f in folk]


def big_guest():
    """The Big Guest beside the dumpling stalls: their pictures, the ground they take up, where the
    visitor stands to meet them and the glow of the bud on their head."""
    x, y = GUEST
    w, h = guest.SIZE
    ax, ay = guest.ANCHOR
    faces = guest.sheet()
    bw, bh = guest.BUBBLE_SIZE
    strip = Image.new('RGBA', (faces.width + bw, h), (0, 0, 0, 0))
    strip.paste(faces, (0, 0))
    strip.paste(guest.bubble(), (faces.width, 0))
    strip.save(ART / 'guest.png')
    block(x - 30, y - 16, 60, 18)
    spot('guest', 'Talk', x, y + 16, 44, (x - 36, y - 80, 72, 82))
    lights.append(['bud', x + 3, y - 83])
    return dict(x=x, y=y, w=w, h=h, anchor=[ax, ay], faces=list(guest.FACES), bubble=[faces.width, 0, bw, bh])


# ====================================================================== pictures for the mini-games
def sky(cv, stops=((0, '#4a3c86'), (0.45, '#a4568c'), (0.75, '#ee8a66'), (1, '#ffd282'))):
    cv.gradient(0, cv.h, list(stops))


def paper_lantern(cv, x, y, r, c):
    cv.blendell(x - r - 4, y - r - 4, r * 2 + 9, r * 2 + 9, '#ffb850', 50)
    cv.ell(x - r, y - r, r * 2 + 1, r * 2 + 1, c, O)
    cv.ell(x - r + 2, y - r + 2, r, r, '#ffe0a0' if r > 6 else '#ffd078')
    cv.rect(x - r // 2, y - r, r + 1, 2, '#4a2430')
    cv.rect(x - r // 2, y + r - 1, r + 1, 2, '#4a2430')


def game_pictures():
    w, h = 320, 180
    cv = Art(w, h)
    sky(cv)
    cv.poly([(0, 150), (60, 118), (130, 146), (210, 112), (320, 142), (320, 180), (0, 180)], '#56406c')
    cv.box(86, 40, 6, 134, '#8c5c44', O)
    cv.box(228, 40, 6, 134, '#8c5c44', O)
    cv.box(86, 170, 148, 8, '#8c5c44', O)
    cv.blend(92, 40, 136, 130, '#1c1040', 110)
    for x, y, r, c in [(112, 150, 20, '#f06038'), (150, 155, 15, '#ffb040'), (188, 148, 22, '#d84838'),
                       (218, 158, 9, '#ffd064'), (130, 122, 11, '#ffd064'), (168, 126, 15, '#ffb040'),
                       (212, 120, 12, '#f06038'), (101, 118, 8, '#ffd064'), (150, 100, 8, '#ffd064')]:
        paper_lantern(cv, x, y, r, c)
    for y in range(50, 82, 6):
        cv.rect(150, y, 1, 3, '#fff0cc')
    paper_lantern(cv, 150, 38, 9, '#ffd064')
    cv.rect(94, 60, 132, 1, '#f07858')
    cv.save(ART / 'game-merge.png')

    cv = Art(w, h)
    sky(cv, ((0, '#1c1444'), (0.55, '#4a3c86'), (0.85, '#a4568c'), (1, '#ee8a66')))
    local = random.Random(3)
    for _ in range(90):
        cv.px(local.randrange(w), local.randrange(120), '#fff8d0')
    bursts = [(70, 70, 26, '#ffd064'), (122, 50, 32, '#ff9c6c'), (180, 76, 28, '#90e8ff'),
              (236, 46, 30, '#f8a6c2'), (268, 100, 18, '#ffe090')]
    for i, (x, y, r, c) in enumerate(bursts):
        cv.blendell(x - r, y - r, r * 2, r * 2, c, 40)
        for k in range(16):
            a = k / 16 * math.tau + i
            for d in range(6, r, 4):
                cv.rect(int(x + math.cos(a) * d), int(y + math.sin(a) * d), 2, 2, c if d < r - 6 else '#ffffff')
    for i in range(4):
        cv.line([bursts[i][:2], bursts[i + 1][:2]], '#fff8d0')
    x = 0
    while x < w:
        bw, bh = local.randrange(24, 44), local.randrange(22, 44)
        cv.rect(x, h - bh, bw, bh, '#221838')
        cv.poly([(x - 3, h - bh), (x + bw // 2, h - bh - 12), (x + bw + 3, h - bh)], '#2c2048')
        if local.random() < 0.8:
            cv.rect(x + bw // 2 - 3, h - bh + 8, 6, 6, '#ffd068')
        x += bw
    cv.poly([(62, 74), (62, 92), (67, 87), (71, 96), (75, 94), (71, 85), (78, 85)], '#ffffff', O)
    cv.save(ART / 'game-spark.png')

    cv = Art(w, h)
    cv.gradient(0, h, [(0, '#6a5a98'), (0.5, '#484a88'), (1, '#343470')])
    for _ in range(150):
        x, y = local.randrange(w), local.randrange(h)
        cv.rect(x, y, local.randrange(4, 16), 1, local.choice(['#7874b4', '#9888c0', '#f0a878']))

    def koi(x, y, c, f=1):
        cv.blendell(x - 16, y - 4, 36, 16, '#101040', 90)
        cv.ell(x - 14, y - 7, 30, 15, c, O)
        cv.poly([(x - 13 * f, y), (x - 24 * f, y - 8), (x - 21 * f, y), (x - 24 * f, y + 8)], c, O)
        cv.rect(x - 4, y - 6, 8, 5, '#fff4ec')
        cv.rect(x + 9 * f, y - 2, 2, 2, O)

    koi(80, 84, '#ff8c48')
    koi(178, 134, '#ff6c48', -1)
    koi(146, 58, '#f4cc4c')
    koi(232, 92, '#fff4ec', -1)
    cv.line([(8, 6), (100, 30)], '#c89058', 3)
    cv.line([(100, 30), (108, 78)], '#f4efd8')
    cv.rect(106, 77, 4, 5, '#c84838')
    cv.box(24, 120, 44, 44, '#a87048', O)
    cv.ell(24, 112, 44, 17, '#38548c', O)
    for y in (132, 154):
        cv.rect(25, y, 42, 3, '#8c8090')
    cv.ell(32, 116, 14, 7, '#ff8c48', O)
    cv.ell(48, 118, 14, 7, '#f4cc4c', O)
    cv.ell(250, 130, 46, 28, '#4c8c50', O)
    cv.ell(258, 134, 30, 18, '#6cac68')
    cv.ell(238, 134, 20, 16, '#8cbc48', O)
    cv.rect(242, 139, 5, 2, O)
    cv.rect(249, 139, 4, 2, O)
    cv.line([(242, 136), (247, 138)], O)
    cv.line([(253, 136), (248, 138)], O)
    cv.save(ART / 'game-koi.png')

    cv = Art(w, h)
    sky(cv)
    cv.blendell(190, 110, 90, 90, '#fff0b0', 60)
    cv.ell(212, 132, 46, 46, '#fff0b0')
    cv.poly([(0, 152), (70, 108), (150, 156), (240, 130), (320, 150), (320, 180), (0, 180)], '#56406c')
    cv.poly([(0, 140), (44, 132), (86, 180), (0, 180)], '#3c3654')
    for x, y in [(96, 76), (150, 44), (214, 52), (268, 30), (246, 96), (40, 44)]:
        cv.rect(x + 4, y - 6, 1, 6, O)
        cv.box(x, y, 10, 18, '#c84838', O)
        cv.rect(x + 4, y + 4, 2, 9, '#ffe39a')
    for k in range(1, 16):
        t = k / 16
        cv.rect(int(34 + 150 * t), int(134 - 150 * t + 80 * t * t), 2, 2, '#fff8d0')
    lx, ly = 112, 68
    cv.blendell(lx - 26, ly - 24, 54, 54, '#ffb850', 70)
    cv.poly([(lx - 12, ly - 14), (lx + 12, ly - 14), (lx + 8, ly + 16), (lx - 8, ly + 16)], '#ffb040', O)
    cv.poly([(lx - 8, ly - 10), (lx + 2, ly - 10), (lx, ly + 12), (lx - 5, ly + 12)], '#ffe090')
    cv.rect(lx - 7, ly + 16, 15, 3, '#4a2430')
    cv.rect(lx - 2, ly + 19, 4, 5, '#fff0a0')
    cv.save(ART / 'game-wish.png')


def stamps():
    """Four 32 x 32 red seals, side by side."""
    cv = Art(128, 32)
    red, pale = '#c4303c', '#fff0e0'
    for i in range(4):
        x = i * 32
        cv.ell(x + 1, 1, 30, 30, red)
        cv.ell(x + 4, 4, 24, 24, pale)
        cv.ell(x + 6, 6, 20, 20, red)
        local = random.Random(i + 5)
        for _ in range(22):
            cv.px(x + local.randrange(3, 29), local.randrange(3, 29), (0, 0, 0, 0))
    # The middle of a seal falls between pixels 15 and 16, so each picture is an even number of
    # pixels wide and tall, with as much above it as below.
    # lantern
    cv.ell(10, 10, 12, 12, pale)
    cv.rect(13, 8, 6, 2, pale)
    cv.rect(13, 22, 6, 2, pale)
    cv.rect(11, 13, 10, 1, red)
    cv.rect(11, 18, 10, 1, red)
    # firework
    cv.rect(47, 15, 2, 2, pale)
    cv.rect(47, 8, 2, 5, pale)
    cv.rect(47, 19, 2, 5, pale)
    cv.rect(40, 15, 5, 2, pale)
    cv.rect(51, 15, 5, 2, pale)
    for d in range(3, 7):
        for px in (47 - d, 48 + d):
            for py in (15 - d, 16 + d):
                cv.px(px, py, pale)
    # koi
    cv.sprite(72, 11, [
        '#...............',
        '##....######....',
        '###.##########..',
        '###############.',
        '################',
        '################',
        '###############.',
        '###.##########..',
        '##....######....',
        '#...............',
    ], {'#': pale})
    cv.rect(84, 14, 1, 2, red)
    # wish tag on its string, with a hole and two lines of writing
    cv.rect(111, 6, 2, 3, pale)
    cv.poly([(109, 9), (114, 9), (117, 12), (117, 22), (106, 22), (106, 12)], pale)
    cv.rect(111, 11, 2, 2, red)
    cv.rect(109, 16, 6, 1, red)
    cv.rect(109, 19, 6, 1, red)
    cv.save(ART / 'stamps.png')


def merge_lanterns():
    """The lanterns of Lantern Merge, small to large: merge0 to merge5. Each is a round paper
    lantern as wide as the space it takes up in the game, so the game reads its size from here."""
    sizes = [(10, '#ffd064', '#ffe39a', '#e0a038'), (14, '#ff9c3c', '#ffc470', '#d07028'),
             (19, '#e85440', '#ff8a68', '#b03430'), (24, '#58a868', '#8cd492', '#3c7c50'),
             (30, '#6474d8', '#98a8ff', '#4854a8'), (37, '#fff0d0', '#ffffff', '#e0bc80')]
    for i, (r, body, light, rib) in enumerate(sizes):
        def draw(cv, r=r, body=body, light=light, rib=rib):
            d = 2 * r + 1
            cv.ell(0, 0, d, d, body, O)
            cv.ell(r * 9 // 20, r * 7 // 20, r * 11 // 10, r * 13 // 10, light)
            for y in (r - r * 9 // 20, r, r + r * 9 // 20):
                for x in range(d):
                    if cv.im.getpixel((x, y))[:3] in (C(body)[:3], C(light)[:3]):
                        cv.px(x, y, rib)
            cap, high = r + 1, max(2, r // 6)
            cv.box(r - cap // 2, 0, cap + 1 - cap % 2, high + 1, '#4a2430', O)
            cv.box(r - cap // 2, d - high - 1, cap + 1 - cap % 2, high + 1, '#4a2430', O)

        sprite(f'merge{i}', 2 * r + 1, 2 * r + 1, r, r, draw)
        if i == len(sizes) - 1:
            # The same lantern, smaller, for the town's sky once it has flown.
            sprite('skylantern', 31, 31, 15, 15, lambda cv: draw(cv, r=15))


# ====================================================================== write
def pack():
    """Shelf-pack the sprites into one atlas."""
    order = sorted(sprites, key=lambda n: -sprites[n][0].height)
    width, x, y, shelf, where = 512, 0, 0, 0, {}
    for name in order:
        im, ax, ay = sprites[name]
        if x + im.width > width:
            x, y, shelf = 0, y + shelf + 1, 0
        where[name] = [x, y, im.width, im.height, ax, ay]
        x += im.width + 1
        shelf = max(shelf, im.height)
    atlas = Image.new('RGBA', (width, y + shelf), (0, 0, 0, 0))
    for name in order:
        atlas.paste(sprites[name][0], tuple(where[name][:2]))
    atlas.save(ART / 'atlas.png')
    return where


ART.mkdir(parents=True, exist_ok=True)
build_town()
fallen_leaves()
folk = townsfolk()
big = big_guest()
spot('boat', 'Check', 956, 514, 24, (955, 468, 92, 44))
chimes = []  # [x, y, depth] of the four wind chimes, which swing when rung
for i in range(4):
    cx = 184 - 36 + i * 24
    chimes.append([cx, 367, 401])
    spot(f'chime{i}', 'Check', cx, 408, 11, (cx - 11, 364, 22, 34))
spot('star', 'Check', 952, 620, 30, (884, 604, 24, 24))
ground.im.convert('RGB').save(ART / 'ground.png')
merge_lanterns()
where = pack()
people()
game_pictures()
stamps()
wish.build(ART)
stall_art.build(ART)
data = dict(w=W, h=H, edge=EDGE, start=START, boat=BOAT, river=RIVER, pond=POND, blocked=blocked, spots=spots, sprites=where,
            props=props, lights=lights, windows=windows, glowing=glowing, strings=strings, folk=folk, people=PEOPLE,
            plates=PLATES, places=PLACES, chimes=chimes, guest=big)
DATA.parent.mkdir(parents=True, exist_ok=True)
DATA.write_text(json.dumps(data, ensure_ascii=False, separators=(',', ':')) + '\n', encoding='utf-8')
print('sprites', len(sprites), 'placed', len(props), 'blocked', len(blocked), 'spots', len(spots))
