"""The Big Guest: round, teal and always hungry, with a red festival headband and a glowing bud.

build.py writes them to src/assets/game/guest.png for the town. `big_guest` draws one face at any
size, so that a screen that wants them larger can draw them from the same shapes.
"""
from PIL import Image, ImageChops, ImageDraw

from lib import C

O = '#2a1c30'
BODY, DARK, DEEP, LIGHT, SHINE = '#3f9c88', '#2f7c74', '#276468', '#5cbc98', '#8cd8ac'
BELLY, BELLY_DARK = '#f6e4b8', '#e2c494'
RED, RED_DARK, RED_LIGHT, GOLD = '#d84c3c', '#a83038', '#f47c58', '#ffd964'

# The size of one picture at scale 1, and the point of it that stands on the ground.
SIZE = (80, 94)
ANCHOR = (40, 90)

# In the order of the frames in guest.png.
FACES = ('droopy', 'sigh', 'brighter', 'bright', 'full', 'gape')


class _Pen:
    """Draws in the guest's own units, scaled to the picture."""

    def __init__(self, k):
        self.k = k
        self.size = (round(SIZE[0] * k), round(SIZE[1] * k))
        self.im = Image.new('RGBA', self.size, (0, 0, 0, 0))

    def xy(self, points):
        return [(round(x * self.k), round(y * self.k)) for x, y in points]

    def box(self, x0, y0, x1, y1):
        k = self.k
        return [round(x0 * k), round(y0 * k), round(x1 * k) - 1, round(y1 * k) - 1]

    def mask(self, *ellipses, polys=()):
        mask = Image.new('L', self.size, 0)
        draw = ImageDraw.Draw(mask)
        for e in ellipses:
            draw.ellipse(self.box(*e), fill=255)
        for p in polys:
            draw.polygon(self.xy(p), fill=255)
        return mask

    def fill(self, mask, colour, clip=None):
        if clip is not None:
            mask = ImageChops.multiply(mask, clip)
        self.im.paste(Image.new('RGBA', self.size, C(colour)), (0, 0), mask)

    def outlined(self, mask, colour):
        """A shape with a one-pixel dark edge round it."""
        edge = mask
        for dx, dy in ((1, 0), (-1, 0), (0, 1), (0, -1)):
            # Pasted rather than offset, which would wrap an edge round to the other side.
            moved = Image.new('L', self.size, 0)
            moved.paste(mask, (dx, dy))
            edge = ImageChops.lighter(edge, moved)
        self.fill(edge, O)
        self.fill(mask, colour)

    def ell(self, x0, y0, x1, y1, colour, outline=False, clip=None):
        mask = self.mask((x0, y0, x1, y1))
        if outline:
            self.outlined(mask, colour)
        else:
            self.fill(mask, colour, clip)

    def poly(self, points, colour, outline=False, clip=None):
        mask = self.mask(polys=[points])
        if outline:
            self.outlined(mask, colour)
        else:
            self.fill(mask, colour, clip)

    def line(self, points, colour, width=1):
        ImageDraw.Draw(self.im).line(self.xy(points), fill=C(colour),
                                     width=max(1, round(width * self.k)))

    def rect(self, x0, y0, x1, y1, colour):
        ImageDraw.Draw(self.im).rectangle(self.box(x0, y0, x1, y1), fill=C(colour))


def _bud(p):
    p.line([(40, 19), (40, 13), (42, 9)], O, 4)
    p.line([(40, 19), (40, 13), (42, 9)], '#5aab52', 2)
    p.poly([(39, 16), (31, 9), (33, 17)], '#74c45c', outline=True)
    p.ell(37, 1, 49, 13, '#ffd068', outline=True)
    p.ell(39, 3, 46, 10, '#fff2b4')


def _body(p):
    shape = p.mask((12, 16, 68, 76), (3, 38, 77, 89))
    p.outlined(shape, DARK)
    # Lit from the upper left: the same shape, nudged towards the light, keeps a darker rim below.
    p.fill(ImageChops.multiply(shape, ImageChops.offset(shape, round(-4 * p.k), round(-4 * p.k))), BODY)
    p.ell(14, 19, 50, 46, LIGHT, clip=shape)
    p.ell(20, 22, 33, 29, SHINE, clip=shape)
    # Freckles.
    for x, y in ((62, 40), (66, 45), (60, 47), (14, 66), (11, 61), (68, 62)):
        p.rect(x, y, x + 2, y + 1, DEEP)
    p.ell(19, 66, 61, 98, BELLY, clip=shape)
    p.ell(26, 84, 56, 98, BELLY_DARK, clip=shape)
    for y in (76, 82):
        p.line([(33, y), (40, y + 1), (47, y)], BELLY_DARK)


def _headband(p):
    shape = p.mask((12, 16, 68, 76), (3, 38, 77, 89))
    band = p.mask(polys=[[(6, 37), (22, 29), (40, 27), (58, 29), (74, 37), (74, 43), (58, 36),
                          (40, 34), (22, 36), (6, 43)]])
    band = ImageChops.multiply(band, shape)
    p.outlined(band, RED)
    p.line([(19, 31), (40, 28), (58, 30)], RED_LIGHT)
    # A gold seal in the middle, and the knot with its two tails on the right.
    p.ell(36, 27, 45, 35, GOLD, outline=True)
    p.rect(39, 29, 42, 32, RED_DARK)
    p.poly([(68, 34), (78, 26), (75, 37)], RED_LIGHT, outline=True)
    p.poly([(69, 37), (78, 45), (71, 46)], RED, outline=True)
    p.ell(66, 32, 73, 40, RED_DARK, outline=True)


def _paws(p, chopsticks):
    for x in (18, 46):
        p.ell(x, 83, x + 16, 93, DARK, outline=True)
        p.ell(x + 2, 84, x + 13, 90, BODY)
    if chopsticks:
        for (x0, y0), (x1, y1), wood in (((64, 74), (71, 46), '#d8a070'), ((69, 74), (78, 49), '#b87c50')):
            p.line([(x0, y0), (x1, y1)], O, 3.6)
            p.line([(x0, y0), (x1, y1)], wood, 1.6)
    for x, y in ((6, 66), (58, 66)):
        p.ell(x, y, x + 16, y + 14, DARK, outline=True)
        p.ell(x + 2, y + 1, x + 13, y + 10, BODY)
        for i in range(3):
            p.rect(x + 4 + i * 4, y + 11, x + 5 + i * 4, y + 14, O)


def _cheeks(p, big=False):
    for x in ((14, 56) if not big else (13, 55)):
        p.ell(x, 52, x + (11 if big else 9), 59 if big else 58, '#f09c98')


def _open_eye(p, x, sparkle=False):
    p.ell(x, 40, x + 13, 55, '#ffffff', outline=True)
    p.ell(x + 2, 43, x + 11, 54, O)
    p.rect(x + 3, 44, x + 7, 48, '#ffffff')
    p.rect(x + 8, 51, x + 10, 53, '#ffffff')
    if sparkle:
        p.rect(x + 3, 51, x + 4, 52, '#ffffff')


def _droopy_eye(p, x, left):
    p.ell(x, 41, x + 13, 54, '#ffffff', outline=True)
    p.ell(x + 3, 46, x + 10, 54, O)
    p.rect(x + 4, 48, x + 6, 50, '#ffffff')
    # A heavy lid, lower on the outer side, so that they look sorry for themselves.
    outer, inner = (49, 45) if left else (45, 49)
    lid = [(x - 2, 38), (x + 15, 38), (x + 15, inner), (x - 2, outer)]
    p.fill(p.mask(polys=[lid]), BODY, clip=p.mask((x - 1, 40, x + 14, 55)))
    p.line([(x - 1, outer), (x + 13, inner)], O, 1.4)
    brow = [(x, 38), (x + 11, 34)] if left else [(x + 2, 34), (x + 13, 38)]
    p.line(brow, O, 1.4)


def _face(p, face):
    left, right = 21, 46
    if face == 'droopy':
        _droopy_eye(p, left, True)
        _droopy_eye(p, right, False)
        p.line([(34, 63), (37, 61), (40, 63), (43, 61), (46, 63)], O, 1.4)
        p.rect(46, 64, 49, 68, '#90e8ff')
        p.rect(46, 68, 49, 70, '#d8faff')
    elif face == 'sigh':
        for x in (left, right):
            p.line([(x, 47), (x + 3, 50), (x + 9, 50), (x + 12, 47)], O, 1.6)
        p.line([(left, 39), (left + 10, 36)], O, 1.4)
        p.line([(right + 2, 36), (right + 12, 39)], O, 1.4)
        p.ell(35, 57, 46, 68, '#5a1c34', outline=True)
        p.ell(37, 62, 44, 67, '#e86878')
    elif face == 'brighter':
        _open_eye(p, left)
        _open_eye(p, right)
        p.line([(32, 59), (36, 63), (44, 63), (48, 59)], O, 1.6)
    elif face == 'bright':
        _open_eye(p, left, True)
        _open_eye(p, right, True)
        mouth = [(29, 57), (51, 57), (48, 65), (43, 69), (37, 69), (32, 65)]
        p.poly(mouth, '#5a1c34', outline=True)
        p.ell(33, 63, 47, 72, '#e86878', clip=p.mask(polys=[mouth]))
        p.rect(33, 58, 37, 61, '#ffffff')
        p.rect(43, 58, 47, 61, '#ffffff')
    elif face == 'full':
        for x in (left, right):
            p.line([(x, 50), (x + 6, 44), (x + 12, 50)], O, 2.2)
        p.line([(29, 58), (33, 63), (37, 64), (40, 61), (43, 64), (47, 63), (51, 58)], O, 1.6)
        p.rect(45, 64, 49, 68, '#ffffff')
    elif face == 'gape':
        _open_eye(p, left, True)
        _open_eye(p, right, True)
        p.ell(24, 55, 56, 79, '#5a1c34', outline=True)
        inside = p.mask((24, 55, 56, 79))
        p.ell(29, 69, 51, 86, '#e86878', clip=inside)
        for x in (30, 44):
            p.rect(x, 55, x + 6, 61, '#ffffff')
    else:
        raise ValueError(face)
    _cheeks(p, face == 'full')


def big_guest(face='droopy', k=1.0, chopsticks=True):
    """The Big Guest with one of the FACES, `k` times the size they are in the town."""
    p = _Pen(k)
    _bud(p)
    _body(p)
    _headband(p)
    _face(p, face)
    _paws(p, chopsticks)
    return p.im


def sheet():
    """All the faces side by side, in the order of FACES."""
    w, h = SIZE
    strip = Image.new('RGBA', (w * len(FACES), h), (0, 0, 0, 0))
    for i, face in enumerate(FACES):
        strip.paste(big_guest(face), (i * w, 0))
    return strip


# The thought of a dumpling, which hangs over them while they are hungry.
BUBBLE_SIZE = (27, 29)


def bubble():
    w, h = BUBBLE_SIZE
    p = Image.new('RGBA', (w, h), (0, 0, 0, 0))
    d = ImageDraw.Draw(p)
    d.ellipse([0, 0, w - 1, 22], fill=C('#fffaf0'), outline=C(O))
    d.ellipse([w // 2 - 3, 21, w // 2 + 2, 26], fill=C('#fffaf0'), outline=C(O))
    d.rectangle([w // 2 - 1, 27, w // 2, 28], fill=C(O))
    # A plump dumpling, pinched along the top.
    d.pieslice([5, 6, 21, 26], 180, 360, fill=C('#fbe6b8'), outline=C(O))
    d.line([5, 16, 21, 16], fill=C(O))
    d.line([6, 15, 20, 15], fill=C('#e2b878'))
    for x in (9, 13, 17):
        d.line([x, 7, x, 9], fill=C('#c89058'))
    return p
