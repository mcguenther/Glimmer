"""Build the little man's figure in pieces from the painted sheets in `assets-src/pointnclick/raw/man/`: python3 pointnclick/painting/man.py"""
import numpy as np

from workshop import Workshop

shop = Workshop('man', room=(-190, -440, 380, 470))
paint, end, save = shop.paint, shop.end, shop.save
B, H = 'parts-body', 'parts-head'
DESIGN = .3158


def place(x, y):
    """Where a pixel of the whole figure in `design` lies."""
    return (x - 455) * DESIGN, (y - 1446) * DESIGN


def below(at, length, angle):
    a = np.radians(angle)
    return at[0] - length * np.sin(a), at[1] + length * np.cos(a)


def piece(identity, picture, at, **more):
    return {'id': identity, 'picture': picture, 'at': [round(v, 2) for v in at], **more}


WAIST, CHIN = place(465, 955), place(470, 640)
SLEEVE, SHOULDER, ELBOW, CUFF = (540, 110, 680, 440), (610, 178), 292, 418
ACROSS, ALONG = .345, .3
HAND = .285


def body():
    save('legs', paint(B, (1065, 490, 1465, 845), (1265, 832), place(441, 1446), .335), (0, 0))
    save('coat', paint(B, (20, 165, 540, 815), (282, 515), WAIST, .322), WAIST)


def head():
    def put(name, box, pin, at, scale):
        across, along = scale if isinstance(scale, tuple) else (scale, scale)
        save(name, paint(H, box, pin, place(*at), (across * DESIGN, along * DESIGN)), CHIN)

    put('hair', (402, 165, 820, 445), (608, 435), (472, 548), 1.3)
    put('head', (10, 165, 402, 515), (215, 377), (474, 505), 1.15)
    put('cap', (818, 165, 1224, 418), (1020, 177), (466, 115), (1.24, 1.07))
    put('moustache', (1226, 290, 1656, 442), (1440, 330), (474, 548), (1.2, 1.05))
    put('eyes-open', (55, 580, 385, 790), (224, 724), (476, 452), .95)
    put('eyes-shut', (465, 580, 793, 793), (631, 725), (476, 452), .95)
    put('mouth-shut', (915, 695, 1055, 762), (985, 730), (474, 625), .8)
    put('mouth-small', (1190, 685, 1292, 758), (1240, 722), (474, 622), .8)
    put('mouth-open', (1428, 662, 1583, 780), (1505, 722), (474, 616), .68)


def head_parts():
    on = {'on': 'head'}
    yield piece('hair', 'hair', CHIN, sway=.6, **on)
    yield piece('head', 'head', CHIN, on='chest')
    for eyes in ('open', 'shut'):
        yield piece(f'eyes-{eyes}', f'eyes-{eyes}', CHIN, show=f'eyes:{eyes}', **on)
    # The moustache hides the mouth and jumps a little with every syllable.
    for mouth, up in (('shut', 0), ('small', 1.2), ('open', 2.4)):
        yield piece(f'mouth-{mouth}', f'mouth-{mouth}', CHIN, show=f'mouth:{mouth}', **on)
        yield piece(f'moustache-{mouth}', 'moustache', (CHIN[0], CHIN[1] - up), show=f'mouth:{mouth}', **on)
    yield piece('cap', 'cap', CHIN, **on)


def closed_fist(sheet, box, pin, at, scale, centre, radius, fingers, rest):
    """A fist without its wrist: round and with its outline below `centre`. `fingers` and `rest` are painted over it as they are."""
    middle = at[0] + (centre[0] - pin[0]) * scale, at[1] + (centre[1] - pin[1]) * scale
    fist = paint(sheet, box, pin, at, scale, keep=lambda x, y: (abs(x - centre[0]) < radius + 3) & (y > centre[1] - 1.5 * radius) & ~rest(x, y))
    return shop.over(end(fist, middle, 180, radius * scale, True), paint(sheet, box, pin, at, scale, keep=lambda x, y: fingers(x, y) | rest(x, y)))


def arm(name, side, shoulder, upper, fore, hands, short=1.0):
    """The pieces of one arm. The hands lie behind the cuff, so that the wrist never shows a joint."""
    elbow = below(shoulder, (ELBOW - SHOULDER[1]) * ALONG, upper)
    wrist = below(elbow, (CUFF - ELBOW) * ALONG * short, fore)
    radius = 57.9 * ACROSS
    whole = paint(B, SLEEVE, SHOULDER, shoulder, (ACROSS, ALONG), upper)
    save(f'upper-arm-{name}', end(whole, elbow, upper + 180, radius, False), shoulder)
    save(f'forearm-{name}', end(paint(B, SLEEVE, (610, ELBOW), elbow, (ACROSS, ALONG * short), fore), elbow, fore, radius, True), elbow)
    held = []
    for state, (box, pin, scale, angle, keep) in hands.items():
        save(f'hand-{name}-{state}', paint(B, box, pin, wrist, scale, angle, state == 'open', keep=keep), wrist)
        show = {'show': f'hand-{side}:{state}'} if len(hands) > 1 else {}
        held.append(piece(f'hand-{side}' if state == next(iter(hands)) else f'hand-{side}-{state}', f'hand-{name}-{state}', wrist, on=f'forearm-{side}', **show))
    sleeve = [piece(f'forearm-{side}', f'forearm-{name}', elbow, on=f'upper-arm-{side}'), piece(f'upper-arm-{side}', f'upper-arm-{name}', shoulder, on='chest')]
    return held, sleeve, wrist


def views():
    left, right = place(262, 765), place(662, 765)
    bones = [piece('legs', 'legs', (0, 0)), piece('chest', 'coat', WAIST)]
    face = list(head_parts())
    sleeve, wrist = arm('list', 'near', left, 18, 222, {}, .42)[1:]
    save('hand-list', closed_fist(B, (1365, 60, 1625, 450), (1425, 300), wrist, HAND, (1436, 254), 63,
                                  lambda x, y: (x > 1440) & (y < 304), lambda x, y: (x > 1497) | (y < 180)), wrist)
    # The fist lies in front of the cuff.
    with_list = sleeve + [piece('hand-near', 'hand-list', wrist, on='forearm-near')]

    fist, carrying, wrist = arm('bag', 'far', right, -24, -16, {'fist': ((1145, 115, 1312, 412), (1226, 235), HAND, -6, lambda x, y: y > 190)})
    grip = below(wrist, 40, -10)
    save('bag', paint(B, (632, 482, 992, 855), (820, 510), grip, .3), grip)
    bag = piece('bag', 'bag', grip, on='hand-far', sway=2)

    hands = {
        'relaxed': ((712, 115, 872, 425), (796, 235), HAND, -10, lambda x, y: y > 190),
        'open': ((903, 115, 1094, 432), (1008, 235), HAND, -10, lambda x, y: y > 190),
    }
    free, loose, _ = arm('free', 'far', right, -24, -16, hands)

    # Reading: both hands and the long list are one piece, the sleeves reach up to it.
    top = place(462, 800)
    box, pin, scale = (55, 65, 1200, 1210), (626, 190), .132
    paper = lambda x, y: (abs(x - 626) < 236) | (y > 290) & (abs(x - 626) < 303) | (y > 540)
    fists = [closed_fist('parts-scroll', box, pin, top, scale, (626 + side * 339, 222), 102,
                         lambda x, y, side=side: ((x - 626) * side > 236) & ((x - 626) * side < 340) & (y < 296), lambda x, y: x < 0) for side in (-1, 1)]
    save('scroll', shop.over(paint('parts-scroll', box, pin, top, scale, keep=paper), *fists), top)
    scroll = [piece('scroll', 'scroll', top, on='chest')]
    near = arm('read-near', 'near', left, 12, 232, {}, .55)[1]
    far = arm('read-far', 'far', right, -12, -232, {}, .55)[1]

    talk = {'offer': {'upper-arm-far': -4, 'forearm-far': -66, 'hand-far': 'open', 'head': -2}}
    show = {'upper-arm-near': 4, 'forearm-near': 10, 'hand-near': -8, 'head': 3}
    return {
        'outside': {
            'replaces': 'bedroom/man-outside.svg', 'frame': [-209, -507, 197, 71.5], 'parts': bones + face + with_list + [bag] + fist + carrying,
            'poses': {'rest': {}, 'list': show, 'nod': {'head': 3, 'chest': .8}, 'lift': {'forearm-far': -5, 'bag': 5, 'head': -2}}, 'talk': ['rest', 'list', 'nod', 'lift'],
        },
        'inside': {
            'replaces': 'bedroom/man-inside.svg', 'frame': [-135, -441, 168, 23], 'parts': bones + face + with_list + free + loose,
            'poses': {'rest': {}, 'list': show, **talk, 'both': {**show, **talk['offer'], 'head': 0}}, 'talk': ['rest', 'offer', 'list', 'both'],
        },
        'reading': {
            'replaces': 'light-beam/man.svg', 'frame': FRAME_READING, 'parts': bones + near + far + scroll + face,
            'poses': {'rest': {}, 'up': {'head': -3}, 'nod': {'head': 3, 'chest': .8}}, 'talk': ['rest', 'up', 'nod'],
        },
    }


# The drawn man in `light-beam/man.svg` stands with his soles at 437 of 462 and is 400 tall, two pixels for each of the scene.
FRAME_READING = [-129, -459, 123, 26]


if __name__ == '__main__':
    body()
    head()
    shop.write(views(), name='Kleiner Mann')
