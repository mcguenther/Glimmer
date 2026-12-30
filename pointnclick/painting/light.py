"""Build the light of the opening from the finished pictures: python3 pointnclick/painting/light.py (after bedroom.py and rooftops.py)

Light that falls on something is that thing painted brighter inside a crisp shape. The beam itself is drawn: smooth, with clean edges.
"""
import random
from pathlib import Path

import numpy as np
from PIL import Image, ImageDraw, ImageFilter

kit = Path(__file__).resolve().parent.parent
BEDROOM, ROOFTOPS = kit / 'scenes/bedroom', kit / 'scenes/rooftops'
DENSITY = 2


def crop(folder, box, width, density=DENSITY):
    """A part of the scene's background; `width` is the scene's."""
    picture = Image.open(folder / 'background.webp').convert('RGB')
    k = picture.width / width
    size = round((box[2] - box[0]) * density), round((box[3] - box[1]) * density)
    return np.asarray(picture.resize(size, Image.LANCZOS, [v * k for v in box])).astype(float)


def mask(shapes, box, soft, density=DENSITY):
    """Polygons in pixels of the scene, as a picture of the box with slightly soft edges."""
    size = round((box[2] - box[0]) * density), round((box[3] - box[1]) * density)
    big = Image.new('L', (size[0] * 2, size[1] * 2))
    for shape in shapes:
        ImageDraw.Draw(big).polygon([((x - box[0]) * density * 2, (y - box[1]) * density * 2) for x, y in shape], fill=255)
    return np.asarray(big.resize(size, Image.LANCZOS).filter(ImageFilter.GaussianBlur(soft * density))).astype(float) / 255


def save(folder, name, rgb, alpha, box):
    picture = np.dstack([rgb, alpha * 255]).clip(0, 255).round().astype('uint8')
    Image.fromarray(picture).save(folder / f'{name}.webp', quality=88, method=6)
    print(name, list(box), (folder / f'{name}.webp').stat().st_size // 1024, 'kB')


def panes(left, right, near=.03):
    """The four panes of the bedroom's window, thrown on the floor. `left` and `right` are the edges of the light, from the wall towards us."""
    def at(u, v):
        a, b = (np.array(side[0]) + (np.array(side[1]) - side[0]) * v for side in (left, right))
        return tuple(a + (b - a) * u)

    top = lambda u: .74 + .23 * np.sqrt(max(0, 1 - (2 * u - 1) ** 2))  # the window is round at its top
    shapes = []
    for u0, u1 in ((.03, .465), (.535, .97)):
        shapes.append([at(u0, near), at(u1, near), at(u1, .57), at(u0, .57)])
        across = np.linspace(u0, u1, 24)
        shapes.append([at(u0, .64), at(u1, .64), *(at(u, max(.65, top(u))) for u in across[::-1])])
    return shapes


def bedroom():
    # On the boards: their own lines, in the colours of the light.
    box = 360, 512, 1010, 748
    floor = crop(BEDROOM, box, 1700)
    grain = floor @ (.3, .5, .2)
    calm = np.asarray(Image.fromarray(grain.clip(0, 255).astype('uint8')).filter(ImageFilter.GaussianBlur(26))).astype(float) + 4
    share = np.clip(.62 + 1.1 * (grain / calm - 1), 0, 1)[..., None]
    lit = np.array((176, 84, 34)) * (1 - share) + np.array((255, 196, 92)) * share
    ys = np.linspace(0, 1, lit.shape[0])[:, None]
    light = mask(panes(((628, 524), (392, 738)), ((968, 524), (826, 738))), box, 1.3)
    save(BEDROOM, 'patch', lit, light * (.92 - .2 * ys), box)

    # And on the bed, up to the pillow.
    bed = Image.open(BEDROOM / 'bed.webp').convert('RGBA')
    box = 10, 287, 466, 682
    a = np.asarray(bed.resize(((box[2] - box[0]) * DENSITY, (box[3] - box[1]) * DENSITY), Image.LANCZOS)).astype(float)
    lit = a[..., :3] * (1.75, 1.62, 1.22) + (26, 16, 0)
    light = mask([[(92, 380), (150, 372), (196, 470), (134, 486)], [(166, 372), (232, 384), (262, 446), (206, 466)],
                  [(150, 494), (214, 474), (268, 600), (196, 618)], [(228, 470), (296, 446), (344, 582), (284, 598)]], box, 1.5)
    save(BEDROOM, 'bed-light', lit, light * a[..., 3] / 255 * .9, box)

    # The lamp when it is switched on.
    box = 236, 124, 454, 262
    lamp = crop(BEDROOM, box, 1700)
    rows, columns = np.mgrid[0:lamp.shape[0], 0:lamp.shape[1]] / DENSITY
    x, y = columns + box[0], rows + box[1]
    shade = np.clip((lamp[..., 0] - 1.15 * np.maximum(lamp[..., 1], lamp[..., 2] * .8) - 14) / 34, 0, 1) * (y > 134) * (y < 226)
    shade = np.asarray(Image.fromarray((shade * 255).astype('uint8')).filter(ImageFilter.MaxFilter(5)).filter(ImageFilter.GaussianBlur(1.4))) / 255
    near = np.clip((y - 134) / 88, 0, 1)[..., None]
    lit = lamp * (1.35 + .35 * near) + near * (42, 40, 4)
    from_bulb = np.hypot(x - 346, y - 235)
    bulb = np.clip(19.5 - from_bulb, 0, 1)[..., None] * (y > 221)[..., None]
    lit = lit * (1 - bulb) + np.array((255, 236, 150)) * bulb
    save(BEDROOM, 'lamp-on', lit, np.maximum(shade, bulb[..., 0]), box)


FILTERS = ''.join(f'<filter id="s{n}" x="-20%" y="-20%" width="140%" height="140%"><feGaussianBlur stdDeviation="{d}"/></filter>' for n, d in ((1, 1), (2, 3), (3, 12)))


def svg(folder, name, box, defs, body):
    left, top, right, bottom = box
    (folder / f'{name}.svg').write_text(f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="{left} {top} {right - left} {bottom - top}" width="{right - left}" '
                                        f'height="{bottom - top}"><defs>{FILTERS}{defs}</defs>{body}</svg>\n')
    print(name, list(box))


def shade(name, start, end, stops):
    inner = ''.join(f'<stop offset="{at}" stop-color="{color}" stop-opacity="{opacity}"/>' for at, color, opacity in stops)
    return f'<linearGradient id="{name}" x1="{start[0]}" y1="{start[1]}" x2="{end[0]}" y2="{end[1]}" gradientUnits="userSpaceOnUse">{inner}</linearGradient>'


def between(a, b, share):
    return a[0] + (b[0] - a[0]) * share, a[1] + (b[1] - a[1]) * share


def shape(*points):
    return 'M' + 'L'.join(f'{x:.1f} {y:.1f}' for x, y in points) + 'Z'


def ribbon(left, right, defs_id):
    """A way of light between two edges: one smooth surface, with a few soft streaks along it."""
    strip = lambda u0, u1: shape(between(left[0], right[0], u0), between(left[0], right[0], u1), between(left[1], right[1], u1), between(left[1], right[1], u0))
    streaks = ''.join(f'<path d="{strip(u, u + wide)}" fill="url(#{defs_id}-streak)" opacity="{strong}"/>' for u, wide, strong in ((.1, .13, .8), (.34, .05, .6), (.52, .2, .9), (.82, .07, .7)))
    return f'<path d="{shape(left[0], right[0], right[1], left[1])}" fill="url(#{defs_id})"/><g filter="url(#s2)">{streaks}</g>'


def sparks(left, right, first, last, count, seed, size=(1, 2.6)):
    rng = random.Random(seed)
    dots = []
    for _ in range(count):
        share = first + (last - first) * rng.random() ** .6
        x, y = between(between(*left, share), between(*right, share), rng.uniform(.05, .95))
        dots.append(f'<circle cx="{x:.0f}" cy="{y:.0f}" r="{rng.uniform(*size) * (.4 + .6 * share):.1f}" opacity="{rng.uniform(.6, 1):.2f}"/>')
    return f'<g fill="#fffdf0">{"".join(dots)}</g>'


def outside():
    """From the horizon down to the sill. Without its dust the way ends before the window."""
    left, right = ((1006, 176), (674, 452)), ((1020, 176), (1046, 452))
    for name, fade in (('thin', 0), ('firm', 1)):
        stops = ((0, '#fffbe2', 1), (.3, '#ffe184', 1)) + (((.72, '#ffc34f', 1), (1, '#ffab3a', 1)) if fade else ((.5, '#ffc956', .95), (.72, '#ffb544', .3), (.9, '#ffb544', 0)))
        streak = ((0, '#ffffff', .2), (.4, '#fff6cc', .8), (1, '#fff0b4', .6)) if fade else ((0, '#ffffff', .2), (.35, '#fff6cc', .8), (.68, '#fff0b4', 0))
        rim = ((0, '#ffffff', 1), (1, '#fff3c4', 1)) if fade else ((0, '#ffffff', 1), (.5, '#fff3c4', 1), (.82, '#ffe7a4', 0))
        glow = ((0, '#ffab3f', .6), (1, '#ff9a2e', .5)) if fade else ((0, '#ffab3f', .6), (.75, '#ff9a2e', 0))
        line = lambda key, stops: shade(key, (1010, 176), (860, 452), stops)
        svg(BEDROOM, f'beam-far-{name}', (640, 150, 1064, 456), line('g', stops) + line('g-streak', streak) + line('r', rim) + line('h', glow),
            f'<path d="{shape(left[0], right[0], right[1], left[1])}" fill="url(#h)" filter="url(#s3)"/>' + ribbon(left, right, 'g')
            + '<path d="M1006 176L674 452M1020 176L1046 452" stroke="url(#r)" stroke-width="3.4" stroke-linecap="round" fill="none"/>' + sparks(left, right, 0, 1 if fade else .8, 60, 3))


def inside():
    """The last piece, once it holds: from the sill down to the boards."""
    left, right = ((676, 452), (572, 728)), ((1044, 452), (944, 728))
    line = lambda key, stops: shade(key, (860, 452), (760, 728), stops)
    defs = (line('g', ((0, '#ffc452', 1), (.55, '#ffb340', 1), (1, '#f6942c', 1))) + line('g-streak', ((0, '#fff3b8', .7), (1, '#ffe39a', .45)))
            + line('e', ((0, '#d9822f', 1), (1, '#93421f', 1))))
    body = (f'<path d="{shape((676, 470), (1044, 470), (960, 750), (556, 750))}" fill="#ff9d3a" opacity=".45" filter="url(#s3)"/>'
            f'<path d="{shape((1044, 452), (1052, 462), (954, 742), (572, 742), (572, 728), (944, 728))}" fill="url(#e)"/>' + ribbon(left, right, 'g')
            + '<path d="M676 452L572 728M1044 452L944 728" stroke="#fff6d2" stroke-width="4.5" stroke-linecap="round"/><path d="M572 728H944" stroke="#ffe3a0" stroke-width="3" stroke-linecap="round"/>'
            + sparks(left, right, 0, 1, 70, 5, (1.2, 3)))
    svg(BEDROOM, 'beam-firm', (520, 430, 1100, 768), defs, body)
    # Light in the air between the panes and the boards, hardly there.
    air = ''.join(f'<path d="{shape(*points)}" fill="url(#a)"/>' for points in (
        ((668, 462), (838, 462), (792, 528), (640, 528)), ((864, 462), (1034, 462), (958, 528), (812, 528))))
    svg(BEDROOM, 'shaft', (600, 450, 1050, 540), shade('a', (0, 462), (0, 528), ((0, '#ffa63c', .42), (1, '#ffa63c', .2))), air)


def roofs():
    """The beam over the town comes from the right, from far beyond the picture."""
    source = 1790, 330
    box = 0, 200, 1800, 1000

    def lit(name, edges, stops):
        """Light over a picture: one layer takes the blue of the night away, the other adds gold. The scene blends them."""
        body = f'<path d="{shape(source, *edges)}" fill="url(#b)" filter="url(#s1)"/>'
        svg(ROOFTOPS, f'{name}-tint', box, shade('b', source, (edges[0][0], 640), [(at, '#ffc93c', opacity) for at, opacity in stops]), body)
        svg(ROOFTOPS, f'{name}-gold', box, shade('b', source, (edges[0][0], 640), [(at, color, opacity) for (at, opacity), color in zip(stops, ('#ffe9a8', '#ffc862', '#d99534', '#b8741f', '#b8741f'))]), body)

    lit('beam-search', ((240, 548), (240, 800)), ((0, 1), (.3, .95), (.68, .85), (.86, .7), (1, 0)))
    # Found: it ends at the window, and its lower side is a way that carries.
    lit('beam-found', ((440, 500), (440, 716)), ((0, 1), (.4, .95), (.72, .88), (.84, .6), (.93, 0)))
    left, right = (source, (664, 664)), (source, (640, 714))
    svg(ROOFTOPS, 'beam-found', (600, 200, 1800, 760), shade('g', source, (650, 690), ((0, '#fffbe2', 1), (.45, '#ffe184', 1), (1, '#ffb544', 1))) + shade('g-streak', source, (650, 690), ((0, '#ffffff', .3), (1, '#fff3bc', .8))),
        f'<path d="{shape(source, left[1], right[1])}" fill="#ffab3f" opacity=".6" filter="url(#s2)"/>' + ribbon(left, right, 'g')
        + f'<path d="M{source[0]} {source[1]}L664 664L640 714L{source[0]} {source[1]}" stroke="#fffbe6" stroke-width="2" stroke-linejoin="round" fill="none"/>' + sparks(left, right, .4, 1, 50, 8, (.8, 1.8)))
    # Flecks of light from the hem of the lamp.
    rng = random.Random(4)
    dots = ''.join(f'<ellipse cx="{486 + 108 * (i + .5) / 9:.0f}" cy="{632 + rng.uniform(-12, 22):.0f}" rx="{rng.uniform(3, 5):.1f}" ry="{rng.uniform(2, 3.4):.1f}" transform="rotate({rng.uniform(-30, 30):.0f} 541 600)"/>' for i in range(9))
    svg(ROOFTOPS, 'flecks', (460, 590, 624, 690), '', f'<g fill="#fffbe0" opacity=".9" filter="url(#s1)">{dots}</g>')

    # The shop with its light out: the same panes, dark.
    at = lambda x, y: (x * 1150 / 941 - 124, y * 1150 / 941)
    box = 306, 836, 760, 1022
    night = crop(ROOFTOPS, box, 1700)
    glass = [[at(*p) for p in ((370, 697), (601, 697), (602, 825), (369, 825))], [at(*p) for p in ((658, 712), (682, 709), (706, 712), (706, 764), (658, 764))]]
    save(ROOFTOPS, 'shop-off', night * (.24, .24, .5) + (4, 4, 22), mask(glass, box, .6), box)

    # Mika's hand in the attic window, from the pieces of the figure.
    parts = kit / 'figures/mika/parts'
    arm, hand = (Image.open(parts / f'{name}.webp').convert('RGBA') for name in ('forearm-near', 'hand-open-near'))
    raised = Image.new('RGBA', (170, 280))
    raised.alpha_composite(hand, (36, 143))
    raised.alpha_composite(arm, (100 - 27, 30))
    raised = raised.rotate(172, Image.BICUBIC)
    raised = raised.crop(raised.getbbox())
    raised = raised.crop((0, 0, raised.width, raised.height - 26))  # the elbow stays below the sill
    raised = raised.resize((round(raised.width * .62), round(raised.height * .62)), Image.LANCZOS)
    width, height, left, bottom = raised.width / 3, raised.height / 3, 488, 702
    raised.save(ROOFTOPS / 'hand.webp', quality=90, method=6)
    print('hand', [left, round(bottom - height, 1), round(left + width, 1), bottom])


if __name__ == '__main__':
    bedroom()
    outside()
    inside()
    roofs()
