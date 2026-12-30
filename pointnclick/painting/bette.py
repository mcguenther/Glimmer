"""Build Bette's figure in pieces from the painted sheets in `assets-src/pointnclick/raw/bette/`: python3 pointnclick/painting/bette.py"""
import numpy as np

from workshop import Workshop

shop = Workshop('bette')
paint, end, save = shop.paint, shop.end, shop.save
B, H = 'parts-body', 'parts-head'
DESIGN = .2826
LINE_OF_ARM = .226


def place(x, y):
    """Where a pixel of the whole figure in `design` lies."""
    return (x - 492) * DESIGN, (y - 1504) * DESIGN


parts = []


def add(identity, picture, at, **more):
    parts.append({'id': identity, 'picture': picture, 'at': [round(v, 2) for v in at], **more})


def below(at, length, angle):
    a = np.radians(angle)
    return at[0] - length * np.sin(a), at[1] + length * np.cos(a)


# The sleeve is one straight tube, open at the cuff: the hand comes out in front of its dark inside and behind its front edge.
SLEEVE, SHOULDER, ELBOW, CUFF = (785, 40, 930, 490), (854, 92), 275, 447
RIM = lambda x, y: y < 433 + 18 * np.clip(abs(x - 857) / 54, 0, 1) ** 2


def arm(side, shoulder, upper, fore, hands, short=1.0):
    """`upper` and `fore` are the angles both bones rest in, `short` how much of the forearm one sees when it points at us."""
    s = LINE_OF_ARM
    elbow = below(shoulder, (ELBOW - SHOULDER[1]) * s, upper)
    wrist = below(elbow, (CUFF - ELBOW) * s * short, fore)
    whole = paint(B, SLEEVE, SHOULDER, shoulder, s, upper)
    save(f'upper-arm-{side}', end(whole, elbow, upper + 180, 11.7, False), shoulder)
    tube = lambda **more: end(paint(B, SLEEVE, (854, ELBOW), elbow, (s, s * short), fore, **more), elbow, fore, 11.7, True)
    save(f'cuff-{side}', tube(keep=lambda x, y: y > 400), elbow)
    save(f'forearm-{side}', tube(keep=RIM), elbow)
    add(f'cuff-{side}', f'cuff-{side}', elbow, on=f'forearm-{side}')
    for state, (box, pin, scale, angle, keep) in hands.items():
        # The open hand is painted as the right one; she offers with her left.
        save(f'hand-{side}-{state}', paint(B, box, pin, wrist, scale, angle, state == 'open', keep=keep), wrist)
        add(f'hand-{side}' if state == next(iter(hands)) else f'hand-{side}-{state}', f'hand-{side}-{state}', wrist, on=f'forearm-{side}', **({'show': f'hand-{side}:{state}'} if len(hands) > 1 else {}))
    add(f'forearm-{side}', f'forearm-{side}', elbow, on=f'upper-arm-{side}')
    add(f'upper-arm-{side}', f'upper-arm-{side}', shoulder, on='chest')


def body():
    left = paint(B, (1015, 505, 1255, 925), (1134, 905), place(392, 1504), .226)
    right = paint(B, (1285, 505, 1520, 925), (1400, 905), place(588, 1504), .226)
    save('boots', shop.over(left, right), (0, 0))
    add('boots', 'boots', (0, 0))
    waist = place(488, 720)
    robe = lambda **more: paint(B, (40, 10, 470, 930), (254, 915), place(485, 1270), (.265, .273), **more)
    # The neck stands in the neckline: behind the nightshirt, in front of the inside of the collar.
    hole = lambda x, y, more=0: (abs(x - 257) < 44 + more) & (y < 72 + more - 8 * np.clip(abs(x - 257) / 40, 0, 1) ** 2) & (y > 20)
    save('robe-back', robe(keep=lambda x, y: hole(x, y, 6)), waist)
    save('robe', robe(keep=lambda x, y: ~hole(x, y)), waist)
    add('robe-back', 'robe-back', waist, on='chest')
    neck = place(497, 445)
    save('neck', paint(H, (1505, 645, 1630, 825), (1566, 805), place(497, 472), .17), neck)
    add('neck', 'neck', neck, on='chest')
    add('chest', 'robe', waist)
    knot = place(493, 722)
    save('belt', paint(B, (485, 105, 720, 485), (606, 158), knot, .245, keep=lambda x, y: (abs(x - 606) < 27 + np.clip(y - 165, 0, 25)) | (y > 188)), knot)
    add('belt', 'belt', knot, on='chest', sway=2)


def head():
    joint = place(497, 385)

    def piece(name, box, pin, at, scale, **more):
        save(name, paint(H, box, pin, place(*at), scale * DESIGN), more.pop('joint', joint))

    piece('hair-back', (400, 125, 812, 530), (606, 137), (495, 104), .618)
    piece('bun', (1264, 170, 1660, 430), (1467, 307), (499, 92), .65, joint=place(499, 150))
    piece('head', (15, 125, 390, 568), (205, 553), (495, 395), .6)
    piece('hair-front', (820, 125, 1268, 482), (1043, 137), (495, 102), .618)
    piece('eyes-open', (30, 635, 305, 815), (174, 765), (499, 263), .57)
    piece('eyes-shut', (355, 640, 628, 805), (490, 760), (499, 263), .57)
    piece('glasses', (652, 710, 938, 795), (795, 750), (499, 303), .58)
    piece('mouth-shut', (985, 722, 1130, 772), (1056, 750), (497, 345), .62)
    piece('mouth-small', (1175, 722, 1288, 784), (1231, 750), (497, 346), .62)
    piece('mouth-open', (1332, 707, 1452, 800), (1391, 750), (497, 350), .62)
    at = parts.index(next(p for p in parts if p['id'] == 'robe-back'))
    parts.insert(at, {'id': 'hair-back', 'picture': 'hair-back', 'at': [round(v, 2) for v in joint], 'on': 'head'})
    parts.insert(at, {'id': 'bun', 'picture': 'bun', 'at': [round(v, 2) for v in place(499, 150)], 'on': 'head', 'sway': 1.6})
    add('head', 'head', joint, on='neck')
    for eyes in ('open', 'shut'):
        add(f'eyes-{eyes}', f'eyes-{eyes}', joint, on='head', show=f'eyes:{eyes}')
    for mouth in ('shut', 'small', 'open'):
        add(f'mouth-{mouth}', f'mouth-{mouth}', joint, on='head', show=f'mouth:{mouth}')
    add('glasses', 'glasses', joint, on='head')
    add('hair-front', 'hair-front', joint, on='head')


def arms():
    s = .215
    arm('near', place(404, 498), 34, -84, {'mug': ((525, 590, 930, 790), (688, 727), s, 0, lambda x, y: x > 640)}, .42)
    hands = {
        'relaxed': ((985, 105, 1135, 440), (1054, 238), s, -10, lambda x, y: y > 195),
        'open': ((1175, 110, 1370, 445), (1290, 245), s, -10, lambda x, y: y > 200),
        'point': ((1445, 105, 1600, 450), (1513, 240), s, -10, lambda x, y: y > 195),
    }
    arm('far', place(572, 498), -17, -11, hands)


if __name__ == '__main__':
    body()
    head()
    arms()
    poses = {
        'rest': {},
        # The mug stays upright, whatever the arm does.
        'offer': {'upper-arm-far': -6, 'forearm-far': -62, 'hand-far': 'open', 'head': -2},
        'point': {'upper-arm-far': -8, 'forearm-far': -74, 'hand-far': 'point', 'head': 2},
        'mug': {'upper-arm-near': 5, 'forearm-near': -17, 'hand-near': 12, 'head': 2.5},
        'both': {'upper-arm-near': 4, 'forearm-near': -10, 'hand-near': 6, 'upper-arm-far': -4, 'forearm-far': -48, 'hand-far': 'open', 'chest': .6},
    }
    shop.write({'stand': {'replaces': 'bedroom/bette.svg', 'frame': [-82, -421, 84.5, 15.3], 'parts': parts, 'poses': poses, 'talk': ['rest', 'offer', 'mug', 'both', 'rest']}}, name='Bette')
