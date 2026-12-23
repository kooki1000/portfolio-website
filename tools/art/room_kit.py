"""Shared drawing for the building interiors: floors, walls, furniture, people and light.

A room is drawn twice, by day and by night. Each drawing keeps a ground picture and, apart from it, every
standing object, so that the visitor can walk behind things. Drawing also notes what cannot be walked
through, what can be looked at and where the light comes from. rooms.py writes all of it out.

Everything is 480 x 300 art px. The outline, the people and some small objects are the town's own.
"""
import json
import random
from contextlib import contextmanager
from pathlib import Path

import numpy as np
from PIL import Image, ImageDraw

from lib import BAYER, C, Canvas
from party import still

ROOT = Path(__file__).resolve().parents[2]
ART = ROOT / 'src' / 'assets' / 'game'

W, H = 480, 300
O = '#2a1c30'
DARK = '#0c0828'
# the room: back wall from TOP to FLOOR, floor down to LIP
RX0, RX1, TOP, FLOOR, LIP = 24, 456, 16, 104, 284
DOOR = (218, 262)
# Depths of things that hang over the visitor, and of the shafts of light over everything.
HANGING = 1000
SHAFTS = 2000

# indoors stays a little violet even by day
DAY_AIR = (228, 214, 236)
NIGHT_AIR = (104, 96, 168)
# Lamps add this much of their light by day; all of it by night.
DAY_LAMPS = 0.5

_town = json.loads((ROOT / 'src' / 'game' / 'data' / 'town.json').read_text(encoding='utf-8'))
_atlas = Image.open(ART / 'atlas.png').convert('RGBA')

# 16 px pixel lettering for the few signs, one hex number a row, from GNU Unifont (SIL OFL 1.1).
GLYPHS = {
    '1': '00 00 00 00 08 18 28 08 08 08 08 08 08 3E 00 00',
    '0': '00 00 00 00 18 24 42 46 4A 52 62 42 24 18 00 00',
    'G': '00 00 00 00 3C 42 42 40 40 4E 42 42 46 3A 00 00',
    '満': '2088 1088 0BFE 0088 4088 27FF 1020 03FE 0A22 0AAA 12AA 12AA 22FA 2202 420E 0000',
    '室': '0080 0080 3FFE 2002 2FFA 0100 0210 0478 1F86 0080 0080 1FFC 0080 0080 7FFF 0000',
    '提': '1000 11FC 1104 11FC 7904 1104 11FC 1000 1BFF 7020 1120 113C 11A0 1260 341F 0000',
    '灯': '0800 097F 0908 2908 2A08 4808 4808 0808 0808 1408 1408 1208 2208 2108 4038 0000',
    '三': '0000 0000 1FF8 0000 0000 0000 0000 0FF0 0000 0000 0000 0000 0000 7FFE 0000 0000',
    'つ': '0000 0000 0000 0000 01F0 7E08 0004 0002 0002 0002 0004 0008 0030 00C0 0000 0000',
    '箸': '1020 1020 3F7F 448A 0284 1FFC 0088 7FFF 0088 07FC 7C04 07FC 0404 0404 07FC 0000',
    '橋': '100C 11F0 1020 7BFE 1088 11FC 368B 58F8 5800 13FE 1202 12FA 128A 12FA 1206 0000',
    '端': '0010 1010 1111 1111 7DFF 0000 25FF 2410 2420 29FF 0949 1D49 6149 0149 014B 0000',
    '火': '0080 0081 0881 0882 0882 1084 1088 2140 0140 0220 0210 0408 0804 1002 6001 0000',
    '気': '0400 0400 0FFE 1000 27F8 4000 1FF8 0008 0048 0C48 0288 0108 0285 0C45 3022 0000',
    '厳': '1102 0884 3FFF 2000 2F88 2208 3FDF 2492 27B2 248A 278C 2484 478A 5892 00A1 0000',
    '禁': '0408 0408 7F7F 1428 162C 254A 4489 1FFC 0000 7FFF 0080 0888 1084 6083 0380 0000',
}


class Room(Canvas):
    """The canvas draws on the ground, or on a standing object while inside `stand`."""

    def __init__(s, night, seed):
        super().__init__(W, H, DARK)
        s.night = night
        s.rnd = random.Random(seed)
        s.ground = s.im
        s.bright = []  # callables(cv) drawn after the light, at full colour, on the current layer
        s.ground_bright = s.bright
        s.standing = {}  # name -> (image, bright, depth)
        s.lamps = []  # (x, y, rx, ry, (r, g, b)): warm pools on whatever is there
        s.glows = []  # (x, y, r, (r, g, b), strength): soft halos over everything
        s.shafts = []  # (points, (r, g, b), alpha): shafts of light
        s.blocked = []  # (x, y, w, h)
        s.spots = []  # (key, verb, x, y, r, (hx, hy, hw, hh))

    # --------------------------------------------------------------- layers and what they mean
    @contextmanager
    def stand(s, name, depth):
        """Draw a standing object. `depth` is where its foot is, which decides who stands in front."""
        kept = s.im, s.bright
        s.im, s.bright = Image.new('RGBA', (W, H), (0, 0, 0, 0)), []
        s.d = ImageDraw.Draw(s.im)
        yield
        s.standing[name] = (s.im, s.bright, depth)
        s.im, s.bright = kept
        s.d = ImageDraw.Draw(s.im)

    def block(s, x, y, w, h):
        s.blocked.append((x, y, w, h))

    def spot(s, key, x, y, r, hit, verb='Check'):
        """Something to look at. (x, y) is where to stand, `hit` the area to click."""
        s.spots.append((key, verb, x, y, r, hit))

    def walls(s, doors=(DOOR,)):
        """The solid edges of the room, open at its doors."""
        s.block(0, 0, W, FLOOR)
        s.block(0, 0, RX0, H)
        s.block(RX1, 0, W - RX1, H)
        edges = [RX0, *[x for door in doors for x in door], RX1]
        for a, b in zip(edges[::2], edges[1::2]):
            s.block(a, LIP + 2, b - a, H - LIP - 2)

    # --------------------------------------------------------------- small helpers
    def shade(s, x, y, w, h, a=90):
        """A shadow, which always falls on the ground."""
        kept, s.im = s.im, s.ground
        s.blendell(x, y, w, h, '#3a2058', a)
        s.im = kept
        s.d = ImageDraw.Draw(s.im)

    def atlas(s, name, x, y):
        """A sprite from the town, with its anchor at (x, y)."""
        sx, sy, w, h, ax, ay = _town['sprites'][name]
        s.im.alpha_composite(_atlas.crop((sx, sy, sx + w, sy + h)), (int(x - ax), int(y - ay)))

    def word(s, x, y, text, colour):
        """Pixel lettering, 16 px tall."""
        for ch in text:
            rows = GLYPHS[ch].split()
            width = len(rows[0]) * 4  # 8 for Latin letters and figures, 16 for Japanese
            for j, row in enumerate(rows):
                for i in range(width):
                    if int(row, 16) >> (width - 1 - i) & 1:
                        s.px(x + i, y + j, colour)
            x += width

    def glow(s, x, y, r, rgb=(255, 184, 80), strength=1.0):
        s.glows.append((x, y, r, rgb, strength))

    def lamp_light(s, x, y, rx, ry=None, rgb=(180, 118, 60)):
        s.lamps.append((x, y, rx, ry or rx, rgb))

    # --------------------------------------------------------------- walls and floors
    def junction(s, x, y, w):
        """Where a floor meets the back wall."""
        if y == FLOOR:
            s.rect(x, y, w, 1, O)
            s.blend(x, y + 1, w, 5, '#201030', 80)

    def planks(s, x, y, w, h, tones=('#a06c44', '#a87048', '#986440'), seam='#6a4030'):
        r = s.rnd
        for yy in range(y, y + h, 9):
            hh = min(9, y + h - yy)
            s.rect(x, yy, w, hh, r.choice(tones))
            s.rect(x, yy, w, 1, seam)
            if hh > 2:
                s.rect(x, yy + 1, w, 1, '#b88058')
            i = x + r.randrange(10, 60)
            while i < x + w - 2:
                s.rect(i, yy + 1, 1, hh - 1, seam)
                s.px(i - 3, yy + hh // 2, seam)
                i += r.randrange(46, 90)
        s.junction(x, y, w)

    def tatami(s, x, y, w, h):
        mw, mh = 64, 32
        for row, yy in enumerate(range(y, y + h, mh)):
            off = -32 if row % 2 else 0
            for xx in range(x + off, x + w, mw):
                x0, x1 = max(x, xx), min(x + w, xx + mw)
                hh = min(mh, y + h - yy)
                if x1 - x0 < 2:
                    continue
                s.rect(x0, yy, x1 - x0, hh, '#bcb074')
                for k in range(yy + 3, yy + hh - 1, 3):
                    s.rect(x0 + 1, k, x1 - x0 - 2, 1, '#aca468')
                for _ in range((x1 - x0) * hh // 90):
                    s.px(s.rnd.randrange(x0, x1), s.rnd.randrange(yy, yy + hh), '#d0c488')
                s.rect(x0, yy, x1 - x0, 2, '#4c6048')
                s.rect(x0, yy, 1, hh, '#7c744c')
        s.junction(x, y, w)

    def stone(s, x, y, w, h, tones=('#5e4e80', '#584878', '#64548a'), seam='#3c3060'):
        for j, yy in enumerate(range(y, y + h, 16)):
            off = -12 if j % 2 else 0
            for xx in range(x + off, x + w, 24):
                x0, x1 = max(x, xx), min(x + w, xx + 24)
                hh = min(16, y + h - yy)
                if x1 - x0 < 2:
                    continue
                s.rect(x0, yy, x1 - x0, hh, s.rnd.choice(tones))
                s.rect(x0, yy, x1 - x0, 1, seam)
                s.rect(x0, yy, 1, hh, seam)
                if hh > 2:
                    s.rect(x0 + 1, yy + 1, x1 - x0 - 1, 1, '#74649c')
        s.junction(x, y, w)

    def earth(s, x, y, w, h):
        s.rect(x, y, w, h, '#8c6c58')
        for _ in range(w * h // 28):
            px, py = s.rnd.randrange(x, x + w - 1), s.rnd.randrange(y, y + h)
            s.rect(px, py, 2, 1, s.rnd.choice(['#7c5c4c', '#9c7c64', '#a88c70', '#745444']))
        s.junction(x, y, w)

    def plaster_wall(s, posts):
        s.rect(RX0, TOP, RX1 - RX0, FLOOR - TOP, '#e4cca4')
        for _ in range(500):
            s.px(s.rnd.randrange(RX0, RX1), s.rnd.randrange(TOP, FLOOR - 26), '#d4bc94')
        s.rect(RX0, FLOOR - 24, RX1 - RX0, 24, '#8a5434')
        for x in range(RX0, RX1, 12):
            s.rect(x, FLOOR - 22, 1, 20, '#6a4030')
            s.rect(x + 1, FLOOR - 22, 1, 20, '#a06c44')
        s.rect(RX0, FLOOR - 26, RX1 - RX0, 4, '#a87048')
        s.rect(RX0, FLOOR - 26, RX1 - RX0, 1, '#c89068')
        for x in posts:
            x = min(x, RX1 - 6)
            s.rect(x, TOP, 6, FLOOR - TOP, '#80503c')
            s.rect(x + 1, TOP, 1, FLOOR - TOP, '#a87048')
        s.beam_top()

    def board_wall(s):
        for i, x in enumerate(range(RX0, RX1, 12)):
            w = min(12, RX1 - x)
            s.rect(x, TOP, w, FLOOR - TOP, ['#94603e', '#8a5838', '#8e5c3c'][i % 3])
            s.rect(x, TOP, 1, FLOOR - TOP, '#5c3424')
            s.rect(x + 1, TOP, 1, FLOOR - TOP, '#a87450')
            s.px(x + 5, TOP + 14, '#4a2c28')
            s.px(x + 5, FLOOR - 8, '#4a2c28')
        s.beam_top()

    def brick_wall(s):
        s.rect(RX0, TOP, RX1 - RX0, FLOOR - TOP, '#2c2250')
        for j, y in enumerate(range(TOP + 8, FLOOR, 9)):
            off = -9 if j % 2 else 0
            for x in range(RX0 + off, RX1, 19):
                x0, x1 = max(RX0, x), min(RX1, x + 18)
                if x1 - x0 > 1:
                    s.rect(x0, y, x1 - x0, min(8, FLOOR - y), s.rnd.choice(['#4a3a72', '#443668', '#4e3e78']))
                    s.rect(x0, y, x1 - x0, 1, '#5c4c88')
        s.rect(RX0, FLOOR - 6, RX1 - RX0, 6, '#8c7cb0')
        s.rect(RX0, FLOOR - 6, RX1 - RX0, 1, '#d0c4ec')
        s.beam_top('#8c2c38', '#c84838')

    def beam_top(s, c='#6a4030', hi='#8c5c44'):
        s.rect(RX0, TOP, RX1 - RX0, 9, c)
        s.rect(RX0, TOP + 1, RX1 - RX0, 2, hi)
        s.rect(RX0, TOP + 8, RX1 - RX0, 1, O)
        s.blend(RX0, TOP + 9, RX1 - RX0, 4, '#201030', 70)

    def frame(s, side='#4a2c28', edge='#8c5c44', doors=(DOOR,)):
        """Side walls, the near wall and its doorways. Call it after the floor and the back wall."""
        for x in (RX0 - 8, RX1):
            s.rect(x, TOP, 8, LIP + 10 - TOP, side)
            s.rect(x + (7 if x < RX0 else 0), TOP, 1, LIP + 10 - TOP, edge)
            s.rect(x + (0 if x < RX0 else 7), TOP, 1, LIP + 10 - TOP, O)
        s.rect(RX0 - 8, TOP - 4, RX1 - RX0 + 16, 4, edge)
        s.rect(RX0 - 8, TOP - 5, RX1 - RX0 + 16, 1, O)
        s.rect(RX0, LIP, RX1 - RX0, 10, side)
        s.rect(RX0, LIP, RX1 - RX0, 2, edge)
        for a, b in doors:
            # the street outside, by day or night
            road = '#565080' if s.night else '#d8b896'
            s.rect(a, LIP - 2, b - a, 18, road)
            for x in range(a + 2, b - 4, 10):
                s.rect(x, LIP + 5, 7, 1, '#8a6a58' if not s.night else '#3c3860')
            for x in (a - 4, b):
                s.box(x, LIP - 6, 5, 16, '#8c5c44', O)
            if not s.night:
                s.shafts.append(([(a, LIP), (b, LIP), (b + 14, LIP - 44), (a - 14, LIP - 44)],
                                 (255, 214, 150), 34))

    def mat(s, x, y, w, h, c='#a02c44', trim='#e8b050'):
        s.box(x, y, w, h, c, O)
        s.rect(x + 2, y + 2, w - 4, 1, trim)
        s.rect(x + 2, y + h - 3, w - 4, 1, trim)

    # --------------------------------------------------------------- windows
    def _sky(s, cv, x, y, w, h):
        stops = (['#242c6c', '#2e3478', '#3c3a80', '#4c4488'] if s.night
                 else ['#8c84d0', '#c490c0', '#f4a880', '#ffd690'])
        for k, c in enumerate(stops):
            cv.rect(x, y + k * h // 4, w, h // 4 + 1, c)
        r = random.Random(x * 7 + y)
        if s.night:
            for _ in range(w * h // 90):
                cv.px(x + r.randrange(w), y + r.randrange(h // 2 + 1), '#fff4d0')
        leaves = ['#1c2450', '#242c58'] if s.night else ['#d87030', '#b84040', '#f09c38']
        for i in range(x, x + w, 9):
            hh = 6 + r.randrange(8)
            cv.ell(i - 3, y + h - hh, 13, hh + 8, r.choice(leaves))
        if s.night:
            for _ in range(w // 12):
                cv.rect(x + r.randrange(w - 2), y + h - 4 - r.randrange(5), 2, 2, '#ffd068')

    def window(s, x, y, w, h, extra=None):
        s.box(x - 3, y - 3, w + 6, h + 6, '#6a4030', O)

        def glass(cv):
            layer = Canvas(w, h)
            s._sky(layer, 0, 0, w, h)
            if extra:
                extra(layer)
            cv.im.paste(layer.im, (x, y))
            cv.d = ImageDraw.Draw(cv.im)
            for i in range(x + w // 3, x + w - 2, w // 3):
                cv.rect(i, y, 2, h, '#6a4030')
            cv.rect(x, y + h // 2, w, 2, '#6a4030')

        s.bright.append(glass)
        s.rect(x - 5, y + h + 3, w + 10, 3, '#c89068')
        cool = (110, 130, 230) if s.night else (255, 220, 170)
        s.shafts.append(([(x, FLOOR), (x + w, FLOOR), (x + w + 34, FLOOR + 92), (x + 14, FLOOR + 92)], cool,
                         30 if s.night else 26))

    def round_window(s, cx, cy, r):
        s.ell(cx - r - 4, cy - r - 4, 2 * r + 9, 2 * r + 9, '#6a4030', O)

        def glass(cv):
            layer = Canvas(2 * r + 1, 2 * r + 1)
            s._sky(layer, 0, 0, 2 * r + 1, 2 * r + 1)
            if s.night:  # the moon
                layer.ell(r + 2, 5, 13, 13, '#fff4c8')
                layer.ell(r + 6, 4, 11, 11, '#2e3478')
            mask = Image.new('L', layer.im.size, 0)
            ImageDraw.Draw(mask).ellipse([0, 0, 2 * r, 2 * r], fill=255)
            cv.im.paste(layer.im, (cx - r, cy - r), mask)
            cv.d = ImageDraw.Draw(cv.im)
            cv.rect(cx - 1, cy - r, 2, 2 * r, '#6a4030')
            cv.rect(cx - r, cy + 4, 2 * r, 2, '#6a4030')

        s.bright.append(glass)
        cool = (110, 130, 230) if s.night else (255, 220, 170)
        s.shafts.append(([(cx - r, FLOOR), (cx + r, FLOOR), (cx + r + 30, FLOOR + 80),
                          (cx - r + 24, FLOOR + 80)], cool, 30))

    # --------------------------------------------------------------- lamps
    def andon(s, name, x, y):
        """A paper floor lamp; (x, y) is its foot."""
        s.shade(x - 9, y - 4, 20, 8)
        s.block(x - 6, y - 4, 13, 6)
        with s.stand(name, y + 1):
            s.box(x - 6, y - 22, 13, 20, '#fff0c8', O)
            for yy in (y - 16, y - 9):
                s.rect(x - 5, yy, 11, 1, '#c89058')
            s.rect(x - 7, y - 23, 15, 2, '#6a4030')
            s.rect(x - 7, y - 3, 15, 2, '#6a4030')
            for lx in (x - 6, x + 5):
                s.rect(lx, y - 1, 2, 3, '#6a4030')

            def paper(cv):
                cv.rect(x - 5, y - 21, 11, 18, '#ffe9a8' if s.night else '#fff0c8')
                for yy in (y - 16, y - 9):
                    cv.rect(x - 5, yy, 11, 1, '#e0a860')
                cv.rect(x - 1, y - 14, 3, 4, '#fffbe0')

            s.bright.append(paper)
        s.lamp_light(x, y - 2, 56, 40)
        s.glow(x, y - 12, 22, strength=0.9 if s.night else 0.35)

    def hanging_lantern(s, name, x, y, r=7, colour='#f06038', drop=0):
        with s.stand(name, HANGING):
            if drop:
                s.rect(x, y - r - drop, 1, drop, O)
            s.ell(x - r, y - r - 1, 2 * r + 1, 2 * r + 4, colour, O)
            s.box(x - 3, y - r - 3, 7, 3, '#6a4030', O)
            s.box(x - 3, y + r + 2, 7, 3, '#6a4030', O)

            def paper(cv):
                cv.ell(x - r + 1, y - r, 2 * r - 1, 2 * r + 2, colour)
                cv.ell(x - r + 3, y - r + 3, 2 * r - 5, 2 * r - 4, '#ffb050')
                cv.rect(x - 1, y - 2, 3, 6, '#fff0a8')
                for yy in (y - r // 2, y + r // 2 + 1):
                    cv.rect(x - r + 1, yy, 2 * r - 1, 1, '#c84838')

            s.bright.append(paper)
        s.lamp_light(x, y + 6, r * 6, r * 5, (170, 100, 56))
        s.glow(x, y, r * 2 + 6, (255, 150, 70), 0.8 if s.night else 0.3)

    def candles(s, name, x, y):
        """A three-candle stand; (x, y) is its foot."""
        s.shade(x - 8, y - 3, 18, 6)
        s.block(x - 7, y - 4, 16, 5)
        with s.stand(name, y + 1):
            s.rect(x, y - 18, 2, 18, '#b8903c')
            s.rect(x - 4, y - 1, 10, 2, '#e8b050')
            s.rect(x - 7, y - 19, 16, 2, '#e8b050')
            for dx, h in ((-7, 6), (-1, 9), (5, 6)):
                s.rect(x + dx, y - 19 - h, 3, h, '#fff0d0')

                def flame(cv, fx=x + dx, fy=y - 19 - h):
                    cv.rect(fx, fy - 3, 3, 3, '#ffb850')
                    cv.rect(fx + 1, fy - 4, 1, 3, '#ffe890')

                s.bright.append(flame)
        s.lamp_light(x + 1, y - 10, 52, 44, (190, 120, 64))
        s.glow(x + 1, y - 27, 20, strength=0.95)

    # --------------------------------------------------------------- furniture
    def counter(s, x, y, w, h=22, top='#c89068', front='#8a5434'):
        s.shade(x - 4, y + h - 6, w + 16, 12, 100)
        s.box(x, y, w, h, front, O)
        s.rect(x + 1, y + 1, w - 2, 6, top)
        s.rect(x + 1, y + 1, w - 2, 1, '#e0b078')
        s.rect(x + 1, y + 7, w - 2, 1, '#5c3424')
        for i in range(x + 16, x + w - 6, 22):
            s.rect(i, y + 9, 1, h - 11, '#5c3424')
            s.rect(i + 1, y + 9, 1, h - 11, '#a06c44')

    def low_table(s, x, y, w, h):
        s.shade(x - 3, y + h - 4, w + 12, 10)
        s.box(x, y, w, h, '#a87048', O)
        s.rect(x + 1, y + 1, w - 2, 2, '#c89068')
        for lx in (x + 2, x + w - 5):
            s.box(lx, y + h - 1, 4, 5, '#6a4030', O)

    def cushion(s, x, y, c='#a02c44'):
        s.shade(x - 1, y + 6, 22, 9, 70)
        s.poly([(x + 3, y), (x + 15, y), (x + 18, y + 3), (x + 18, y + 9), (x + 15, y + 12), (x + 3, y + 12),
                (x, y + 9), (x, y + 3)], c, O)
        s.blend(x + 3, y + 1, 13, 2, '#ffffff', 60)
        s.blend(x + 2, y + 9, 15, 3, '#201030', 80)
        s.rect(x + 8, y + 5, 3, 2, '#e8b050')

    def crate(s, x, y, w=28, h=24, mark=None):
        s.shade(x - 2, y + h - 6, w + 10, 12)
        s.box(x, y, w, h, '#b07c48', O)
        s.rect(x + 1, y + 1, w - 2, 5, '#c89060')
        for i in (x + 3, x + w - 5):
            s.rect(i, y + 6, 2, h - 8, '#8a5434')
        s.rect(x + 1, y + 6, w - 2, 1, '#70442c')
        cx, cy = x + w // 2, y + 7 + (h - 8) // 2
        if mark == 'sun':
            s.ell(cx - 5, cy - 5, 11, 11, '#c84838', O)
        elif mark == 'wave':
            for k in range(3):
                s.line([(cx - 7, cy - 3 + k * 4), (cx - 3, cy - 6 + k * 4), (cx + 2, cy - 3 + k * 4),
                        (cx + 7, cy - 6 + k * 4)], '#2c5c8c')
        elif mark == 'flower':
            for dx, dy in ((0, -4), (4, -1), (2, 4), (-2, 4), (-4, -1)):
                s.ell(cx + dx - 2, cy + dy - 2, 5, 5, '#d86890')
            s.rect(cx - 1, cy - 1, 3, 3, '#ffd064')

    def jar(s, x, y, c, lid='#6a4030', w=11, h=13):
        s.box(x, y, w, h, c, O)
        s.rect(x + 2, y + 2, 2, h - 5, '#fff4e4')
        s.box(x + 1, y - 2, w - 2, 4, lid, O)

    def sack(s, x, y, c='#c8a870'):
        s.shade(x - 2, y + 12, 24, 9)
        s.ell(x, y + 2, 20, 18, c, O)
        s.box(x + 6, y - 2, 8, 6, c, O)
        s.rect(x + 5, y + 3, 10, 2, '#8a5434')

    def bucket(s, x, y, fill='#4c6cac'):
        s.shade(x - 3, y + 10, 24, 8)
        s.poly([(x, y + 3), (x + 16, y + 3), (x + 14, y + 16), (x + 2, y + 16)], '#a8703c', O)
        s.ell(x, y, 17, 8, '#c89060', O)
        s.ell(x + 2, y + 1, 13, 5, fill)
        s.rect(x + 2, y + 10, 13, 1, '#5c3424')

    def board(s, x, y, w, h, c='#fff0cc'):
        s.box(x, y, w, h, '#6a4030', O)
        s.box(x + 3, y + 3, w - 6, h - 6, c, O)

    # --------------------------------------------------------------- people
    def person(s, x, y, facing=0, bun=False, apron=None, band=None, closed=False, **look):
        """Someone standing, with (x, y) between the feet."""
        ox, oy = x - 8, y - 25
        still(s, ox, oy, facing, shadow=False, **look)
        hair = look.get('hair', '#2e2436')
        if bun:
            s.ell(ox + 4, oy + 0, 8, 7, hair, O)
            s.rect(ox + 5, oy + 5, 6, 1, hair)
            s.rect(ox + 5, oy + 4, 6, 1, '#e8b050')
        if band:
            s.rect(ox + 3, oy + 9, 10, 2, band)
        if apron and facing == 0:
            s.rect(ox + 5, oy + 17, 6, 5, apron)
            s.rect(ox + 4, oy + 16, 8, 1, '#8a5434')
        if closed:
            for ex in (ox + 5, ox + 10):
                s.rect(ex, oy + 11, 1, 2, '#f4c7a1')
                s.rect(ex - 1, oy + 12, 2, 1, O)


# ====================================================================== light
def _field(room):
    """The colour the room is multiplied by, at every pixel: its air plus the pools of lamp light."""
    yy, xx = np.mgrid[0:H, 0:W]
    bayer = (np.array(BAYER)[yy % 4, xx % 4] + 0.5) / 16 - 0.5
    light = np.empty((H, W, 3), np.float32)
    light[:] = NIGHT_AIR if room.night else DAY_AIR
    strength = 1.0 if room.night else DAY_LAMPS
    for x, y, rx, ry, rgb in room.lamps:
        d = np.sqrt(((xx - x) / rx) ** 2 + ((yy - y) / ry) ** 2)
        level = np.minimum(1, np.floor(np.maximum(0, 1 - d) * 8 + bayer * 0.3 + 0.6) / 6)
        light += level[..., None] * np.array(rgb, np.float32) * strength
    return np.minimum(light, 255)


def lit_layers(room):
    """Every layer of the room as it looks under its light: name -> (image, depth). The ground is first."""
    field = _field(room)

    def light(image, bright):
        pixels = np.asarray(image, np.float32)
        out = pixels.copy()
        out[..., :3] = pixels[..., :3] * field / 255
        cv = Canvas(W, H)
        cv.im = Image.fromarray(out.round().astype(np.uint8), 'RGBA')
        cv.d = ImageDraw.Draw(cv.im)
        for draw in bright:
            draw(cv)
        return cv.im

    layers = {'ground': (light(room.ground, room.ground_bright), -1)}
    for name, (image, bright, depth) in room.standing.items():
        layers[name] = (light(image, bright), depth)
    return layers


def shafts(room):
    """The shafts of light in one picture, to be screened over the room: clear where there is none."""
    yy, xx = np.mgrid[0:H, 0:W]
    bayer = (np.array(BAYER)[yy % 4, xx % 4] + 0.5) / 16 - 0.5
    added = np.zeros((H, W, 3), np.float32)
    for points, rgb, alpha in room.shafts:
        mask = Image.new('L', (W, H), 0)
        ImageDraw.Draw(mask).polygon(points, fill=255)
        top, bottom = min(p[1] for p in points), max(p[1] for p in points)
        ramp = np.clip((bottom - yy) / max(1, bottom - top) + bayer * 0.25, 0, 1)
        ramp = np.ceil(ramp * 4) / 4
        add = (np.asarray(mask, np.float32) / 255 * ramp * (alpha / 100))[..., None] * np.array(rgb, np.float32)
        added = 255 - (255 - added) * (255 - add) / 255
    # A colour at an opacity, so that transparent pixels add nothing.
    strength = added.max(axis=2)
    out = np.zeros((H, W, 4), np.uint8)
    out[..., :3] = np.where(strength[..., None] > 0, added * 255 / np.maximum(strength, 1e-6)[..., None], 0).round()
    out[..., 3] = strength.round()
    out[out[..., 3] == 0] = 0
    return Image.fromarray(out, 'RGBA')


__all__ = ['C', 'Canvas', 'Room', 'DARK', 'DOOR', 'FLOOR', 'HANGING', 'LIP', 'O', 'RX0', 'RX1', 'SHAFTS',
           'TOP', 'W', 'H', 'lit_layers', 'shafts']
