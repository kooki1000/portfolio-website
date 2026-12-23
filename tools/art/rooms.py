"""Draws the insides of the six buildings that can be entered: one sheet of pictures for each, into
src/assets/game/, and where everything stands into src/game/data/rooms.json.

    python3 -B tools/art/rooms.py

It borrows sprites from the town's atlas, so run it after build.py. Their design is docs/interiors.md.
Change the rooms here (and in room_kit.py), never in the output files.
"""
import json
import random

import numpy as np
from PIL import Image, ImageDraw

from room_kit import (ART, C, DAY_AIR, DAY_LAMPS, DOOR, FLOOR, H, HANGING, LIP, NIGHT_AIR, O, ROOT, RX0,
                      RX1, SHAFTS, TOP, W, Canvas, Room, lit_layers, shafts)

DATA = ROOT / 'src' / 'game' / 'data' / 'rooms.json'

NOVICE = dict(hair='#d8b090', shirt='#8c8098', pants='#4a3a58')
INNKEEPER = dict(hair='#2e2436', shirt='#a84c6c', pants='#5a3a58')
SHOPKEEPER = dict(hair='#40302c', shirt='#48689c', pants='#34344c')
TEAMASTER = dict(hair='#d8d0e8', shirt='#3c6c54', pants='#3a3448')
GRANNY = dict(hair='#e8e4f0', shirt='#6a5a98', pants='#4a3a58')
APPRENTICE = dict(hair='#241c30', shirt='#c86830', pants='#2c2c48')

# The Great Lantern's four faces: merge, fireworks, koi, wishes.
PANELS = ['#f09c38', '#e06048', '#58b0c8', '#8cbc58']
PANELS_LIT = ['#ffc860', '#ff8c6c', '#90e8ff', '#c8f08c']
# How far down it hangs before all four faces are lit, and how far it then rises.
LANTERN_LOW, LANTERN_HIGH = 78, 62


# ====================================================================== 1. temple hall
def lantern_face(x, i):
    """The left and right edges of face i."""
    return x - 25 + round(i * 51 / 4), x - 25 + round((i + 1) * 51 / 4)


def lantern_paper(x, y, size, lit, ribs):
    """The great lantern's paper by itself, the faces numbered in `lit` glowing, and its outline as a mask."""
    round_body = (x - 25, y - 28, x + 25, y + 29)
    layer = Canvas(*size)
    for i in range(4):
        x0, x1 = lantern_face(x, i)
        on = i in lit
        layer.rect(x0, y - 28, x1 - x0, 58, PANELS_LIT[i] if on else ['#b8a8b0', '#a898a4'][i % 2])
        if on:
            layer.rect(x0 + 3, y - 16, x1 - x0 - 6, 34, '#fff4c0')
            layer.rect(x0 + 2, y - 28, x1 - x0 - 4, 5, PANELS[i])
        layer.rect(x0, y - 28, 1, 58, O)
    for yy in range(y - 20, y + 28, 9):
        layer.rect(x - 25, yy, 51, 1, '#c84838' if ribs else '#80687c')
    # each face carries the mark of its game
    ink = '#80283c'
    mx = x - 19  # merge: two lanterns touching
    layer.ell(mx - 4, y - 2, 5, 6, ink)
    layer.ell(mx, y - 4, 6, 8, ink)
    mx = x - 6  # fireworks: a burst
    for dx, dy in ((0, -5), (0, 5), (-5, 0), (5, 0), (-3, -3), (3, 3), (3, -3), (-3, 3), (0, 0)):
        layer.rect(mx + dx, y + dy, 2, 2, ink)
    mx = x + 7  # koi
    layer.ell(mx - 4, y - 3, 8, 6, ink)
    layer.poly([(mx + 3, y), (mx + 6, y - 3), (mx + 6, y + 3)], ink)
    mx = x + 19  # wish tag
    layer.rect(mx - 2, y - 5, 5, 11, ink)
    layer.rect(mx, y - 8, 1, 3, ink)
    mask = Image.new('L', layer.im.size, 0)
    ImageDraw.Draw(mask).ellipse(round_body, fill=255)
    ImageDraw.Draw(layer.im).ellipse(round_body, outline=C(O))
    return layer.im, mask


def lit_face(x, y, i):
    """Face i alone, glowing: the game lays it over the hanging lantern once game i's stamp is won."""
    paper, mask = lantern_paper(x, y, (W, H), (i,), True)
    x0, x1 = lantern_face(x, i)
    mine = Image.new('L', mask.size, 0)
    mine.paste(mask.crop((x0, 0, x1, H)), (x0, 0))
    face = Image.new('RGBA', mask.size)
    face.paste(paper, (0, 0), mine)
    return face


def great_lantern(r, x, y, stamps):
    """
    The town's great lantern, (x, y) its centre. Face i glows once game i's stamp is won. With all
    four it is painted lit; with fewer it is painted unlit, and the game adds the faces that glow.
    """
    r.box(x - 16, y - 32, 33, 7, '#6a4030', O)
    r.box(x - 16, y + 27, 33, 7, '#6a4030', O)
    r.rect(x - 14, y - 31, 29, 2, '#e8b050')
    r.rect(x - 14, y + 30, 29, 2, '#e8b050')

    def body(cv, lit):
        paper, mask = lantern_paper(x, y, cv.im.size, lit, stamps > 0)
        cv.im.paste(paper, (0, 0), mask)
        cv.d = ImageDraw.Draw(cv.im)

    body(r, ())
    if stamps == 4:
        r.bright.append(lambda cv: body(cv, range(4)))
    if stamps:
        r.lamp_light(x, y + 30, 40 + 28 * stamps, 36 + 22 * stamps,
                     (44 + 24 * stamps, 30 + 16 * stamps, 20 + 8 * stamps))
        r.glow(x, y, 30 + 9 * stamps, (255, 190, 100), 0.2 + 0.17 * stamps)


def temple(night, lit=0):
    r = Room(night, seed=11)
    r.brick_wall()
    r.stone(RX0, FLOOR, RX1 - RX0, LIP - FLOOR)

    # the stained-glass window behind the great lantern
    r.ell(198, 18, 85, 84, '#e8b050', O)
    r.box(198, 58, 85, 42, '#e8b050', O)
    r.rect(199, 56, 83, 6, '#e8b050')

    def stained(cv):
        layer = Canvas(cv.w, cv.h)
        cols = (['#4858a8', '#6c58a8', '#3c6c9c', '#8c5888', '#3c7c80'] if night
                else ['#58a8d0', '#c86080', '#e0a850', '#8c68c8', '#50b8a0'])
        layer.rect(202, 22, 77, 76, '#2c2250')
        for row, yy in enumerate(range(22, 100, 8)):
            for k, xx in enumerate(range(202 - (row % 2) * 4, 282, 8)):
                layer.poly([(xx + 4, yy), (xx + 8, yy + 4), (xx + 4, yy + 8), (xx, yy + 4)],
                           cols[(row * 2 + k) % len(cols)])
        layer.rect(239, 22, 2, 76, '#e8b050')
        layer.rect(202, 60, 77, 2, '#e8b050')
        mask = Image.new('L', layer.im.size, 0)
        d = ImageDraw.Draw(mask)
        d.ellipse([202, 22, 278, 96], fill=255)
        d.rectangle([202, 59, 278, 97], fill=255)
        d.rectangle([0, 98, cv.w, cv.h], fill=0)
        cv.im.paste(layer.im, (0, 0), mask)
        cv.d = ImageDraw.Draw(cv.im)
        # the rope, which the lantern hides as far down as it hangs
        cv.rect(239, TOP + 9, 2, LANTERN_LOW - 32 - TOP - 9, O)

    r.bright.append(stained)
    moon = (90, 130, 230) if night else (200, 170, 255)
    r.shafts.append(([(212, FLOOR), (268, FLOOR), (322, 250), (158, 250)], moon, 24))

    # banners
    for x, cloth in ((150, '#a02c44'), (308, '#2c5c8c')):
        r.rect(x - 2, 28, 26, 2, '#e8b050')
        r.poly([(x, 30), (x + 21, 30), (x + 21, 82), (x + 11, 74), (x, 82)], cloth, O)
        r.ell(x + 5, 40, 12, 12, '#e8b050', O)
        r.ell(x + 8, 43, 6, 6, cloth)

    # the dais
    for y, w in ((104, 108), (114, 124), (124, 140)):
        r.box(240 - w // 2, y, w, 11, '#9c8cc0', O)
        r.rect(240 - w // 2 + 1, y + 1, w - 2, 2, '#d0c4ec')
    r.shade(176, 128, 140, 14, 70)
    r.block(170, FLOOR, 140, 30)

    # the carpet from the door to the dais
    r.rect(216, 135, 48, LIP - 135, '#a02c44')
    for x in (216, 261):
        r.rect(x, 135, 3, LIP - 135, '#e8b050')
    for y in range(156, LIP - 12, 30):
        r.poly([(240, y - 7), (248, y), (240, y + 7), (232, y)], None, '#e8b050')
        r.rect(238, y - 1, 4, 3, '#e8b050')

    # the lantern's stand, then the lantern, which lifts when all four faces are lit
    r.box(229, 112, 23, 8, '#c84838', O)
    r.box(224, 118, 33, 6, '#e8b050', O)
    with r.stand('lantern', 135):
        great_lantern(r, 240, LANTERN_HIGH if lit == 4 else LANTERN_LOW, lit)

    # offering box
    r.shade(220, 154, 46, 10)
    r.block(224, 150, 32, 12)
    with r.stand('offering', 163):
        r.box(224, 142, 32, 20, '#8a5434', O)
        r.rect(225, 143, 30, 5, '#c89068')
        for i in range(228, 254, 5):
            r.rect(i, 143, 2, 5, '#3c2430')
        r.box(234, 151, 12, 8, '#e8b050', O)

    # pillars
    for x in (112, 352):
        r.shade(x - 8, 180, 40, 14, 110)
        r.block(x - 5, 180, 27, 11)
        with r.stand(f'pillar{x}', 191):
            r.box(x, 56, 17, 130, '#8c7cb0', O)
            r.rect(x + 3, 58, 3, 126, '#d0c4ec')
            r.rect(x + 12, 58, 3, 126, '#5c4c88')
            for y in (50, 182):
                r.box(x - 5, y, 27, 9, '#9c8cc0', O)
                r.rect(x - 4, y + 1, 25, 2, '#d0c4ec')

    # a shelf of small spare lanterns, on the left
    r.shade(40, 168, 70, 12)
    r.block(40, 158, 62, 14)
    with r.stand('spares', 173):
        r.box(40, 142, 62, 30, '#6a4030', O)
        r.rect(41, 143, 60, 3, '#a87048')
        for i, n in enumerate((0, 1, 0)):
            r.atlas(['merge0', 'merge1'][n], 52 + i * 19, 136 if n else 139)
        for i in range(3):
            r.atlas('merge0', 52 + i * 19, 161)

    # the bell in its wooden frame, on the right
    r.shade(384, 178, 68, 14, 100)
    r.block(368, 170, 82, 14)
    with r.stand('bell', 185):
        for x in (388, 434):
            r.box(x, 118, 7, 66, '#8a3040', O)
            r.rect(x + 1, 119, 2, 64, '#c84838')
        r.box(368, 112, 82, 9, '#8a3040', O)
        r.rect(369, 113, 80, 2, '#c84838')
        r.rect(413, 121, 3, 8, O)
        r.ell(399, 126, 31, 24, '#b09850', O)
        r.box(399, 137, 31, 28, '#b09850', O)
        r.rect(400, 135, 29, 6, '#b09850')
        r.rect(404, 134, 4, 28, '#e0cc80')
        r.rect(400, 146, 29, 2, '#7c6430')
        r.box(396, 163, 37, 6, '#9c8444', O)
        r.ell(411, 151, 7, 7, '#e0cc80', O)
        r.box(368, 148, 24, 7, '#a87048', O)  # the striking log
        for x in (373, 386):
            r.rect(x, 121, 1, 27, '#c8a870')

    for name, x, y in (('candlesNW', 170, 150), ('candlesNE', 310, 150), ('candlesSW', 72, 236),
                       ('candlesSE', 408, 236)):
        r.candles(name, x, y)

    if night:
        # the novice has gone to see the lights; only the broom is left by the door
        r.block(264, 272, 18, 10)
        with r.stand('broom', 283):
            r.line([(280, 236), (272, 270)], '#a87048', 2)
            r.poly([(268, 268), (278, 270), (280, 282), (262, 279)], '#c89c48', O)
    else:
        r.shade(86, 206, 18, 7)
        r.block(87, 204, 14, 7)
        with r.stand('novice', 210):
            r.person(94, 209, 3, **NOVICE)
            r.line([(100, 196), (112, 212)], '#a87048', 2)
            r.poly([(108, 208), (116, 206), (122, 216), (110, 219)], '#c89c48', O)

    r.frame(side='#2c2250', edge='#8c7cb0')
    r.walls()

    r.spot('lantern', 240, 144, 30, (214, 48, 52, 64))
    r.spot('bell', 408, 196, 30, (388, 120, 56, 64), verb='Ring')
    r.spot('offering', 240, 176, 22, (224, 140, 32, 24))
    r.spot('spares', 72, 186, 28, (40, 126, 62, 46))
    if night:
        r.spot('broom', 292, 262, 22, (260, 234, 24, 48))
    else:
        r.spot('novice', 96, 228, 26, (86, 184, 18, 28), verb='Talk')
    return r


# ====================================================================== 2. inn
def futon(r, x, y, cover, sleeper=False):
    r.shade(x - 2, y + 52, 46, 8, 60)
    r.box(x, y, 40, 58, '#f4ecd8', O)
    r.box(x + 9, y + 4, 22, 11, '#ffffff', O)
    if sleeper:
        r.ell(x + 12, y + 8, 16, 14, '#f4c7a1', O)
        r.ell(x + 12, y + 6, 16, 9, '#5a3028', O)
        for ex in (x + 16, x + 22):
            r.rect(ex, y + 17, 3, 1, O)
    r.box(x + 1, y + 21 if sleeper else y + 26, 38, 36 if sleeper else 31, cover, O)
    r.rect(x + 2, (y + 22) if sleeper else (y + 27), 36, 5, '#fff0cc')
    for py in range(y + 36, y + 54, 9):
        for px in range(x + 6, x + 34, 10):
            r.rect(px + (py % 2) * 3, py, 3, 2, '#ffd064')


def inn(night):
    r = Room(night, seed=23)
    r.plaster_wall(posts=(24, 112, 258, 360, 450))
    r.planks(RX0, FLOOR, RX1 - RX0, LIP - FLOOR)

    # raised tatami with the guests' bedding, on the right
    r.shade(268, 184, 188, 16, 90)
    r.tatami(272, FLOOR, RX1 - 272, 84)
    r.box(268, 186, RX1 - 268, 8, '#8a5434', O)
    r.rect(269, 187, RX1 - 270, 2, '#c89068')
    r.rect(268, FLOOR, 4, 84, '#8a5434')
    futon(r, 292, 112, '#4a5cc0')
    futon(r, 346, 112, '#a84c6c', sleeper=night)
    futon(r, 400, 112, '#3c6c54')
    r.block(268, FLOOR, RX1 - 268, 90)

    # the plaque: full tonight
    r.board(196, 40, 44, 24, '#fff0cc')
    r.word(202, 44, '満室', '#80283c')

    # key rack: every key is out
    r.board(124, 46, 62, 36, '#a87048')
    for row in range(2):
        for col in range(5):
            x, y = 131 + col * 11, 54 + row * 13
            r.rect(x, y, 3, 2, '#ffd064')
            r.rect(x + 1, y + 2, 1, 3, O)

    r.round_window(286, 56, 22)

    # star chart, hung where the telescope can look past it
    r.box(376, 30, 62, 46, '#1c2458', O)
    r.rect(375, 28, 64, 3, '#e8b050')
    r.rect(375, 75, 64, 3, '#e8b050')
    stars = [(384, 62), (394, 46), (408, 52), (420, 38), (428, 60), (412, 68)]
    for a, b in zip(stars, stars[1:]):
        r.line([a, b], '#6c78b8')
    for x, y in stars:
        r.rect(x - 1, y - 1, 3, 3, '#ffe39a')
    r.ell(384, 35, 9, 9, '#48a8d8', O)

    # front desk with the guest book, the innkeeper behind it
    with r.stand('keeper', 130):
        r.person(136, 129, 0, bun=True, apron='#f0e0c8', **INNKEEPER)
    r.block(116, FLOOR, 84, 48)
    with r.stand('desk', 153):
        r.counter(118, 124, 80, 28)
        r.box(150, 119, 30, 13, '#fff4e4', O)
        r.rect(165, 120, 1, 11, '#8a7884')
        for y in (122, 125, 128):
            r.rect(153, y, 9, 1, '#5a3a6c')
            r.rect(168, y, 9 - (y == 128) * 5, 1, '#5a3a6c')
        r.line([(181, 130), (187, 118)], '#2a1c30')
        r.ell(184, 122, 11, 9, '#e8b050', O)
        r.rect(189, 119, 2, 3, O)

    # the telescope
    r.shade(248, 158, 38, 10)
    r.block(250, 150, 30, 12)
    with r.stand('telescope', 163):
        for dx in (-12, 0, 12):
            r.line([(264, 134), (264 + dx, 162)], '#6a4030', 2)
        r.poly([(250, 138), (254, 144), (286, 116), (281, 109)], '#b09850', O)
        r.line([(254, 138), (279, 116)], '#e0cc80')
        r.poly([(280, 107), (288, 117), (292, 113), (284, 103)], '#8c7430', O)

    # shoe rack by the wall: sandals, boots, cloth shoes
    r.shade(36, 190, 84, 12)
    r.block(36, 170, 76, 22)
    with r.stand('shoes', 193):
        r.box(36, 142, 76, 50, '#6a4030', O)
        for y in (162, 186):
            r.rect(37, y, 74, 4, '#a87048')
        for dx in (0, 9):  # straw sandals
            r.ell(43 + dx, 151, 7, 11, '#e0b860', O)
            r.rect(45 + dx, 153, 3, 1, '#c84838')
        for dx in (0, 9):  # boots
            r.box(66 + dx, 147, 7, 15, '#3c3448', O)
            r.box(66 + dx, 157, 9, 5, '#3c3448', O)
        for dx in (0, 10):  # embroidered cloth shoes
            r.ell(89 + dx, 154, 9, 8, '#c84838', O)
            r.rect(92 + dx, 156, 3, 2, '#ffd064')
        for i, c in enumerate(['#48689c', '#f0e0c8', '#8a5434']):
            for dx in (0, 9):
                r.box(43 + i * 23 + dx, 176, 8, 10, c, O)

    # travellers' luggage
    r.shade(40, 244, 80, 12)
    r.block(42, 230, 64, 24)
    with r.stand('luggage', 255):
        r.box(42, 214, 34, 30, '#8c5c44', O)
        r.rect(43, 222, 32, 3, '#e8b050')
        r.box(52, 209, 14, 6, '#6a4030', O)
        r.box(78, 228, 28, 18, '#2c5c8c', O)
        r.rect(84, 228, 3, 18, '#f0e0c8')
        r.ell(52, 236, 22, 18, '#a84c6c', O)
        r.rect(60, 234, 6, 5, '#f0e0c8')

    # a table for late tea
    r.cushion(318, 214, '#2c5c8c')
    r.cushion(400, 214, '#2c5c8c')
    r.block(342, 222, 52, 14)
    with r.stand('teaTable', 241):
        r.low_table(342, 214, 52, 22)
        r.ell(358, 208, 16, 14, '#3c3448', O)
        r.rect(372, 213, 6, 2, O)
        for x in (348, 380):
            r.jar(x, 216, '#f0f0ff', '#8c8090', 7, 7)

    r.andon('lampDesk', 104, 132)
    r.andon('lampHall', 254, 224)
    r.andon('lampSide', 432, 250)
    r.frame()
    r.mat(214, 266, 52, 18, '#2c5c8c')
    r.walls()

    r.spot('keeper', 138, 168, 28, (126, 100, 20, 26), verb='Talk')
    r.spot('book', 172, 168, 20, (150, 117, 30, 17))
    r.spot('telescope', 252, 178, 24, (250, 104, 44, 58))
    r.spot('shoes', 82, 208, 26, (36, 142, 76, 50))
    r.spot('luggage', 126, 242, 24, (40, 208, 68, 40))
    return r


# ====================================================================== 3. item shop
def small_lantern(r, x, y, c):
    r.ell(x, y, 11, 13, c, O)
    r.box(x + 3, y - 2, 5, 3, '#6a4030', O)
    r.box(x + 3, y + 12, 5, 3, '#6a4030', O)
    r.rect(x + 2, y + 4, 7, 1, '#c84838')
    r.rect(x + 2, y + 8, 7, 1, '#c84838')
    r.rect(x + 4, y + 5, 2, 3, '#ffe8a0')


def shop(night):
    r = Room(night, seed=37)
    r.plaster_wall(posts=(24, 112, 170, 348, 450))
    r.planks(RX0, FLOOR, RX1 - RX0, LIP - FLOOR, ('#94643c', '#9c6840', '#8c5c38'))

    # shelves of stock: full by day, nearly bare after dusk
    r.box(176, 28, 170, 72, '#5c3424', O)
    keep = {(0, 2), (1, 5), (2, 0)}
    cols = ['#f09c38', '#ffd064', '#f06038', '#f0a0b8', '#ffb040']
    for k in range(9):
        if not night or (0, k) in keep:
            small_lantern(r, 182 + k * 18, 34, cols[k % 5])
    for k in range(8):
        if not night or (1, k) in keep:
            r.jar(183 + k * 20, 61, ['#48689c', '#38888a', '#b85040', '#8c7cb0'][k % 4])
    for k in range(6):
        x = 182 + k * 27
        if not night or (2, k) in keep:
            if k % 2:
                r.box(x, 85, 20, 9, '#c8a870', O)
                r.rect(x + 9, 85, 2, 9, '#8a5434')
            else:
                r.ell(x + 2, 82, 15, 13, '#c89c48', O)
                r.ell(x + 6, 85, 7, 6, '#5c3424', O)
    for y in (51, 75, 95):
        r.box(176, y, 170, 5, '#a87048', O)

    # window with blue glass floats
    def floats(cv):
        for x, y, rad in ((10, 14, 7), (25, 24, 9), (36, 10, 5)):
            cv.line([(x, 0), (x, y - rad)], '#c8a870')
            cv.ell(x - rad, y - rad, 2 * rad, 2 * rad, '#58b8d8', O)
            cv.rect(x - rad + 3, y - rad + 2, 3, 2, '#d8faff')

    r.window(120, 46, 44, 38, floats)
    r.glow(146, 68, 34, (110, 210, 255), 0.9 if night else 0.35)

    # the price board
    r.board(42, 46, 68, 42, '#fff0cc')
    r.word(60, 49, '提灯', '#80283c')
    r.word(48, 66, '三つ10G', '#2a1c30')

    # a map with three ports, each tied to the town by red thread
    r.box(360, 30, 76, 58, '#6a4030', O)
    r.box(363, 33, 70, 52, '#d8c8a0', O)
    r.poly([(364, 34), (392, 34), (386, 46), (374, 50), (364, 64)], '#8cac68')
    r.poly([(432, 34), (414, 36), (420, 52), (432, 58)], '#8cac68')
    r.poly([(400, 84), (410, 68), (432, 74), (432, 84)], '#8cac68')
    r.ell(394, 56, 8, 8, '#f09c38', O)
    for x, y, c in ((374, 42, '#c84838'), (424, 45, '#2c5c8c'), (419, 76, '#d86890')):
        r.line([(398, 60), (x, y)], '#c84838')
        r.ell(x - 3, y - 3, 7, 7, c, O)

    # counter: abacus, ledger, scale
    with r.stand('keeper', 132):
        r.person(236, 131, 0, band='#f6f1e8', apron='#3c6c54', **SHOPKEEPER)
    r.block(162, FLOOR, 146, 52)
    with r.stand('counter', 157):
        r.counter(164, 126, 140, 30)
        r.box(174, 120, 34, 15, '#8a5434', O)
        for y in (123, 127, 131):
            r.rect(176, y, 30, 1, '#4a2c28')
            for x in (178, 182, 188, 196, 200):
                r.rect(x + (y % 3), y - 1, 3, 3, '#ffd064')
        r.box(256, 121, 30, 13, '#fff4e4', O)
        r.rect(270, 122, 1, 11, '#8a7884')
        for y in (124, 127, 130):
            r.rect(259, y, 8, 1, '#5a3a6c')
            r.rect(274, y, 8, 1, '#5a3a6c')
        r.rect(294, 108, 2, 22, '#b09850')
        r.rect(284, 108, 22, 2, '#b09850')
        for x in (284, 305):
            r.line([(x, 109), (x - 4, 118)], '#2a1c30')
            r.line([(x, 109), (x + 4, 118)], '#2a1c30')
            r.ell(x - 5, 116, 11, 5, '#e0cc80', O)

    # barrels, sacks and rolled mats on the left
    r.block(44, 150, 38, 22)
    with r.stand('barrels', 173):
        for x, y in ((44, 128), (60, 140)):
            r.shade(x - 2, y + 26, 28, 10)
            r.box(x, y, 22, 32, '#a8703c', O)
            r.ell(x, y - 4, 22, 10, '#c89060', O)
            for yy in (y + 8, y + 22):
                r.rect(x + 1, yy, 20, 2, '#4a2c28')
    r.block(42, 198, 42, 26)
    with r.stand('sacks', 226):
        r.sack(42, 186)
        r.sack(64, 192, '#b89860')
        r.sack(50, 206)
    r.block(92, 158, 26, 12)
    with r.stand('rolls', 171):
        for k, c in enumerate(['#e0b860', '#c89c48', '#e0b860']):
            r.box(92 + k * 9, 124, 8, 46, c, O)
            r.ell(92 + k * 9, 121, 8, 7, '#9c7430', O)

    # crates off the boats, each with its port's mark
    r.block(362, 162, 72, 40)
    with r.stand('crates', 203):
        r.crate(362, 142, 34, 30, 'sun')
        r.crate(400, 142, 34, 30, 'wave')
        r.crate(382, 170, 36, 32, 'flower')
    if not night:
        r.block(420, 198, 30, 16)
        with r.stand('crate', 215):
            r.crate(420, 188, 30, 26, 'wave')

    # a rack of paper umbrellas and fans
    r.shade(330, 232, 58, 10)
    r.block(336, 222, 46, 14)
    with r.stand('umbrellas', 237):
        r.box(336, 214, 46, 22, '#6a4030', O)
        for k, c in enumerate(['#c84838', '#2c5c8c', '#d89a38']):
            x = 347 + k * 13
            r.line([(x, 224), (x, 190)], '#6a4030', 2)
            r.poly([(x, 194), (x + 6, 214), (x - 5, 214)], c, O)
            r.rect(x - 2, 206, 5, 1, '#fff0cc')
            r.line([(x, 190), (x + 3, 188), (x + 5, 191)], '#2a1c30')

    r.hanging_lantern('lanternW', 132, 116, 7, '#f06038', 20)
    r.hanging_lantern('lanternE', 344, 116, 7, '#f09c38', 20)
    r.andon('lamp', 106, 250)
    r.frame()
    r.mat(214, 266, 52, 18, '#38684c')
    r.walls()

    r.spot('keeper', 236, 172, 26, (226, 104, 20, 24), verb='Talk')
    r.spot('ledger', 276, 172, 20, (256, 118, 30, 18))
    r.spot('price', 80, 120, 26, (42, 46, 68, 42))
    r.spot('map', 398, 122, 28, (360, 30, 76, 58))
    r.spot('crates', 398, 224, 26, (362, 142, 74, 60))
    r.spot('floats', 142, 120, 24, (120, 46, 44, 38))
    return r


# ====================================================================== 4. teahouse
def kettle(r, x, y):
    r.rect(x, TOP + 9, 1, y - 18 - TOP - 9, O)
    r.line([(x - 9, y - 6), (x, y - 20), (x + 9, y - 6)], '#3c3448', 2)
    r.ell(x - 11, y - 10, 23, 18, '#4c4458', O)
    r.box(x - 4, y - 13, 9, 4, '#3c3448', O)
    r.line([(x + 10, y - 2), (x + 17, y - 9)], '#4c4458', 3)
    r.rect(x - 7, y - 6, 4, 2, '#9888c0')
    for k, (dx, dy) in enumerate(((18, -13), (21, -19), (19, -25), (23, -31))):
        r.blendell(x + dx - 3 - k, y + dy - 2, 7 + k * 2, 5 + k, '#f0f0ff', 130 - k * 26)


def teahouse(night):
    r = Room(night, seed=41)
    r.plaster_wall(posts=(24, 116, 248, 312, 450))
    r.tatami(RX0, FLOOR, RX1 - RX0, 150)
    r.earth(RX0, 254, RX1 - RX0, LIP - 254)
    r.box(RX0, 250, RX1 - RX0, 7, '#8a5434', O)

    # the river window
    def river(cv):
        top, bottom = 30, 56
        cv.rect(0, top, cv.w, bottom - top, '#3c3c80' if night else '#6a62a0')
        local = random.Random(5)
        for _ in range(60):
            cv.rect(local.randrange(cv.w), local.randrange(top + 2, bottom), local.randrange(3, 10), 1,
                    local.choice(['#ffd890', '#f0a878', '#9888c0'] if night else ['#ffe0a0', '#f0a878', '#b8a8e0']))
        cv.rect(0, top - 2, cv.w, 3, '#8a7884')

    r.window(132, 32, 96, 56, river)
    r.glow(180, 64, 60, (120, 150, 255), 0.5 if night else 0.2)

    # the hanging scroll: three words, one sound
    r.box(266, 26, 36, 68, '#f4ecd8', O)
    r.rect(264, 24, 40, 4, '#6a4030')
    r.rect(264, 92, 40, 4, '#6a4030')
    r.rect(269, 30, 30, 60, '#fff8e8')
    for i, ch in enumerate('箸橋端'):
        r.word(276, 33 + i * 18, ch, '#2a1c30')

    # a flower in a vase
    r.box(316, 82, 13, 18, '#38888a', O)
    r.line([(322, 82), (318, 62)], '#4c7c38')
    r.line([(322, 82), (330, 68)], '#4c7c38')
    for x, y in ((315, 58), (327, 64)):
        r.ell(x, y, 8, 8, '#f09c38', O)
        r.rect(x + 3, y + 3, 2, 2, '#fff098')

    # shelves of tea jars
    r.box(340, 34, 100, 62, '#5c3424', O)
    cols = ['#4c8c50', '#8c5c44', '#48689c', '#b85040', '#6a5a98']
    for row in range(2):
        for k in range(5):
            x, y = 346 + k * 19, 40 + row * 28
            r.jar(x, y + 4, cols[(row * 2 + k) % 5], '#c89068', 13, 17)
            r.rect(x + 4, y + 10, 5, 6, '#fff0cc')
        r.box(340, 61 + row * 28, 100, 5, '#a87048', O)

    # the hearth
    def embers(cv):
        for x, y in ((232, 186), (241, 190), (252, 184), (238, 194), (249, 193), (245, 187)):
            cv.rect(x, y, 3, 2, '#ff8c3c')
            cv.rect(x + 1, y, 1, 1, '#ffe090')

    r.block(208, 168, 66, 38)
    with r.stand('hearth', 207):
        r.box(208, 160, 66, 46, '#6a4030', O)
        r.rect(209, 161, 64, 3, '#a87048')
        r.box(214, 166, 54, 34, '#9888a0', O)
        for x, y in ((228, 184), (238, 188), (248, 182), (234, 192), (246, 192)):
            r.ell(x, y, 11, 7, '#3c2430', O)
        r.bright.append(embers)
        kettle(r, 241, 170)
    r.lamp_light(241, 186, 70, 56, (190, 104, 50))
    r.glow(241, 186, 28, (255, 140, 60), 0.9 if night else 0.45)

    # go board at the left table
    r.cushion(52, 178)
    r.cushion(144, 178)
    r.block(78, 178, 60, 28)
    with r.stand('goTable', 206):
        r.low_table(78, 166, 60, 34)
        r.box(90, 168, 36, 30, '#e0b860', O)
        for i in range(1, 6):
            r.rect(90 + i * 6, 170, 1, 26, '#8a5434')
            r.rect(92, 168 + i * 5, 32, 1, '#8a5434')
        for x, y, c in ((95, 172, O), (101, 177, '#fff4e4'), (107, 172, O), (113, 182, '#fff4e4'), (101, 187, O)):
            r.ell(x, y, 6, 5, c, O)

    # the card table on the right
    r.cushion(320, 190, '#4a5cc0')
    r.cushion(408, 190, '#4a5cc0')
    r.cushion(364, 162, '#4a5cc0')
    r.cushion(364, 222, '#4a5cc0')
    r.block(360, 198, 28, 13)
    with r.stand('cardTable', 211):
        r.atlas('cardtable', 374, 210)
    if night:  # the cats come in after closing
        for name, sprite, x, y in (('catNorth', 'cat-w', 374, 178), ('catWest', 'cat-o', 340, 208),
                                   ('catEast', 'cat-g', 408, 208), ('catSouth', 'cat-b', 374, 238)):
            r.block(x - 6, y - 5, 12, 6)
            with r.stand(name, y):
                r.atlas(sprite, x, y)
    else:  # a score sheet left on the mat
        r.box(386, 214, 17, 20, '#fff4e4', O)
        for y in (218, 222, 226):
            r.rect(389, y, 11, 1, '#5a3a6c')
        for x, y in ((389, 229), (393, 229), (397, 229), (393, 232)):
            r.px(x, y, '#c84838')

    # the tea master, by the hearth by day, dozing on a cushion by night
    if night:
        r.cushion(182, 218, '#38684c')
        r.block(184, 218, 16, 10)
        with r.stand('dozing', 231):
            r.person(192, 224, 0, bun=True, closed=True, apron='#e4cca4', **TEAMASTER)
        with r.stand('asleep', HANGING):
            for x, y, s in ((203, 196, 3), (209, 189, 4), (216, 181, 5)):
                r.rect(x, y, s, 1, '#f0f0ff')
                r.line([(x + s - 1, y), (x, y + s - 1)], '#f0f0ff')
                r.rect(x, y + s - 1, s, 1, '#f0f0ff')
    else:
        r.shade(184, 186, 18, 7)
        r.block(185, 184, 14, 8)
        with r.stand('master', 191):
            r.person(192, 190, 3, bun=True, apron='#e4cca4', **TEAMASTER)

    r.andon('lampWest', 62, 132)
    r.andon('lampEast', 430, 140)
    r.frame()
    r.walls()

    if night:
        r.spot('dozing', 192, 244, 22, (182, 200, 22, 30))
    else:
        r.spot('master', 186, 212, 22, (182, 164, 20, 28), verb='Talk')
    r.spot('scroll', 284, 120, 26, (264, 24, 40, 72))
    r.spot('kettle', 241, 222, 20, (228, 148, 30, 34))
    r.spot('goBoard', 108, 224, 24, (78, 164, 60, 40))
    r.spot('cards', 340, 240, 30, (360, 192, 30, 44))
    return r


# ====================================================================== 5. farmhouse
def farmhouse(night):
    r = Room(night, seed=53)
    r.plaster_wall(posts=(24, 106, 192, 296, 380, 450))
    r.earth(RX0, FLOOR, 160, LIP - FLOOR)
    r.planks(184, FLOOR, RX1 - 184, LIP - FLOOR, ('#8c6040', '#946844', '#86583a'))
    r.box(178, FLOOR, 9, LIP - FLOOR, '#8a5434', O)
    r.rect(179, FLOOR, 2, LIP - FLOOR, '#c89068')

    # a beam hung with persimmons and radishes
    r.box(112, 26, 180, 6, '#6a4030', O)
    for k, x in enumerate((128, 146, 164, 182)):
        r.rect(x, 32, 1, 52, '#c8a870')
        for y in range(38 + (k % 2) * 4, 82, 11):
            r.ell(x - 4, y, 9, 9, '#f07830', O)
            r.rect(x - 1, y, 3, 2, '#4c7c38')
    for x in (212, 224, 236):
        r.rect(x + 2, 32, 1, 10, '#c8a870')
        r.poly([(x, 46), (x + 6, 46), (x + 4, 72), (x + 3, 76)], '#f4f0e0', O)
        r.poly([(x - 1, 46), (x + 1, 38), (x + 3, 44), (x + 5, 38), (x + 7, 46)], '#4c8c50', O)

    # a straw hat and a sickle on pegs
    r.ell(48, 44, 40, 22, '#e8c060', O)
    r.ell(58, 40, 20, 18, '#e8c060', O)
    r.rect(59, 52, 18, 2, '#c84838')
    r.line([(94, 46), (94, 76)], '#8a5434', 3)
    r.line([(94, 46), (104, 48), (108, 58)], '#b8acbc', 2)

    def fields(cv):
        cv.rect(0, 28, cv.w, 18, '#2c3c48' if night else '#8cac50')
        for y in (33, 38, 43):
            cv.rect(0, y, cv.w, 2, '#242c3c' if night else '#7a4c38')

    r.window(308, 42, 60, 42, fields)

    # the stove, with two pots, in the earth-floored kitchen
    def fire(cv):
        for x in (65, 111):
            cv.poly([(x + 1, 155), (x + 7, 143), (x + 9, 149), (x + 13, 145), (x + 15, 155)], '#ff8c3c')
            cv.poly([(x + 5, 155), (x + 8, 149), (x + 11, 155)], '#ffe090')

    r.shade(40, 156, 116, 14, 100)
    r.block(44, 132, 100, 32)
    with r.stand('stove', 165):
        r.box(44, 122, 100, 42, '#b08470', O)
        r.rect(45, 123, 98, 7, '#d0a890')
        for x in (58, 104):
            r.ell(x, 110, 30, 22, '#3c3448', O)
            r.ell(x + 2, 108, 26, 10, '#a8703c', O)
            r.box(x + 11, 104, 8, 5, '#6a4030', O)
            r.box(x + 7, 140, 17, 16, '#2a1c30', O)
        for k in range(3):
            r.blendell(64 + k * 3, 90 - k * 9, 12 + k * 3, 8 + k, '#f0f0ff', 110 - k * 32)
        r.bright.append(fire)
    r.lamp_light(94, 158, 80, 54, (190, 100, 46))
    r.glow(72, 150, 22, (255, 140, 60), 0.9 if night else 0.4)
    r.glow(118, 150, 22, (255, 140, 60), 0.9 if night else 0.4)

    # the water jar
    r.shade(38, 216, 46, 12)
    r.block(42, 200, 36, 24)
    with r.stand('jar', 225):
        r.ell(42, 180, 36, 44, '#4c6c7c', O)
        r.ell(46, 176, 28, 14, '#6c8c9c', O)
        r.ell(50, 178, 20, 9, '#2c4c8c')
        r.rect(54, 180, 9, 1, '#d8faff')
        r.rect(48, 194, 4, 14, '#7c9cac')
    r.glow(60, 182, 22, (110, 180, 255), 0.8 if night else 0.25)

    # baskets of vegetables
    for i, (x, y, veg) in enumerate(((100, 214, '#8cbc58'), (132, 228, '#f09c38'), (96, 244, '#c890d0'))):
        r.shade(x - 2, y + 14, 36, 9)
        r.block(x, y + 10, 30, 12)
        with r.stand(f'basket{i}', y + 23):
            r.box(x, y + 6, 30, 16, '#c89c48', O)
            for k in range(x + 3, x + 28, 5):
                r.rect(k, y + 8, 2, 12, '#9c7430')
            for dx, dy in ((1, 1), (9, -2), (18, 1), (6, 4), (14, 4)):
                r.ell(x + dx, y + dy, 11, 9, veg, O)

    # the sunken hearth
    def embers(cv):
        for x, y in ((283, 172), (290, 175), (300, 174), (309, 171)):
            cv.rect(x, y, 4, 2, '#ff8c3c')

    r.cushion(240, 154, '#2c5c8c')
    r.cushion(336, 154, '#2c5c8c')
    r.block(268, 150, 60, 36)
    with r.stand('hearth', 187):
        r.box(268, 142, 60, 44, '#6a4030', O)
        r.box(274, 148, 48, 32, '#9888a0', O)
        r.ell(282, 150, 32, 24, '#3c3448', O)
        r.ell(284, 148, 28, 11, '#a8703c', O)
        r.box(294, 144, 8, 5, '#6a4030', O)
        r.bright.append(embers)
    r.lamp_light(298, 170, 72, 56, (184, 108, 54))
    r.glow(298, 172, 26, (255, 140, 60), 0.8 if night else 0.35)

    # dumplings being folded
    r.cushion(350, 228, '#a84c6c')
    r.block(338, 204, 76, 22)
    with r.stand('dumplings', 231):
        r.low_table(338, 196, 76, 30)
        r.box(344, 198, 46, 22, '#e0b860', O)
        for row in range(3):
            for col in range(5):
                r.ell(347 + col * 8, 200 + row * 6, 8, 6, '#fff0d8', O)
        r.ell(393, 202, 18, 14, '#38888a', O)
        r.ell(396, 204, 12, 8, '#8cbc58')

    # a child's stair of blocks, with a wooden hero halfway up
    r.shade(380, 154, 64, 10)
    r.block(384, 136, 56, 22)
    cols = ['#c84838', '#ffd064', '#48a8d8', '#8cbc58', '#d86890']
    with r.stand('blocks', 159):
        for step in range(5):
            for level in range(step + 1):
                r.box(384 + step * 11, 148 - level * 9, 12, 10, cols[(step + level) % 5], O)
        r.box(408, 122, 7, 9, '#c84838', O)
        r.rect(405, 123, 3, 7, '#f0b040')
        r.ell(407, 114, 9, 9, '#e0b078', O)
        r.rect(408, 115, 7, 2, '#2e2436')
        r.rect(409, 118, 1, 2, O)
        r.rect(412, 118, 1, 2, O)

    if night:
        r.block(244, 184, 16, 7)
        with r.stand('cat', 191):
            r.atlas('napcat', 252, 190)
        r.box(304, 188, 16, 11, '#fff4e4', O)  # the note
        for y in (191, 194):
            r.rect(307, y, 10, 1, '#5a3a6c')
    else:
        r.shade(244, 214, 18, 7)
        r.block(245, 212, 14, 7)
        with r.stand('granny', 218):
            r.person(252, 217, 0, bun=True, apron='#e4cca4', **GRANNY)

    # firewood by the door
    r.block(160, 240, 18, 28)
    with r.stand('firewood', 270):
        for k in range(3):
            r.ell(166, 236 + k * 11, 11, 11, '#a8703c', O)
            r.ell(169, 239 + k * 11, 5, 5, '#c89060')
    r.andon('lampDoor', 432, 250)
    r.andon('lampBack', 202, 134)
    r.frame()
    r.walls()

    if night:
        r.spot('cat', 234, 204, 18, (242, 176, 20, 18))
        r.spot('note', 312, 216, 20, (302, 186, 20, 16))
    else:
        r.spot('granny', 276, 218, 22, (242, 190, 20, 28), verb='Talk')
    r.spot('tray', 374, 248, 24, (338, 194, 76, 34))
    r.spot('blocks', 412, 176, 22, (382, 104, 58, 56))
    r.spot('persimmons', 152, 118, 22, (122, 34, 68, 50))
    r.spot('jar', 94, 198, 22, (42, 176, 36, 48))
    return r


# ====================================================================== 6. firework workshop
WORKSHOP_DOORS = ((150, 194), (286, 330))


def shell(r, x, y, rad, c):
    r.ell(x - rad, y - rad, 2 * rad + 1, 2 * rad + 1, c, O)
    r.rect(x - rad + 2, y - 1, 2 * rad - 3, 3, '#fff0cc')
    r.rect(x - rad // 2, y - rad + 2, 2, 2, '#fff4e4')
    r.line([(x, y - rad), (x + 3, y - rad - 4)], '#c8a870')


def workshop(night):
    r = Room(night, seed=67)
    r.board_wall()
    r.stone(RX0, FLOOR, RX1 - RX0, LIP - FLOOR, ('#8c7468', '#846c62', '#94806e'), '#5c4844')

    # the chalk plan: one spark, then everything it sets off
    r.box(150, 30, 150, 66, '#8a5434', O)
    r.box(154, 34, 142, 58, '#28403c', O)
    chalk, warm = '#e8f0e4', '#ffe39a'
    root = (168, 63)
    mids = [(200, 47), (200, 63), (200, 79)]
    leaves = [(234, 42), (234, 54), (234, 63), (234, 72), (234, 84)]
    ends = [(270, 42), (270, 54), (270, 63), (270, 72), (270, 84)]
    for a, b in ([(root, m) for m in mids] + [(mids[0], leaves[0]), (mids[0], leaves[1]), (mids[1], leaves[2]),
                                              (mids[2], leaves[3]), (mids[2], leaves[4])]
                 + list(zip(leaves, ends))):
        r.line([a, b], '#8cac9c')
        r.px(b[0] - 5, (a[1] + 5 * b[1]) // 6 - 1, chalk)
    for x, y in mids + leaves:
        r.ell(x - 3, y - 3, 7, 7, '#28403c', chalk)
    r.ell(root[0] - 5, root[1] - 5, 11, 11, warm, chalk)
    for x, y in ends:
        for dx, dy in ((0, -4), (0, 4), (-4, 0), (4, 0), (-3, -3), (3, 3), (3, -3), (-3, 3), (0, 0)):
            r.px(x + dx, y + dy, warm)
    for i in range(3):
        r.rect(280, 44 + i * 15, 10, 1, chalk)
        r.rect(280, 48 + i * 15, 7, 1, chalk)

    # no open flame
    r.board(74, 48, 68, 24, '#c84838')
    r.word(76, 52, '火気厳禁', '#fff4e4')

    # the ladder up to the roof deck, through its hatch
    r.box(322, 16, 48, 34, '#5c3424', O)

    def sky(cv):
        stops = ['#141c56', '#242c6c', '#3c3a80'] if night else ['#8c84d0', '#c490c0', '#f4a880']
        for k, c in enumerate(stops):
            cv.rect(326, 18 + k * 9, 40, 10, c)
        if night:  # the first burst
            cx, cy = 340, 30
            for dx, dy in ((0, -8), (0, 8), (-8, 0), (8, 0), (-6, -6), (6, 6), (6, -6), (-6, 6)):
                cv.rect(cx + dx, cy + dy, 2, 2, '#ffd064')
                cv.rect(cx + dx // 2, cy + dy // 2, 2, 2, '#ff8c6c')
            for x, y in ((358, 22), (362, 38), (352, 42)):
                cv.px(x, y, '#fff4d0')
        for x in (334, 356):
            cv.rect(x, 18, 3, 30, '#8a5434')
        for y in (24, 36):
            cv.rect(334, y, 25, 3, '#c89068')

    r.bright.append(sky)
    for x in (334, 356):
        r.box(x, 48, 4, 68, '#8a5434', O)
    for y in range(56, 112, 12):
        r.box(336, y, 22, 4, '#c89068', O)
    r.block(332, FLOOR, 30, 13)
    sky_light = (110, 150, 255) if night else (255, 225, 190)
    r.shafts.append(([(326, 46), (366, 46), (398, 214), (300, 214)], sky_light, 32))

    # racks of finished shells
    r.shade(40, 188, 92, 14, 100)
    r.block(40, 172, 84, 20)
    cols = ['#c84838', '#48689c', '#38888a', '#d89a38', '#8c5a9c']
    with r.stand('racks', 193):
        for x in (40, 118):
            r.box(x, 84, 6, 108, '#6a4030', O)
        for row in range(3):
            y = 116 + row * 34
            r.box(40, y + 2, 84, 6, '#a87048', O)
            for k in range(3):
                shell(r, 59 + k * 23, y - 8, 9 if (row + k) % 2 else 10, cols[(row * 2 + k) % 5])

    # powder jars on the right
    r.shade(384, 188, 72, 14, 100)
    r.block(386, 172, 62, 20)
    powders = ['#e04848', '#48c878', '#48a8f8', '#ffd048', '#e878d0', '#f4f4f4']
    with r.stand('powders', 193):
        r.box(386, 58, 62, 134, '#5c3424', O)
        for row in range(3):
            for k in range(3):
                x, y = 391 + k * 18, 68 + row * 44
                r.jar(x, y + 8, '#b8c8d8', '#8a5434', 14, 24)
                r.rect(x + 3, y + 17, 8, 13, powders[(row * 2 + k) % 6])
            r.box(386, 100 + row * 44, 62, 6, '#a87048', O)

    # workbench with half-built shells and the test notebook
    if not night:
        with r.stand('apprentice', 143):
            r.person(230, 142, 0, band='#f6f1e8', apron='#8a7884', **APPRENTICE)
    r.block(168, 122, 146, 50)
    with r.stand('bench', 173):
        r.counter(170, 140, 142, 32, '#c89068', '#80503c')
        for x, c in ((184, '#c84838'), (202, '#38888a')):
            r.ell(x, 130, 17, 15, c, O)
            r.rect(x + 2, 137, 13, 2, '#fff0cc')
        r.ell(184, 130, 17, 6, '#e8c878', O)
        r.box(256, 134, 32, 14, '#fff4e4', O)
        r.rect(271, 135, 1, 12, '#8a7884')
        for y in (137, 140, 143):
            r.rect(259, y, 9, 1, '#5a3a6c')
            r.rect(275, y, 9, 1, '#5a3a6c')
        r.rect(266, 143, 4, 3, '#c84838')
        r.jar(293, 132, '#48a8f8', '#6a4030', 9, 13)

    # spare launch tubes, and water and sand by the posts
    r.block(76, 226, 30, 10)
    with r.stand('tubes', 237):
        r.atlas('tubes', 90, 236)
    for name, x, y, fill in (('water1', 146, 122, '#4c6cac'), ('sand1', 316, 122, '#d8b884'),
                             ('water2', 414, 214, '#4c6cac'), ('sand2', 436, 226, '#d8b884')):
        r.block(x + 1, y + 8, 14, 9)
        with r.stand(name, y + 17):
            r.bucket(x, y, fill)
    r.block(388, 234, 20, 12)
    with r.stand('sack', 247):
        r.sack(388, 228)
    if not night:  # boots by the ladder, gone once everyone is up on the roof
        r.shade(360, 122, 24, 6)
        for x in (362, 373):
            r.box(x, 110, 7, 15, '#3c3448', O)
            r.box(x, 120, 10, 5, '#3c3448', O)

    # sealed glass lamps only
    for x in (132, 312):
        r.box(x - 5, 76, 11, 14, '#fff0c8', O)
        r.rect(x - 6, 74, 13, 3, '#4a2c28')
        r.rect(x - 6, 89, 13, 3, '#4a2c28')
        r.rect(x, 77, 1, 12, '#4a2c28')

        def lamp(cv, x=x):
            cv.rect(x - 4, 77, 4, 12, '#ffe9a8')
            cv.rect(x + 1, 77, 4, 12, '#ffe9a8')

        r.bright.append(lamp)
        r.lamp_light(x, 120, 72, 70, (170, 112, 62))
        r.glow(x, 82, 22, (255, 190, 100), 0.85 if night else 0.3)

    r.andon('lampWest', 112, 262)
    r.andon('lampEast', 368, 262)
    # two front doors: the blue and the red awning seen from the street
    r.frame(doors=WORKSHOP_DOORS)
    for name, (a, _), c in zip(('awningWest', 'awningEast'), WORKSHOP_DOORS, ('#2c5c8c', '#a02c44')):
        with r.stand(name, HANGING):
            r.box(a - 3, LIP - 9, 50, 9, c, O)
            for k in range(1, 4):
                r.rect(a - 3 + k * 12, LIP - 8, 2, 7, '#fff0cc')
    r.walls(doors=WORKSHOP_DOORS)

    if not night:
        r.spot('apprentice', 230, 190, 28, (220, 116, 20, 24), verb='Talk')
    r.spot('plan', 156, 118, 28, (150, 30, 150, 66))
    r.spot('notebook', 272, 190, 22, (256, 130, 32, 20))
    r.spot('shells', 82, 208, 26, (40, 100, 84, 90))
    r.spot('ladder', 346, 132, 24, (322, 18, 48, 96))
    r.spot('water', 408, 254, 26, (412, 212, 44, 30))
    return r


# ====================================================================== write
# Each room, the town spots that lead into it and the gap in its near wall that each one opens on to.
ROOMS = {
    'temple': (temple, [('temple', DOOR)]),
    'inn': (inn, [('inn', DOOR)]),
    'shop': (shop, [('shop', DOOR)]),
    'teahouse': (teahouse, [('tea', DOOR)]),
    'farmhouse': (farmhouse, [('farmhouse', DOOR)]),
    'workshop': (workshop, list(zip(('workshopWest', 'workshopEast'), WORKSHOP_DOORS))),
}


def either(day, night):
    """Every item of the two lists, with when it is there: 'day', 'night' or 'both'."""
    out = [(item, 'both' if item in night else 'day') for item in day]
    return out + [(item, 'night') for item in night if item not in day]


def pack(pictures, width=W * 2):
    """Lay pictures out on one sheet, tallest first. Returns the sheet and each picture's corner."""
    order = sorted(range(len(pictures)), key=lambda i: (-pictures[i].height, -pictures[i].width))
    where, seen, x, y, shelf = [None] * len(pictures), {}, 0, 0, 0
    for i in order:
        im = pictures[i]
        key = (im.size, im.tobytes())
        if key not in seen:
            if x + im.width > width:
                x, y, shelf = 0, y + shelf + 1, 0
            seen[key] = (x, y)
            x += im.width + 1
            shelf = max(shelf, im.height)
        where[i] = seen[key]
    sheet = Image.new('RGBA', (width, y + shelf), (0, 0, 0, 0))
    for im, at in zip(pictures, where):
        sheet.paste(im, at)
    return sheet, where


def changed(before, after):
    """The pixels of `after` that differ from `before`, on nothing."""
    pixels = np.array(after)
    pixels[(pixels == np.array(before)).all(axis=2)] = 0
    return Image.fromarray(pixels, 'RGBA')


def build(name, draw, doors):
    day, night = draw(False), draw(True)
    layers = {}  # name -> what the game needs to know, with 'day' and 'night' pictures

    def take(key, when, image, depth, **more):
        box = image.getbbox()
        layer = layers.setdefault(key, dict(name=key, depth=depth, **more))
        layer[when] = (image.crop(box), box[:2])

    for when, room in (('day', day), ('night', night)):
        for key, (image, depth) in lit_layers(room).items():
            take(key, when, image, depth)
        take('shafts', when, shafts(room), SHAFTS, screen=True)

    # Glows and pools of light that come with stamps: [..., stamps].
    halos, pools = {}, []
    if name == 'temple':
        # The hall once for every number of stamps: the Great Lantern changes, and its light on the
        # floor. The floor is kept once, with only what each number of stamps changes.
        del layers['lantern']
        for stamps in range(5):
            for when in ('day', 'night'):
                hall = temple(when == 'night', stamps)
                drawn = lit_layers(hall)
                if stamps:
                    bare_floor = lit_layers(day if when == 'day' else night)['ground'][0]
                    # Just above the floor it changes, by day and by night alike.
                    take(f'floor{stamps}', when, changed(bare_floor, drawn['ground'][0]), -0.999,
                         stamps=stamps)
                image, depth = drawn['lantern']
                extra = {'rise': LANTERN_LOW - LANTERN_HIGH} if stamps == 4 else {}
                take(f'lantern{stamps}', when, image, depth, stamps=stamps, **extra)
                if not stamps:
                    continue
                # what the lantern adds to the hall as it was with none
                bare = day if when == 'day' else night
                for x, y, r, rgb, strength in set(hall.glows) - set(bare.glows):
                    key = (x, y, r, ','.join(map(str, rgb)), stamps)
                    halos.setdefault(key, [0, 0])[when == 'night'] = round(strength, 2)
                if when == 'night':
                    pools += [[x, y, rx, ry, *rgb, stamps]
                              for x, y, rx, ry, rgb in set(hall.lamps) - set(bare.lamps)]
        for i in range(4):
            face = lit_face(240, LANTERN_LOW, i)
            for when in ('day', 'night'):
                take(f'face{i}', when, face, 135.5, face=i)

    pictures = [layer[when][0] for layer in layers.values() for when in ('day', 'night') if when in layer]
    sheet, where = pack(pictures)
    sheet.save(ART / f'room-{name}.png', optimize=True)
    corners = iter(where)
    for layer in layers.values():
        for when in ('day', 'night'):
            if when in layer:
                image, (x, y) = layer[when]
                sx, sy = next(corners)
                layer[when] = [sx, sy, image.width, image.height, x, y]

    glows = {}
    for i, room in enumerate((day, night)):
        for x, y, r, rgb, strength in room.glows:
            glows.setdefault((x, y, r, ','.join(map(str, rgb))), [0, 0])[i] = round(strength, 2)

    spots = [dict(key=key, verb=verb, x=x, y=y, r=r, hit=list(hit), when=when)
             for (key, verb, x, y, r, hit), when in either(day.spots, night.spots)]
    ways = []
    for town, (a, b) in doors:
        middle = (a + b) // 2
        ways.append(dict(town=town, x=middle))
        spots.append(dict(key=f'out-{town}', verb='Out', x=middle, y=280, r=14, hit=[a, 268, b - a, 30],
                          when='both'))

    return dict(w=W, h=H, doors=ways, spots=spots, layers=list(layers.values()),
                blocked=[[*box, when] for box, when in either(day.blocked, night.blocked)],
                glows=[[*key, *strength] for key, strength in glows.items()]
                + [[*key[:4], *strength, key[4]] for key, strength in halos.items()],
                lamps=[[x, y, rx, ry, *rgb] for x, y, rx, ry, rgb in night.lamps] + pools)


if __name__ == '__main__':
    rooms = {name: build(name, draw, doors) for name, (draw, doors) in ROOMS.items()}
    # The game gives the visitor and companions the same light as the things around them.
    data = dict(air=dict(day=DAY_AIR, night=NIGHT_AIR, dayLamps=DAY_LAMPS), rooms=rooms)
    DATA.write_text(json.dumps(data, ensure_ascii=False, separators=(',', ':')) + '\n', encoding='utf-8')
    print('rooms', len(rooms))
