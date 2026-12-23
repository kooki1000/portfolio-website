"""The town plan, in art pixels (1 art px is shown as 3 screen px at 1440 x 900).

build.py draws from these numbers and writes them to src/game/data/town.json, so the picture, the collision
boxes and the places the visitor can use stay in step.
"""

W, H = 1152, 736
START = (576, 438)  # feet position: just north of the main bridge
BOAT = (1000, 498)  # where the cormorant boat floats, beside the jetty
GUEST = (690, 424)  # the Big Guest's feet, on the grass beside the dumpling stalls

RIVER = (456, 520)  # top and bottom of the water
MAIN_BRIDGE = (556, 596)  # left and right of the walkway
CAT_BRIDGE = (228, 300)
STREET = (316, 352)

POND = (820, 630, 122, 58)  # centre x, centre y, half width, half height

# Where the forest round the town begins: left, top, right, bottom
EDGE = (20, 36, W - 20, H - 26)

# Things the visitor cannot walk through: (x, y, width, height)
blocked = []


def block(x, y, w, h):
    blocked.append((int(x), int(y), int(w), int(h)))


# Places that answer to Talk, Check or Play. (x, y) is where the visitor stands to use them,
# r how close is close enough, (hx, hy, hw, hh) the area that can be clicked.
spots = []


def spot(key, verb, x, y, r, hit):
    spots.append({'key': key, 'verb': verb, 'x': x, 'y': y, 'r': r, 'hit': list(hit)})


# Name plates for the four mini-game places and a few landmarks: (key, x, y). The names are in
# src/content/game/.
PLATES = [
    ('temple', 576, 30),
    ('courtyard', 694, 176),
    ('hilltop', 112, 70),
    ('rooftops', 976, 76),
    ('pond', 820, 706),
    ('inn', 384, 204),
    ('shop', 768, 204),
]

# Where "go there" on the map drops the visitor: (mini-game, the plate naming its place, x, y)
PLACES = [
    ('merge', 'courtyard', 624, 252),
    ('spark', 'rooftops', 940, 166),
    ('koi', 'pond', 682, 618),
    ('wish', 'hilltop', 186, 156),
]
