"""Draws the pictures of Greedy Koi into one sheet, src/assets/game/koi.png, and writes where each
one sits to src/game/data/koi-art.json.

    python3 -B tools/art/koi.py

All art is original. The town's own pictures come from build.py.
"""
import math
import random
from pathlib import Path

from PIL import Image

from lib import C, Canvas

ROOT = Path(__file__).resolve().parents[2]
SHEET = ROOT / 'src' / 'assets' / 'game' / 'koi.png'
FRAMES = ROOT / 'src' / 'game' / 'data' / 'koi-art.json'
O = '#2a1c30'

sprites = {}  # name -> picture


def sprite(name, w, h, draw):
    cv = Canvas(w, h)
    draw(cv)
    sprites[name] = cv.im


# ---------- the pond, seen from above, with the deck the visitor fishes from ----------
def pond(cv):
    w, h = cv.w, cv.h
    local = random.Random(12)
    # A rim of stones.
    cv.rect(0, 0, w, h, O)
    cv.rect(1, 1, w - 2, h - 2, '#8c80a0')
    # The last stone of each side is cut to fit.
    for x in range(1, w - 1, 9):
        for y in (1, h - 6):
            cv.box(x, y, min(9, w - 1 - x), 5, local.choice(['#a498b4', '#8c80a0', '#b4a8c0']), '#4a3c5c')
    for y in range(6, h - 6, 9):
        for x in (1, w - 6):
            cv.box(x, y, 5, min(9, h - 6 - y), local.choice(['#a498b4', '#8c80a0', '#b4a8c0']), '#4a3c5c')
    # Dusk water with glints.
    cv.rect(6, 6, w - 12, h - 12, O)
    cv.gradient(7, h - 7, [(0, '#5c5294'), (0.55, '#484a88'), (1, '#38386c')], 7, w - 7)
    for _ in range(90):
        x, y = local.randrange(9, w - 24), local.randrange(9, 96)
        cv.rect(x, y, local.randrange(3, 12), 1, local.choice(['#7874b4', '#7874b4', '#9888c0', '#d89890']))
    cv.blend(7, 7, w - 14, 4, '#1c1040', 90)

    def pad(x, y, r, flower=False):
        cv.blendell(x - r + 2, y - r // 2 + 3, r * 2, r, '#101040', 90)
        cv.ell(x - r, y - r // 2, r * 2, r + 1, '#4c8c58', O)
        cv.ell(x - r + 2, y - r // 2 + 1, r, r // 2, '#6cac68')
        cv.poly([(x, y), (x + r, y - r // 2), (x + r, y)], '#484a88')
        if flower:
            for dx, dy in ((-2, 0), (2, 0), (0, -2), (0, 1)):
                cv.rect(x - 5 + dx, y - 1 + dy, 3, 2, '#f8a6c2')
            cv.rect(x - 4, y - 1, 1, 1, '#fff0b0')

    pad(21, 24, 9, True)
    pad(34, 15, 5)
    pad(17, 76, 6)
    pad(149, 70, 8, True)

    def reeds(x, y, n):
        for i in range(n):
            px, tall = x + i * 3, local.randrange(9, 17)
            cv.line([(px, y), (px + local.randrange(-1, 2), y - tall)], '#5c7c48')
            if i % 2 == 0:
                cv.rect(px - 1, y - tall - 1, 2, 4, '#8c5438')

    reeds(9, 96, 5)
    reeds(146, 30, 5)
    # The deck.
    top = 98
    cv.blend(7, top - 4, w - 14, 4, '#101040', 110)
    cv.rect(6, top, w - 12, h - top - 6, O)
    cv.rect(7, top + 1, w - 14, h - top - 8, '#a87048')
    cv.rect(7, top + 1, w - 14, 2, '#c89068')
    for x in range(7, w - 7, 14):
        cv.rect(x, top + 3, 1, h - top - 10, '#6a4030')
        cv.rect(x + 3, top + 6, 1, 1, '#6a4030')
        cv.rect(x + 3, h - 11, 1, 1, '#6a4030')
    cv.rect(7, h - 10, w - 14, 3, '#8c5c44')


sprite('pond', 168, 132, pond)


# ---------- koi: two tail strokes each, facing right ----------
def koi(cv, body, patch, stroke):
    tail = [(5, 6), (0, 1 + stroke), (2, 6), (0, 10 + stroke)]
    cv.poly(tail, body, O)
    cv.ell(3, 2, 17, 9, body, O)
    cv.ell(7, 3, 6, 4, patch)
    cv.rect(14, 4, 3, 3, patch)
    cv.poly([(9, 2), (13, 0), (13, 2)], body, O)
    cv.poly([(9, 10), (13, 12), (13, 10)], body, O)
    cv.rect(16, 4, 1, 1, O)
    cv.rect(16, 8, 1, 1, O)


for name, body, patch in [('o', '#ff8c48', '#fff4ec'), ('r', '#ff6c48', '#fff4ec'),
                          ('g', '#f4cc4c', '#ff8c48'), ('w', '#fff4ec', '#ff6c48')]:
    for stroke in (0, 1):
        sprite(f'koi-{name}{stroke}', 21, 13, lambda cv, b=body, p=patch, s=stroke: koi(cv, b, p, s))


# ---------- the turtle, facing left, calm or cross ----------
def turtle(cv, cross, stroke):
    skin = '#c8a848' if cross else '#8cbc48'
    lift = 2 * stroke
    for x, y in ((8, 1 + lift), (8, 17 - lift), (23, 2 - stroke + 1), (23, 16 + stroke - 1)):
        cv.ell(x, y, 8, 5, skin, O)
    cv.poly([(29, 9), (34, 11), (29, 13)], skin, O)
    cv.ell(1, 6, 12, 11, skin, O)
    cv.ell(8, 2, 24, 19, '#4c8c50', O)
    cv.ell(11, 4, 17, 13, '#6cac68', '#38684c')
    for x, y in ((17, 7), (14, 11), (22, 10), (18, 13)):
        cv.rect(x, y, 4, 2, '#38684c')
    cv.rect(4, 9, 2, 2, O)
    cv.rect(4, 13, 2, 2, O)
    if cross:
        cv.line([(3, 7), (7, 9)], O)
        cv.line([(3, 16), (7, 14)], O)
        cv.rect(8, 8, 1, 2, '#e05040')
        cv.rect(8, 13, 1, 2, '#e05040')


for cross in (False, True):
    for stroke in (0, 1):
        sprite(f"turtle-{'cross' if cross else 'calm'}{stroke}", 36, 23,
               lambda cv, c=cross, s=stroke: turtle(cv, c, s))


# ---------- the bucket, with more tails as it fills ----------
TAILS = [(5, '#ff8c48'), (12, '#fff4ec'), (8, '#f4cc4c'), (15, '#ff6c48'), (2, '#ff8c48'), (10, '#ff6c48')]


def bucket(cv, fish):
    for i, (x, c) in enumerate(TAILS[:fish]):
        y = 4 if i < 3 else 1
        cv.poly([(x, y), (x + 5, y), (x + 3, y + 3), (x + 4, y + 7), (x + 1, y + 7), (x + 2, y + 3)], c, O)
    cv.ell(1, 7, 20, 7, '#38548c', O)
    for i, (x, c) in enumerate(TAILS[:fish]):
        cv.rect(x, 9 + i % 3, 4, 2, c)
    cv.poly([(1, 11), (20, 11), (18, 24), (3, 24)], '#a87048', O)
    cv.rect(3, 14, 16, 2, '#8c8090')
    cv.rect(4, 20, 14, 2, '#8c8090')
    cv.rect(5, 12, 2, 11, '#c89068')
    cv.line([(1, 10), (6, 14), (15, 14), (20, 10)], '#d8d0e0')


for fish in range(7):
    sprite(f'bucket{fish}', 22, 26, lambda cv, n=fish: bucket(cv, n))


def tipped(cv):
    cv.blendell(0, 12, 34, 10, '#90c8ff', 150)
    cv.poly([(10, 5), (27, 3), (27, 20), (10, 17)], '#a87048', O)
    cv.ell(5, 4, 10, 15, '#4a2c28', O)
    cv.rect(16, 5, 2, 13, '#8c8090')
    cv.rect(23, 4, 2, 15, '#8c8090')


sprite('bucket-tipped', 35, 23, tipped)


# ---------- the keep tub, where banked koi are safe ----------
def keep(cv, level):
    cv.ell(0, 0, 34, 13, '#38548c', O)
    local = random.Random(8)
    for i in range(level * 2):
        x, y = local.randrange(4, 24), local.randrange(2, 8)
        cv.rect(x, y, 6, 3, ['#ff8c48', '#fff4ec', '#f4cc4c', '#ff6c48'][i % 4])
        cv.rect(x - 2, y, 2, 1, ['#ff8c48', '#fff4ec', '#f4cc4c', '#ff6c48'][i % 4])
    cv.poly([(0, 6), (1, 17), (8, 20), (25, 20), (32, 17), (33, 6), (30, 10), (24, 12), (9, 12), (3, 10)],
            '#8c5c44', O)
    for x in (6, 13, 20, 27):
        cv.rect(x, 12, 1, 7, '#5a3a2e')
    cv.rect(3, 15, 28, 2, '#8c8090')


for level in range(6):
    sprite(f'keep{level}', 34, 21, lambda cv, n=level: keep(cv, n))


def bobber(cv):
    cv.rect(2, 0, 1, 2, '#f4efd8')
    cv.ell(0, 2, 5, 6, '#f4efd8', O)
    cv.rect(1, 3, 3, 2, '#c84838')


sprite('bobber', 5, 8, bobber)


# ---------- write ----------
def pack():
    """Shelf-pack the pictures, tallest first."""
    order = sorted(sprites, key=lambda n: -sprites[n].height)
    width, x, y, shelf, where = 256, 0, 0, 0, {}
    for name in order:
        im = sprites[name]
        if x + im.width > width:
            x, y, shelf = 0, y + shelf + 1, 0
        where[name] = [x, y, im.width, im.height]
        x += im.width + 1
        shelf = max(shelf, im.height)
    sheet = Image.new('RGBA', (width, y + shelf), (0, 0, 0, 0))
    for name in order:
        sheet.paste(sprites[name], tuple(where[name][:2]))
    sheet.save(SHEET)
    return where


where = pack()
lines = ',\n'.join(f'  "{name}": [{", ".join(map(str, where[name]))}]' for name in sorted(where))
FRAMES.write_text('{\n' + lines + '\n}\n', encoding='utf-8')
print('pictures', len(sprites))
