"""Build Mika's figure in pieces from the painted sheets (needs Pillow, numpy and scipy).

Usage: python3 pointnclick/painting/mika.py [folder with the sheets]
Every piece is laid out in the figure's own pixels: origin between the feet, up is negative, 420 tall. At a joint the
lower piece ends round and with its outline; the upper one lies on top and ends round without, so no line crosses.
"""
import json
import sys
from functools import lru_cache
from pathlib import Path

import numpy as np
from PIL import Image
from scipy import ndimage

kit = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(kit / 'lab/tools'))
from cutting import cut  # noqa: E402

sheets = Path(sys.argv[1]) if len(sys.argv) > 1 else kit.parent / 'assets-src/pointnclick/raw/mika'
out = kit / 'figures/mika'
DENSITY = 2.6
LEFT, TOP, WIDTH, HEIGHT = -130, -450, 260, 480
LINE = 2
SIZE = round(WIDTH * DENSITY), round(HEIGHT * DENSITY)
xs, ys = np.meshgrid((np.arange(SIZE[0]) + .5) / DENSITY + LEFT, (np.arange(SIZE[1]) + .5) / DENSITY + TOP)


@lru_cache(None)
def source(sheet, box):
    """Colours weighted by alpha, or the magenta would come back at the edges."""
    rgba = cut(Image.open(sheets / f'{sheet}.png').convert('RGB').crop(box), every_shape=True).astype(float)
    # Nothing on Mika is pink: what is, is ground shining through a narrow gap.
    pink = (rgba[..., 2] > rgba[..., 1]) & (rgba[..., 0] > rgba[..., 2])
    rgba[..., 2] = np.where(pink, rgba[..., 1], rgba[..., 2])
    rgba[..., :3] *= rgba[..., 3:] / 255
    return rgba


def paint(sheet, box, pin, at, scale, angle=0, flip=False, keep=None):
    """The part of a sheet inside `box`, with its pixel `pin` at `at`. `scale` may differ across and along; `keep` is a mask by pixels."""
    rgba = source(sheet, box)
    if keep:
        rows, columns = np.mgrid[0:rgba.shape[0], 0:rgba.shape[1]]
        rgba = rgba * ndimage.gaussian_filter(keep(columns + box[0], rows + box[1]).astype(float), .8)[..., None]
    across, along = scale if isinstance(scale, tuple) else (scale, scale)
    a = np.radians(angle)
    dx, dy = xs - at[0], ys - at[1]
    u = (dx * np.cos(a) + dy * np.sin(a)) * (-1 if flip else 1) / across + pin[0] - box[0]
    v = (-dx * np.sin(a) + dy * np.cos(a)) / along + pin[1] - box[1]
    # Blurred first, so that making it smaller leaves no jagged edges.
    soft = [max(0, .42 * (1 / (s * DENSITY) - 1)) for s in (along, across)]
    planes = [ndimage.map_coordinates(ndimage.gaussian_filter(rgba[..., c], soft), [v - .5, u - .5], order=1, cval=0) for c in range(4)]
    return np.dstack(planes)


def over(*layers):
    """From back to front."""
    result = np.zeros((SIZE[1], SIZE[0], 4))
    for layer in layers:
        result = layer + result * (1 - layer[..., 3:] / 255)
    return result


def ramp(distance):
    return np.clip(distance * DENSITY + .5, 0, 1)


def end(layer, at, towards, radius, outlined):
    """Cut a tube at the joint `at`. The rest lies in the direction `towards` (degrees, 0 is down, clockwise like the pieces); the end is round."""
    a = np.radians(towards)
    along = -(xs - at[0]) * np.sin(a) + (ys - at[1]) * np.cos(a)
    distance = np.hypot(xs - at[0], ys - at[1])
    disc = ramp((radius if outlined else radius - LINE) - distance)
    result = layer * np.maximum(ramp(along), disc)[..., None]
    if outlined:
        ring = ramp(distance - radius + LINE) * disc * ramp(-along) * layer[..., 3] / 255
        dark = np.array([74, 24, 8, 255.])
        result = result * (1 - ring[..., None]) + dark * ring[..., None] * (result[..., 3:] / 255)
    return result


joints = {}


def save(name, layer, at):
    alpha = layer[..., 3]
    rows, columns = np.where(alpha > 2)
    left, top, right, bottom = max(0, columns.min() - 1), max(0, rows.min() - 1), min(SIZE[0], columns.max() + 2), min(SIZE[1], rows.max() + 2)
    piece = layer[top:bottom, left:right].copy()
    piece[..., :3] = piece[..., :3] / np.maximum(piece[..., 3:], 1) * 255
    (out / 'parts').mkdir(parents=True, exist_ok=True)
    Image.fromarray(np.clip(piece, 0, 255).round().astype('uint8')).save(out / f'parts/{name}.webp', quality=88, method=6)
    joints[name] = {
        'file': f'parts/{name}.webp', 'size': [round((right - left) / DENSITY, 2), round((bottom - top) / DENSITY, 2)],
        'pivot': [round(at[0] - LEFT - left / DENSITY, 2), round(at[1] - TOP - top / DENSITY, 2)],
    }


# --- arms: shared by all views, hanging straight down from the shoulder at 0, 0 of a scratch place ----------------
ARM = (1495, 40, 1625, 530)
SLEEVE = .278
SHOULDER = (1557.5, 97)
ELBOW, WRIST = 33, 73.7
HANDS = {'relaxed': (385, 560, 556, 840, 471), 'hold': (72, 560, 243, 830, 158), 'open': (695, 560, 922, 850, 798.5)}


def arm(name, angle=0, flip=False):
    """Three pieces and four hands. `angle` is painted in, as the arms hang away from the body in front and behind."""
    at = (0, -250)
    a = np.radians(angle)
    down = lambda length: (at[0] - length * np.sin(a), at[1] + length * np.cos(a))
    whole = paint('parts-front-back', ARM, SHOULDER, at, SLEEVE, angle, flip)
    elbow, wrist = down(ELBOW), down(WRIST)
    save(f'upper-arm{name}', end(whole, elbow, angle + 180, 12.65, False), at)
    save(f'forearm{name}', end(end(whole, elbow, angle, 12.65, True), wrist, angle + 180, 7.4, False), elbow)
    for hand, (left, top, right, bottom, middle) in HANDS.items():
        shape = paint('parts-arms', (left, top, right, bottom), (middle, 618), wrist, .18, angle, flip)
        save(f'hand-{hand}{name}', end(shape, wrist, angle, 7.4, True), wrist)
    save(f'hand-point{name}', end(whole, wrist, angle, 7.4, True), wrist)
    return [tuple(round(p - q, 2) for p, q in zip(point, at)) for point in (elbow, wrist)]


# --- legs from the side -------------------------------------------------------------------------------------------
TUBE, TUBE_MIDDLE = (1062, 170, 1200, 830), 1128
HIP, KNEE, ANKLE = -216, -126, -36
BOOT, BOOT_SCALE = (1300, 450, 1645, 830), .2265
HEEL_JOINT = (1407, 659)


def opening(columns, rows, middle, half, top, depth):
    """True where one sees the boot in front of the leg: below the front edge of its opening."""
    u = np.clip((columns - middle) / half, -1, 1)
    return rows > top + depth * np.sqrt(1 - u * u)


def side_leg():
    tube = lambda pin, at, along: paint('parts-body', TUBE, (TUBE_MIDDLE, pin), at, (.202, along))
    thigh = tube(260, (0, HIP), .29)
    save('thigh', end(end(thigh, (0, HIP), 0, 11.5, False), (0, KNEE), 180, 11.2, False), (0, HIP))
    boot = lambda **more: paint('parts-body', BOOT, HEEL_JOINT, (0, ANKLE), BOOT_SCALE, **more)
    calf = end(end(tube(560, (0, KNEE), .29), (0, KNEE), 0, 11.2, True), (0, ANKLE - 30), 180, 10, False)
    front = boot(keep=lambda x, y: opening(x, y, 1406, 72, 487, 20))
    shaft = end(over(boot(), calf, front), (0, ANKLE), 180, 18.4, False)
    save('shin', shaft, (0, KNEE))
    save('foot', end(boot(), (0, ANKLE), 0, 18.4, True), (0, ANKLE))
    save('hips', end(end(paint('parts-body', TUBE, (TUBE_MIDDLE, 260), (0, -228), (.235, .29)), (0, -211), 180, 13.5, False), (0, -225), 0, 13.5, False), (0, -212))


# --- the head from the side, in pixels of `parts-body`, where it is painted whole --------------------------------
def side_head():
    place = lambda x, y: ((x - 436) * .2192 - 2, (y - 597) * .2192 - 302)
    piece = lambda sheet, box, scale, shift, **more: paint(sheet, box, (0, 0), place(*shift), scale * .2192, **more)
    H = 'parts-head-side'
    joint = place(436, 575)
    # The skull behind the ear would show between the locks.
    bare = lambda x, y: (x > np.interp(y, [150, 380, 386, 400, 425, 450, 470], [260, 200, 158, 133, 116, 108, 0]))
    save('head', piece(H, (50, 150, 480, 590), .84, (251, 100), keep=bare), joint)
    save('hair-back', piece(H, (480, 10, 1070, 630), .96, (-434, 39)), place(330, 330))
    save('hair-front', piece(H, (1100, 45, 1650, 530), 1, (-1003, 5)), place(500, 250))
    save('eyes-open', piece(H, (110, 650, 280, 890), .634, (419, -82)), joint)
    save('eyes-shut', piece(H, (395, 655, 560, 875), .634, (238, -83)), joint)
    save('mouth-shut', piece(H, (680, 780, 825, 838), .45, (252, 158)), joint)
    save('mouth-small', piece(H, (945, 772, 1026, 862), .5, (104, 120)), joint)
    save('mouth-open', piece(H, (1145, 752, 1280, 870), .45, (45, 163)), joint)
    save('neck', piece(H, (1398, 708, 1532, 895), .68, (-561, 72)), place(436, 660))


def side():
    side_leg()
    side_head()
    save('chest', paint('parts-body', (722, 318, 974, 774), (852, 757), (1.5, -215), (.1835, .197)), (0, -212))
    (ex, ey), (wx, wy) = arm('')
    shoulder = (-5, -264)
    parts = []

    def add(identity, picture, at, **more):
        parts.append({'id': identity, 'picture': picture, 'at': [round(v, 2) for v in at], **more})

    def add_arm(which, dx, shade):
        x, y = shoulder[0] + dx, shoulder[1]
        for hand in ('relaxed', 'hold', 'open', 'point'):
            add(f'hand-{which}' if hand == 'relaxed' else f'hand-{which}-{hand}', f'hand-{hand}', (x + wx, y + wy), on=f'forearm-{which}', show=f'hand-{which}:{hand}', **shade)
        add(f'forearm-{which}', 'forearm', (x + ex, y + ey), on=f'upper-arm-{which}', **shade)
        add(f'upper-arm-{which}', 'upper-arm', (x, y), on='chest', **shade)

    def add_leg(which, dx, shade):
        add(f'foot-{which}', 'foot', (dx, ANKLE), **shade)
        add(f'shin-{which}', 'shin', (dx, KNEE), **shade)
        add(f'thigh-{which}', 'thigh', (dx, HIP), **shade)

    dark = {'shade': .82}
    add_arm('far', 9, dark)
    add_leg('far', 4, dark)
    add('hips', 'hips', (0, -212))
    add_leg('near', -3, {})
    at = lambda name, x, y: ((x - 436) * .2192 - 2, (y - 597) * .2192 - 302)
    head = at('', 436, 575)
    add('hair-back', 'hair-back', at('', 330, 330), on='head', sway=2.2)
    add('neck', 'neck', at('', 436, 660), on='chest')
    add('chest', 'chest', (0, -212))
    add('head', 'head', head, on='neck')
    for eyes in ('open', 'shut'):
        add(f'eyes-{eyes}', f'eyes-{eyes}', head, on='head', show=f'eyes:{eyes}')
    for mouth in ('shut', 'small', 'open'):
        add(f'mouth-{mouth}', f'mouth-{mouth}', head, on='head', show=f'mouth:{mouth}')
    add('hair-front', 'hair-front', at('', 500, 250), on='head', sway=1)
    add_arm('near', 0, {})
    poses = {
        'rest': {},
        'point': {'upper-arm-near': -52, 'forearm-near': -30, 'hand-near': 'point', 'head': 1},
        'offer': {'upper-arm-near': -18, 'forearm-near': -58, 'hand-near': 'open', 'head': -3},
        'both': {'upper-arm-near': -14, 'forearm-near': -62, 'hand-near': 'open', 'upper-arm-far': -26, 'forearm-far': -54, 'hand-far': 'open', 'chest': -1},
        'reach': {'upper-arm-near': -132, 'forearm-near': -14, 'hand-near': 'open', 'head': -9},
    }
    return {'parts': parts, 'poses': poses, 'talk': ['rest', 'offer', 'rest', 'both']}


# --- front and back, in pixels of `views`, where they are painted whole -------------------------------------------
VIEW = .468
SPREAD, FOOT, LEAN_ARM = 11, 34, 15
FRONT_HIP, FRONT_KNEE, FRONT_ANKLE = -214, -124, -34


def front_back(kind):
    toward = kind == 'toward'
    B = 'parts-front-back'
    parts = []
    middle = 829 if toward else 1332
    place = lambda x, y: ((x - middle) * VIEW, (y - 912) * VIEW)

    def add(identity, picture, at, **more):
        parts.append({'id': identity, 'picture': picture, 'at': [round(v, 2) for v in at], **more})

    # The boots stay upright, the leg slants a little from the hip into them. Both sides mirror each other.
    for which, sign in (('near', -1), ('far', 1)):
        flip = sign > 0
        name = f'{kind}-{which}'
        ankle = (sign * FOOT, FRONT_ANKLE)
        knee = (sign * (SPREAD + FOOT) / 2, FRONT_KNEE)
        hip = (sign * SPREAD, FRONT_HIP)
        box, pin, mouth = ((478, 508, 742, 886), (640, 730), 640) if toward else ((928, 508, 1162, 886), (1032, 730), 1032)
        boot = lambda **more: paint(B, box, pin, ankle, .2288, 0, flip, **more)
        save(f'shaft-{name}', boot(keep=lambda x, y: y < 600), ankle)
        save(f'foot-{name}', boot(keep=lambda x, y: opening(x, y, mouth, 68, 545, 14)), ankle)
        slant = np.degrees(np.arctan2(-(knee[0] - hip[0]), knee[1] - hip[1]))
        tube = paint('parts-body', TUBE, (TUBE_MIDDLE, 260), hip, (.205, .29), slant)
        save(f'thigh-{name}', end(tube, knee, slant + 180, 11.2, False), hip)
        slant = np.degrees(np.arctan2(-(ankle[0] - knee[0]), ankle[1] - knee[1]))
        tube = paint('parts-body', TUBE, (TUBE_MIDDLE, 560), knee, (.205, .29), slant)
        save(f'shin-{name}', end(end(tube, knee, slant, 11.2, True), (ankle[0], ankle[1] - 22), slant + 180, 10, False), knee)
        add(f'shaft-{which}', f'shaft-{name}', ankle, on=f'foot-{which}')
        add(f'shin-{which}', f'shin-{name}', knee)
        add(f'thigh-{which}', f'thigh-{name}', hip)
        add(f'foot-{which}', f'foot-{name}', ankle)
    # Only the crotch: it hides where the two trouser legs meet.
    save('hips-front', paint(B, (1180, 185, 1418, 446), (1298, 193), (0, -226), .262, keep=lambda x, y: (y < 305) & (abs(x - 1298) < 40)), (0, -212))
    add('hips', 'hips-front', (0, -212))

    for which, sign in (('near', -1), ('far', 1)):
        if toward:
            joint_offsets[which] = arm(f'-{which}', -sign * LEAN_ARM, sign > 0)
        (ex, ey), (wx, wy) = joint_offsets[which]
        x, y = sign * 17, -263
        for hand in HANDS_SHOWN:
            add(f'hand-{which}' if hand == 'relaxed' else f'hand-{which}-{hand}', f'hand-{hand}-{which}', (x + wx, y + wy), on=f'forearm-{which}', show=f'hand-{which}:{hand}')
        add(f'forearm-{which}', f'forearm-{which}', (x + ex, y + ey), on=f'upper-arm-{which}')
        add(f'upper-arm-{which}', f'upper-arm-{which}', (x, y), on='chest')

    head, neck = place(middle, 262), place(middle, 285)
    if toward:
        F = 'parts-head-front'
        piece = lambda box, pin, at, scale: paint(F, box, pin, place(*at), scale * VIEW)
        save('hair-back-toward', piece((515, 25, 1105, 562), (810, 290), (804, 143), .53), place(829, 150))
        save('head-toward', piece((50, 185, 500, 556), (275, 546), (834, 267), .43), head)
        save('hair-front-toward', piece((1115, 85, 1650, 527), (1400, 93), (815, 16), .51), place(829, 90))
        save('eyes-open-toward', piece((92, 660, 396, 848), (246, 785), (834, 191), .385), head)
        save('eyes-shut-toward', piece((488, 660, 796, 838), (641, 787), (834, 191), .385), head)
        save('mouth-shut-toward', piece((910, 752, 1090, 808), (999, 785), (834, 236), .33), head)
        save('mouth-small-toward', piece((1205, 752, 1282, 816), (1243, 785), (834, 239), .36), head)
        save('mouth-open-toward', piece((1408, 735, 1562, 836), (1485, 785), (834, 239), .33), head)
        save('neck-toward', paint('parts-head-side', (1398, 708, 1532, 895), (1464, 860), place(829, 300), .15), neck)
        add('hair-back', 'hair-back-toward', place(829, 150), on='head', sway=1.6)
        add('neck', 'neck-toward', neck, on='chest')
        save('chest-toward', paint(B, (62, 95, 280, 443), (171, 432), (0, -214), (.2425, .259)), (0, -212))
        add('chest', 'chest-toward', (0, -212))
        add('head', 'head-toward', head, on='neck')
        for eyes in ('open', 'shut'):
            add(f'eyes-{eyes}', f'eyes-{eyes}-toward', head, on='head', show=f'eyes:{eyes}')
        for mouth in ('shut', 'small', 'open'):
            add(f'mouth-{mouth}', f'mouth-{mouth}-toward', head, on='head', show=f'mouth:{mouth}')
        add('hair-front', 'hair-front-toward', place(829, 90), on='head', sway=.8)
    else:
        save('chest-away', paint(B, (370, 92, 594, 444), (482, 432), (0, -214), (.2425, .259)), (0, -212))
        save('head-away', paint(B, (645, 12, 1143, 450), (888, 430), place(1352, 268), .617 * VIEW), head)
        add('neck', 'neck-toward', neck, on='chest')
        add('chest', 'chest-away', (0, -212))
        add('head', 'head-away', head, on='neck', sway=.7)
    poses = {
        'rest': {},
        'point': {'upper-arm-far': -34, 'forearm-far': -36, 'hand-far': 'point', 'head': 2},
        'offer': {'upper-arm-near': 8, 'forearm-near': 62, 'hand-near': 'open', 'head': -3},
        'both': {'upper-arm-near': 6, 'forearm-near': 56, 'hand-near': 'open', 'upper-arm-far': -6, 'forearm-far': -56, 'hand-far': 'open'},
        'reach': {'upper-arm-far': -118, 'forearm-far': -20, 'hand-far': 'open', 'head': 3},
    }
    return {'parts': parts, 'poses': poses, 'talk': ['rest', 'offer', 'rest', 'both']}


HANDS_SHOWN = ('relaxed', 'hold', 'open', 'point')
joint_offsets = {}

if __name__ == '__main__':
    figure = {'id': 'mika', 'name': 'Mika', 'height': 420, 'player': True, 'joints': joints, 'views': {'side': side(), 'toward': front_back('toward'), 'away': front_back('away')}}
    text = json.dumps(figure, indent=1, ensure_ascii=False)
    (out / 'figure.json').write_text(text + '\n')
    print(len(joints), 'pieces,', sum(f.stat().st_size for f in (out / 'parts').glob('*.webp')) // 1024, 'kB')
