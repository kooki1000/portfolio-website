"""The pictures of the dumpling stall: the street at night, the stall, everything that moves on it and
the icons on its cards.

build.py calls build(), and this file can also be run by itself. It writes src/assets/game/stall.png
(a sheet of pieces), stall-cards.png and src/game/data/stall-art.json, which says where each piece is
in the sheet and where it goes in the picture.
"""
import json
import random
from pathlib import Path

from PIL import Image

import guest
from lib import C, Canvas

ROOT = Path(__file__).resolve().parents[2]
ART = ROOT / 'src' / 'assets' / 'game'
FRAMES = ROOT / 'src' / 'game' / 'data' / 'stall-art.json'
O = '#2a1c30'

# The picture inside its frame of stones.
W, H = 240, 176
FRAME = 6
# The Big Guest here is this many times the size they are in the town.
GUEST = 1.15
FACES = guest.FACES

CREAM, GOLD, RED, RED_DARK = '#f4efd8', '#ffd064', '#c84838', '#8c2c3c'
WOOD, WOOD_DARK, WOOD_LIGHT = '#a87048', '#6a4030', '#c89068'
BAMBOO, BAMBOO_DARK, BAMBOO_LIGHT = '#d8a860', '#a87048', '#ecc884'

# Where things go, in the picture. The scene reads these from stall-art.json.
COUNTER_TOP = 108
LANTERNS = 9
# The people who work the stall, as the top left of their 16 x 25 picture.
WORKERS = {'cook': (10, 84), 'cook2': (24, 81), 'helper': (130, 84)}
# The middle of the foot of each thing that stands on the counter.
PILES = {'steamer': (47, COUNTER_TOP + 1), 'helper': (119, COUNTER_TOP + 1)}
STEAMERS = {'first': (73, COUNTER_TOP + 1), 'second': (97, COUNTER_TOP + 1), 'big': (85, COUNTER_TOP + 1)}
MOUTH = (194, 143)
GUEST_FOOT = (194, 171)
TUMMY = {'x': 168, 'y': 47, 'w': 62, 'h': 9}
# Where the spare helper waits, and where they stand to help each step.
BENCH = (8, 154)
SPARE = {'bench': (14, 137), 'cook': (10, 128), 'steamer': (77, 128), 'helper': (129, 128)}
CROWD = [('elder', 44, 148), ('fisher', 61, 151), ('hero', 78, 147), ('wisher', 96, 150),
         ('monk', 113, 148), ('scholar', 130, 151)]
# The spare helper's pictures at work are bigger than their plain one, to hold arms and tools. These
# are places in them: where the plain picture would start, where a dumpling they make leaves the
# board, where one they throw leaves their hand and where the sparks leave their stove.
WORK_SIZE = (40, 32)
WORK = {'child': (12, 6), 'dough': (20, 24), 'throw': (35, 15), 'stove': (34, 21)}
# Who works where.
CAST = {'cook': 'auntie', 'cook2': 'uncle', 'helper': 'pyro', 'spare': 'child'}
# Where a fallen dumpling comes to rest, below the pile it fell from.
FALLEN = {'steamer': (47, 141), 'helper': (119, 141)}


def lantern_point(i):
    """The top of the i-th lantern on the string across the sky."""
    t = (i + 0.5) / LANTERNS
    return (round(6 + 228 * t), round(3 + 9 * 4 * t * (1 - t)))


# ------------------------------------------------------------------ the street and the stall


def sky(cv):
    cv.gradient(0, 122, [(0, '#110c2e'), (0.3, '#221a52'), (0.62, '#433478'), (0.82, '#7a4886'),
                         (1, '#c86878')], 0, W)
    local = random.Random(21)
    for _ in range(70):
        x, y = local.randrange(W), 2 + int(local.random() ** 1.4 * 74)
        cv.px(x, y, local.choice(['#fff8d0', '#c8c0f0', '#9c94d0', '#8292dc']))
    for x, y in [(12, 24), (158, 28), (232, 58), (120, 24)]:
        cv.rect(x - 1, y, 3, 1, '#fff8d0')
        cv.rect(x, y - 1, 1, 3, '#fff8d0')
    # A crescent moon: a disc with a second disc taken out of it.
    for y in range(18, 36):
        for x in range(208, 228):
            if (x - 217) ** 2 + (y - 27) ** 2 <= 46 and (x - 213) ** 2 + (y - 24) ** 2 > 46:
                cv.px(x, y, '#fff0c0')


def rooftops(cv):
    """Far hills, and the town's roofs with their lit windows."""
    cv.poly([(0, 100), (30, 80), (66, 98), (108, 74), (150, 96), (196, 70), (240, 92), (240, 124), (0, 124)],
            '#3c2c64')
    local = random.Random(8)
    x = -4
    while x < W:
        bw, bh = local.randrange(16, 28), local.randrange(12, 26)
        top = 118 - bh
        cv.rect(x, top, bw, bh + 4, '#2a1e46')
        cv.poly([(x - 3, top), (x + bw // 2, top - 8), (x + bw + 2, top)], '#201636')
        for _ in range(3):
            lx = x + local.randrange(3, max(4, bw - 4))
            ly = top + local.randrange(3, max(4, bh - 3))
            cv.rect(lx, ly, 2, 3, local.choice(['#ffd068', '#ffd068', '#f09c38']))
        x += bw + local.randrange(0, 4)


def street(cv):
    """Cobbles in the warm light of the stall."""
    cv.rect(0, 118, W, H - 118, '#5c4868')
    cv.rect(0, 118, W, 1, O)
    local = random.Random(4)
    for row, y in enumerate(range(119, H, 7)):
        x = -(row % 2) * 6
        while x < W:
            w = local.randrange(10, 15)
            cv.rect(x + 1, y + 1, w - 1, 6, local.choice(['#705874', '#786078', '#6c5470']))
            cv.rect(x + 2, y + 1, w - 3, 1, '#8c7488')
            x += w
    cv.blendell(-10, 112, 186, 62, '#ffb450', 26)
    cv.blendell(14, 118, 138, 40, '#ffc870', 28)
    for _ in range(40):
        cv.rect(local.randrange(2, W - 3), local.randrange(150, H - 2), 2, 1,
                local.choice(['#f09c38', '#e06048', '#ffd064', '#f0a0b8']))


def string(cv):
    """The string the lanterns hang from. The lanterns are drawn by the game, as they light."""
    pts = []
    for i in range(41):
        t = i / 40
        pts.append((round(W * t), round(1 + 11 * 4 * t * (1 - t))))
    cv.line(pts, '#1a1030')
    for i in range(LANTERNS):
        x, y = lantern_point(i)
        cv.rect(x, y - 2, 1, 3, '#1a1030')


def stall_back(cv):
    """Posts, the dark back wall, the awning and the sign."""
    # Back wall, warm and dim, so that the people and the piles stand out in front of it.
    cv.rect(8, 58, 136, 52, O)
    cv.rect(9, 59, 134, 51, '#4c2c3c')
    for x in range(20, 143, 14):
        cv.rect(x, 60, 1, 50, '#3c2032')
    cv.blendell(20, 56, 112, 60, '#ff9c40', 30)
    cv.blendell(44, 60, 64, 40, '#ffc860', 30)
    # A shelf of jars.
    cv.box(56, 70, 40, 3, WOOD_DARK, O)
    for x, c in ((59, '#8292dc'), (68, '#5cbc98'), (77, '#e06048'), (86, '#d8a860')):
        cv.box(x, 63, 7, 8, c, O)
        cv.rect(x + 2, 62, 3, 2, O)
        cv.rect(x + 1, 65, 1, 4, CREAM)
    # Posts.
    for x in (3, 143):
        cv.box(x, 44, 7, 92, WOOD, O)
        cv.rect(x + 2, 45, 1, 90, WOOD_LIGHT)
    # The sign, with a dumpling on it instead of words.
    cv.box(56, 22, 40, 22, WOOD_DARK, O)
    cv.box(58, 24, 36, 18, CREAM, O)
    dumpling_shape(cv, 66, 24, 20, 16, '#fbe6b8', '#e2b878', '#c89058')
    for x in (60, 90):
        cv.rect(x, 26, 2, 2, RED)
        cv.rect(x, 38, 2, 2, RED)
    # Awning: red and cream stripes with a scalloped edge.
    cv.box(1, 42, 150, 5, WOOD_DARK, O)
    for i in range(10):
        x = 1 + i * 15
        colour, shade = (RED, '#a83038') if i % 2 == 0 else ('#f4e4d0', '#d8c4b4')
        cv.poly([(x + 4, 46), (x + 19, 46), (x + 15, 58), (x, 58)], colour, O)
        cv.ell(x, 52, 16, 12, colour, O)
        cv.rect(x + 1, 54, 14, 5, colour)
        cv.rect(x + 2, 60, 12, 1, shade)
        cv.rect(x + 1, 58, 2, 2, shade)
    # Two little lamps under it.
    for x in (13, 132):
        cv.rect(x + 3, 62, 1, 4, O)
        cv.blendell(x - 6, 62, 20, 20, '#ffd068', 36)
        cv.box(x + 1, 66, 5, 2, WOOD_DARK, O)
        cv.ell(x - 1, 67, 9, 10, '#e06048', O)
        cv.rect(x + 2, 69, 3, 6, '#ffb450')
        cv.rect(x + 1, 76, 5, 2, O)


def counter(cv):
    """The counter, drawn over the legs of those who work behind it."""
    cv.box(1, COUNTER_TOP - 2, 150, 7, WOOD_LIGHT, O)
    cv.rect(2, COUNTER_TOP - 1, 148, 2, BAMBOO_LIGHT)
    cv.box(3, COUNTER_TOP + 4, 146, 28, WOOD, O)
    for x in range(16, 148, 16):
        cv.rect(x, COUNTER_TOP + 6, 1, 25, WOOD_DARK)
        cv.rect(x + 1, COUNTER_TOP + 6, 1, 25, WOOD_LIGHT)
    cv.rect(4, COUNTER_TOP + 5, 144, 2, WOOD_DARK)
    cv.blend(4, COUNTER_TOP + 27, 144, 4, '#3a1c24', 110)
    # A plaque for each step, and arrows between them that say which way the dumplings go.
    plaque(cv, 18, 'cook')
    plaque(cv, 84, 'steamer')
    plaque(cv, 134, 'helper')
    for x in (50, 112):
        for k in range(2):
            cv.poly([(x - 6 + k * 8, 116), (x - 1 + k * 8, 121), (x - 6 + k * 8, 126)], GOLD, O)
    # The dough board in front of the cook.
    cv.box(4, COUNTER_TOP - 4, 30, 5, BAMBOO_LIGHT, O)
    for x, y in ((6, -9), (26, -8)):
        cv.ell(x, COUNTER_TOP + y, 8, 6, '#fff6e0', O)
    cv.ell(22, COUNTER_TOP - 6, 6, 4, '#fff6e0', O)


def plaque(cv, x, kind):
    """A round sign on the front of the counter, centred on `x`, with what happens there."""
    y = COUNTER_TOP + 8
    cv.ell(x - 9, y, 19, 19, CREAM, O)
    cv.ell(x - 7, y + 2, 15, 15, '#f4e4c4')
    if kind == 'cook':  # a rolling pin
        cv.line([(x - 5, y + 13), (x + 5, y + 5)], O, 5)
        cv.line([(x - 5, y + 13), (x + 5, y + 5)], WOOD_LIGHT, 3)
        for px, py in ((x - 7, y + 14), (x + 6, y + 3)):
            cv.rect(px, py, 2, 2, O)
    elif kind == 'steamer':  # steam rising from a basket
        cv.box(x - 5, y + 11, 11, 5, BAMBOO, O)
        for sx in (-3, 1, 5):
            for dx, dy in ((0, 3), (-1, 4), (-1, 5), (0, 6), (0, 7), (-1, 8), (-1, 9)):
                cv.px(x + sx + dx - 1, y + dy, RED_DARK)
    else:  # a dumpling on its way
        dumpling_shape(cv, x - 2, y + 4, 9, 8, '#fbe6b8', '#e2b878', '#c89058')
        for dy, width in ((6, 4), (9, 5), (12, 3)):
            cv.rect(x - 7, y + dy, width, 1, RED_DARK)


def framed(picture):
    """The picture in a rim of stones, as the pond has."""
    w, h = W + FRAME * 2, H + FRAME * 2
    cv = Canvas(w, h)
    local = random.Random(12)
    cv.rect(0, 0, w, h, O)
    cv.rect(1, 1, w - 2, h - 2, '#8c80a0')
    stones = ['#a498b4', '#8c80a0', '#b4a8c0']
    for x in range(1, w - 1, 9):
        for y in (1, h - 6):
            cv.box(x, y, min(9, w - 1 - x), 5, local.choice(stones), '#4a3c5c')
    for y in range(6, h - 6, 9):
        for x in (1, w - 6):
            cv.box(x, y, 5, min(9, h - 6 - y), local.choice(stones), '#4a3c5c')
    cv.rect(FRAME - 1, FRAME - 1, W + 2, H + 2, O)
    cv.im.paste(picture.im, (FRAME, FRAME))
    return cv.im


def background():
    cv = Canvas(W, H)
    sky(cv)
    rooftops(cv)
    street(cv)
    string(cv)
    stall_back(cv)
    return framed(cv)


def counter_layer():
    cv = Canvas(W, H)
    counter(cv)
    return cv.im


# ------------------------------------------------------------------ what moves


def dumpling_shape(cv, x, y, w, h, body, shade, pleat):
    """A plump dumpling with its pleats pinched along the top, inside the box."""
    foot = y + h - 1
    cv.ell(x, y + h // 4, w, h - h // 4, body, O)
    cv.ell(x + w // 4, y, w - w // 2, h // 2 + 1, body, O)
    cv.rect(x + w // 4 + 1, y + h // 3, w - w // 2 - 2, h // 4 + 1, body)
    cv.rect(x + 2, foot - 2, w - 4, 1, shade)
    for dx in (w // 2 - 2, w // 2, w // 2 + 2):
        cv.rect(x + dx, y + 2, 1, max(2, h // 4), pleat)
    cv.rect(x + 2, y + h // 2, 2, 2, '#ffffff')


def dumpling(raw):
    cv = Canvas(13, 11)
    if raw:
        dumpling_shape(cv, 0, 0, 13, 11, '#eeeaf4', '#c4bcd8', '#a89cc0')
    else:
        dumpling_shape(cv, 0, 0, 13, 11, '#fbe0a4', '#e0a860', '#b87838')
    return cv.im


def basket(cv, x, y, w, h):
    """One tier of a bamboo steamer."""
    cv.box(x, y, w, h, BAMBOO, O)
    cv.rect(x + 1, y + 1, w - 2, 2, BAMBOO_LIGHT)
    cv.rect(x + 1, y + h - 3, w - 2, 1, BAMBOO_DARK)
    for px in range(x + 3, x + w - 3, 5):
        cv.rect(px, y + 3, 2, h - 6, BAMBOO_DARK)


def lid(cv, x, y, w):
    cv.ell(x, y, w, 10, BAMBOO_LIGHT, O)
    cv.rect(x + 1, y + 6, w - 2, 3, BAMBOO)
    cv.rect(x, y + 9, w, 1, O)
    cv.box(x + w // 2 - 3, y - 2, 6, 4, WOOD_DARK, O)


def steamer(big, lifted=False):
    """A stack of baskets with its lid. `lifted`: the lid sits askew, as when it sticks."""
    w, tier = (44, 11) if big else (23, 9)
    cv = Canvas(w + 2, tier * 2 + 12)
    top = 10
    for k in range(2):
        basket(cv, 1, top + k * (tier - 1), w, tier)
    if lifted:
        cap = Canvas(w + 2, 14)
        lid(cap, 1, 2, w)
        cv.im.alpha_composite(cap.im.rotate(9, resample=Image.NEAREST, center=(w // 2, 8)), (0, 0))
    else:
        lid(cv, 1, 2, w)
    return cv.im


def paddle(thrown):
    """The helper's paddle on its block: low with a dumpling's room, or flicked up."""
    cv = Canvas(24, 20)
    cv.poly([(7, 19), (12, 9), (17, 19)], '#8c5c3c', O)
    a, b = ((2, 16), (22, 4)) if not thrown else ((5, 6), (19, 16))
    cv.line([a, b], O, 5)
    cv.line([a, b], BAMBOO_LIGHT, 3)
    cv.rect(11, 10, 3, 3, O)
    return cv.im


def tray():
    cv = Canvas(20, 9)
    cv.box(0, 5, 20, 4, RED, O)
    cv.rect(2, 6, 16, 1, '#f07858')
    for x in (2, 10):
        dumpling_shape(cv, x, 0, 8, 7, '#fbe0a4', '#e0a860', '#b87838')
    return cv.im


def lantern(lit, hue=0):
    cv = Canvas(11, 14)
    colour, core = (('#e06048', '#ffb450'), ('#f09c38', '#ffe090'))[hue] if lit else ('#4c3c6c', '#5c4c80')
    cv.rect(3, 0, 5, 2, O)
    cv.ell(1, 1, 9, 11, colour, O)
    cv.rect(4, 3, 3, 6, core)
    cv.rect(3, 12, 5, 2, O)
    return cv.im


def glow(radius, colour, rings):
    cv = Canvas(radius * 2, radius * 2)
    for y in range(radius * 2):
        for x in range(radius * 2):
            d = ((x + 0.5 - radius) ** 2 + (y + 0.5 - radius) ** 2) ** 0.5
            for edge, alpha in rings:
                if d < edge * radius:
                    cv.im.putpixel((x, y), C(colour, alpha))
                    break
    return cv.im


def spot(w, h, bright):
    """The glowing place where a card or a helper can go: a dashed outline with a plus."""
    cv = Canvas(w, h)
    colour = '#fff4b0' if bright else '#ffcc58'
    cv.rect(0, 0, w, h, (255, 216, 120, 60 if bright else 30))
    for x in range(0, w, 5):
        for y in (0, h - 2):
            cv.rect(x, y, min(3, w - x), 2, colour)
    for y in range(0, h, 5):
        for x in (0, w - 2):
            cv.rect(x, y, 2, min(3, h - y), colour)
    cx, cy = w // 2, h // 2
    cv.rect(cx - 4, cy - 1, 9, 3, O)
    cv.rect(cx - 1, cy - 4, 3, 9, O)
    cv.rect(cx - 3, cy, 7, 1, colour)
    cv.rect(cx, cy - 3, 1, 7, colour)
    return cv.im


def balloon(kind):
    """What is wrong at a step: a plain alarm, a yawn or a sneeze."""
    cv = Canvas(18, 20)
    cv.ell(0, 0, 18, 16, '#fffaf0', O)
    cv.poly([(6, 14), (9, 19), (11, 14)], '#fffaf0', O)
    cv.rect(7, 13, 4, 2, '#fffaf0')
    if kind == 'alarm':
        cv.rect(8, 3, 3, 7, RED)
        cv.rect(8, 11, 3, 2, RED)
    elif kind == 'yawn':
        for x, y, s in ((3, 7, 5), (10, 3, 4)):
            cv.rect(x, y, s, 1, '#3550b8')
            cv.line([(x + s - 1, y), (x, y + s - 1)], '#3550b8')
            cv.rect(x, y + s - 1, s, 1, '#3550b8')
    else:  # flour
        for x, y, r in ((3, 6, 6), (7, 3, 7), (10, 7, 5)):
            cv.ell(x, y, r, r, '#c4bcd8')
        for x, y in ((4, 4), (14, 4), (13, 12), (5, 12)):
            cv.rect(x, y, 2, 2, '#a89cc0')
    return cv.im


def puff(size, alpha):
    """A cloud of steam or flour."""
    w, h = size, size * 3 // 4
    cv = Canvas(w, h)
    for x, y, r in ((0.0, 0.35, 0.55), (0.25, 0.0, 0.6), (0.5, 0.3, 0.5)):
        cv.ell(int(x * w), int(y * h), int(r * w), int(r * h * 1.15), '#f4efd8')
    pixels = cv.im.load()
    for y in range(h):
        for x in range(w):
            if pixels[x, y][3]:
                pixels[x, y] = pixels[x, y][:3] + (alpha,)
    return cv.im


def plus():
    cv = Canvas(13, 9)
    for dx, dy in ((0, 0), (2, 0), (0, 2), (2, 2), (1, 0), (0, 1), (2, 1), (1, 2)):
        cv.rect(1 + dx, 3 + dy, 5, 1, O)
        cv.rect(3 + dx, 1 + dy, 1, 5, O)
        cv.rect(9 + dx, 1 + dy, 2, 6, O)
    cv.rect(2, 4, 5, 1, '#fff4b0')
    cv.rect(4, 2, 1, 5, '#fff4b0')
    cv.rect(10, 2, 2, 6, '#fff4b0')
    cv.rect(9, 3, 1, 1, '#fff4b0')
    return cv.im


def tummy_frame():
    """The guest's tummy bar, empty, with a dumpling at its start and a star at its end."""
    t = TUMMY
    cv = Canvas(t['w'] + 18, t['h'] + 6)
    cv.box(10, 3, t['w'] + 2, t['h'], '#191240', O)
    cv.rect(11, 4, t['w'], 1, '#3c2c64')
    dumpling_shape(cv, 0, 1, 14, 12, '#fbe0a4', '#e0a860', '#b87838')
    end = t['w'] + 6
    cv.poly([(end + 6, 1), (end + 8, 5), (end + 11, 6), (end + 8, 9), (end + 9, 13), (end + 6, 11),
             (end + 3, 13), (end + 4, 9), (end + 1, 6), (end + 4, 5)], '#ffe39a', O)
    return cv.im


def bench():
    cv = Canvas(30, 14)
    for x in (3, 23):
        cv.box(x, 4, 4, 10, WOOD_DARK, O)
    cv.box(0, 2, 30, 5, WOOD_LIGHT, O)
    cv.rect(1, 3, 28, 1, BAMBOO_LIGHT)
    return cv.im


def arrow():
    """Which way the steamer moves when it is brought closer."""
    cv = Canvas(20, 11)
    cv.poly([(1, 3), (10, 3), (10, 0), (19, 5), (10, 10), (10, 7), (1, 7)], '#ffe39a', O)
    return cv.im


def people():
    """The townsfolk the stall needs, cut from the sheet build.py draws."""
    order = ['hero', 'elder', 'child', 'fisher', 'monk', 'pyro', 'wisher', 'auntie', 'uncle', 'guard',
             'scholar']
    chars = Image.open(ART / 'chars.png').convert('RGBA')

    def cut(name, facing, step):
        x, y = order.index(name) * 32 + step * 16, facing * 25
        return chars.crop((x, y, x + 16, y + 25))

    pieces = {}
    for role, name in CAST.items():
        for step in (0, 1):
            pieces[f'{role}{step}'] = cut(name, 0, step)
    for name, _, _ in CROWD:
        for step in (0, 1):
            pieces[f'back-{name}{step}'] = cut(name, 1, step)
    return pieces


# ------------------------------------------------------------------ the spare helper at work

SKIN, SHIRT = '#f4c7a1', '#40a0b0'


def body(child):
    """The helper without their arms, which each job draws afresh."""
    bare = child.copy()
    px = bare.load()
    for y in range(17, 22):
        for x in (1, 2, 3, 12, 13, 14):
            px[x, y] = (0, 0, 0, 0)
    for y in range(17, 21):
        px[3, y] = px[12, y] = C(O)
        px[4, y] = px[11, y] = C(SHIRT)
    out = Canvas(*WORK_SIZE)
    out.im.alpha_composite(bare, WORK['child'])
    return out


def arm(cv, shoulder, elbow, hand):
    cv.line([shoulder, elbow, hand], O, 4)
    cv.line([shoulder, elbow, hand], SHIRT, 2)
    cv.box(hand[0] - 1, hand[1] - 1, 4, 4, SKIN, O)


def kneading(child, down):
    """A little table with dough on it, and a rolling pin that is lifted and pressed flat."""
    cv = body(child)
    for x in (8, 29):
        cv.box(x, 29, 3, 3, WOOD_DARK, O)
    cv.box(5, 27, 30, 3, WOOD, O)
    pin = 22 if down else 20
    if down:
        cv.ell(7, 22, 26, 7, '#fff6e0', O)
    else:
        cv.ell(14, 21, 12, 7, '#fff6e0', O)
    for side in (-1, 1):
        arm(cv, (20 + side * 4, 23), (20 + side * 9, pin), (20 + side * 9, pin))
    cv.box(12, pin, 17, 4, BAMBOO_LIGHT, O)
    cv.rect(13, pin + 2, 15, 1, BAMBOO)
    for x in (9, 28):
        cv.box(x, pin, 4, 4, SKIN, O)
    return cv.im


def stove(cv, flare):
    """A clay stove, with its fire low or fanned high."""
    cv.box(29, 23, 11, 9, '#b86448', O)
    cv.rect(30, 24, 9, 1, '#e08860')
    cv.box(31, 26, 7, 5, '#40202c', O)
    cv.rect(32, 28, 5, 2, '#f09c38')
    cv.rect(33, 27, 3, 2, '#ffd064')
    if flare:
        cv.poly([(31, 23), (32, 18), (34, 21), (36, 16), (37, 21), (39, 19), (38, 23)], '#f09c38', O)
        cv.rect(34, 20, 3, 3, '#ffd064')
    else:
        cv.poly([(32, 23), (34, 20), (36, 22), (37, 21), (38, 23)], '#f09c38', O)


def fanning(child, down):
    """A round paper fan, swung at the stove's fire."""
    cv = body(child)
    stove(cv, down)
    arm(cv, (16, 23), (13, 26), (15, 27))
    if down:
        hand, face = (29, 19), (28, 8, 12, 9)
    else:
        hand, face = (29, 15), (24, 0, 11, 12)
    arm(cv, (24, 23), (29, 22), hand)
    x, y, w, h = face
    foot = (x + w // 2, y + h - 2)
    cv.line([(hand[0] + 1, hand[1]), foot], WOOD_DARK, 2)
    cv.ell(x, y, w, h, CREAM, O)
    # A wave across it, as summer fans have.
    across, level = x + 2, y + h // 2
    for i in range(w - 4):
        rise = (0, -1, -1, 0)[i % 4]
        cv.rect(across + i, level + rise, 1, 3 - rise, '#3550b8')
        cv.px(across + i, level + rise, '#8292dc')
    if down:
        for start, end in (((24, 9), (27, 6)), ((27, 5), (31, 3))):
            cv.line([start, end], '#ffffff')
    return cv.im


def throwing(child, thrown):
    """A basket of cooked dumplings, and an arm that winds back and lets fly."""
    cv = body(child)
    if thrown:
        arm(cv, (24, 23), (30, 21), (34, 16))
        for start, end in (((28, 6), (33, 9)), ((26, 10), (30, 13))):
            cv.line([start, end], '#ffffff')
    else:
        arm(cv, (24, 23), (30, 20), (30, 13))
        dumpling_shape(cv, 26, 4, 11, 10, '#fbe0a4', '#e0a860', '#b87838')
    arm(cv, (16, 23), (12, 25), (13, 24))
    for x in (7, 15, 11):
        dumpling_shape(cv, x, 21 if x == 11 else 23, 9, 8, '#fbe0a4', '#e0a860', '#b87838')
    cv.box(6, 27, 20, 5, BAMBOO, O)
    for x in range(9, 24, 4):
        cv.rect(x, 28, 2, 3, BAMBOO_DARK)
    return cv.im


def spare_at_work(child):
    out = {}
    for step, draw in (('cook', kneading), ('steamer', fanning), ('helper', throwing)):
        for i in (0, 1):
            out[f'spare-{step}{i}'] = draw(child, i == 1)
    return out


def spark():
    cv = Canvas(7, 7)
    for x, y, c in ((0, 4, '#f09c38'), (3, 0, '#ffd064'), (5, 3, '#f09c38')):
        cv.rect(x, y, 2, 2, c)
    return cv.im


def pieces():
    out = {'bg': background(), 'counter': counter_layer()}
    for face in FACES:
        out[f'guest-{face}'] = guest.big_guest(face, GUEST)
    out.update(people())
    out.update(spare_at_work(out['spare0']))
    out['spark'] = spark()
    out['raw'] = dumpling(True)
    out['done'] = dumpling(False)
    out['steamer'] = steamer(False)
    out['steamer-stuck'] = steamer(False, True)
    out['steamer-big'] = steamer(True)
    out['steamer-big-stuck'] = steamer(True, True)
    out['paddle0'] = paddle(False)
    out['paddle1'] = paddle(True)
    out['tray'] = tray()
    out['lantern-off'] = lantern(False)
    out['lantern0'] = lantern(True, 0)
    out['lantern1'] = lantern(True, 1)
    out['glow'] = glow(14, '#ffd068', ((0.5, 80), (0.75, 46), (1.0, 20)))
    for name, size in (('small', (24, 24)), ('wide', (46, 30)), ('person', (20, 30))):
        for i in (0, 1):
            out[f'spot-{name}{i}'] = spot(*size, i == 1)
    for kind in ('alarm', 'yawn', 'flour'):
        out[f'balloon-{kind}'] = balloon(kind)
    out['puff0'] = puff(10, 170)
    out['puff1'] = puff(16, 110)
    out['plus'] = plus()
    out['tummy'] = tummy_frame()
    out['bench'] = bench()
    out['arrow'] = arrow()
    return out


def pack(images, width=512):
    """Lay the pieces out in rows, tallest first."""
    order = sorted(images, key=lambda name: (-images[name].height, -images[name].width, name))
    places, x, y, row = {}, 0, 0, 0
    for name in order:
        w, h = images[name].size
        if x + w > width:
            x, y, row = 0, y + row + 1, 0
        places[name] = [x, y, w, h]
        x += w + 1
        row = max(row, h)
    sheet = Image.new('RGBA', (width, y + row), (0, 0, 0, 0))
    for name, (x, y, _, _) in places.items():
        sheet.paste(images[name], (x, y))
    return sheet, places


# ------------------------------------------------------------------ the cards


CARDS = ('secondSteamer', 'bigSteamer', 'tray', 'closer', 'secondCook')
ICON = 24


def card_icons():
    strip = Image.new('RGBA', (ICON * len(CARDS), ICON), (0, 0, 0, 0))
    for i, card in enumerate(CARDS):
        cv = Canvas(ICON, ICON)
        if card == 'secondSteamer':
            for x, y in ((0, 9), (11, 2)):
                basket(cv, x, y + 6, 13, 7)
                lid_small(cv, x, y, 13)
        elif card == 'bigSteamer':
            basket(cv, 1, 9, 22, 8)
            basket(cv, 1, 16, 22, 8)
            lid_small(cv, 1, 3, 22)
        elif card == 'tray':
            cv.box(1, 15, 22, 6, RED, O)
            cv.rect(3, 16, 18, 2, '#f07858')
            for x, y in ((2, 7), (12, 7), (7, 3)):
                dumpling_shape(cv, x, y, 10, 9, '#fbe0a4', '#e0a860', '#b87838')
        elif card == 'closer':
            basket(cv, 0, 12, 12, 9)
            lid_small(cv, 0, 6, 12)
            cv.poly([(13, 11), (17, 11), (17, 8), (23, 14), (17, 20), (17, 17), (13, 17)], '#ffe39a', O)
        else:
            face = Image.open(ART / 'chars.png').convert('RGBA')
            x = ['hero', 'elder', 'child', 'fisher', 'monk', 'pyro', 'wisher', 'auntie', 'uncle'].index(
                CAST['cook2']) * 32
            cv.im.alpha_composite(face.crop((x, 0, x + 16, 25)), (4, -1))
        strip.paste(cv.im, (i * ICON, 0))
    return strip


def lid_small(cv, x, y, w):
    cv.ell(x, y, w, 8, BAMBOO_LIGHT, O)
    cv.rect(x + 1, y + 5, w - 2, 2, BAMBOO)
    cv.rect(x, y + 7, w, 1, O)
    cv.box(x + w // 2 - 2, y - 1, 5, 3, WOOD_DARK, O)


def layout():
    """What the scene needs to know about where things go, measured from the framed picture's corner."""
    move = lambda p: [p[0] + FRAME, p[1] + FRAME]
    return {
        'size': [W + FRAME * 2, H + FRAME * 2],
        'frame': FRAME,
        'counter': COUNTER_TOP + FRAME,
        'lanterns': [move((x - 5, y)) for x, y in (lantern_point(i) for i in range(LANTERNS))],
        'workers': {k: move(v) for k, v in WORKERS.items()},
        'piles': {k: move(v) for k, v in PILES.items()},
        'fallen': {k: move(v) for k, v in FALLEN.items()},
        'steamers': {k: move(v) for k, v in STEAMERS.items()},
        'mouth': move(MOUTH),
        'guest': move((GUEST_FOOT[0] - round(guest.ANCHOR[0] * GUEST), GUEST_FOOT[1] - round(guest.ANCHOR[1] * GUEST))),
        'tummy': {'x': TUMMY['x'] + FRAME, 'y': TUMMY['y'] + FRAME, 'w': TUMMY['w'], 'h': TUMMY['h']},
        'bench': move(BENCH),
        'spare': {k: move(v) for k, v in SPARE.items()},
        'work': {k: list(v) for k, v in WORK.items()},
        'crowd': [[name, *move((x, y))] for name, x, y in CROWD],
    }


def build(art=ART):
    art.mkdir(parents=True, exist_ok=True)
    sheet, frames = pack(pieces())
    sheet.save(art / 'stall.png')
    card_icons().save(art / 'stall-cards.png')
    data = {'frames': frames, 'layout': layout()}
    FRAMES.write_text(json.dumps(data, indent=2, sort_keys=True) + '\n')


if __name__ == '__main__':
    build()
