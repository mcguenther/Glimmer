"""Build the light beam's pictures: python3 pointnclick/painting/light_beam.py

The background comes from two painted sheets in `assets-src/pointnclick/raw/light-beam-clear/`. Each is as tall as the scene; `draft` is the right
part, `left` was painted on from it. The bridge, the rays and the far window are light, so they are drawn here. The bridge follows one
perspective, the scene's `depth`: width, railing and lamps shrink like the figure. Prints the walk area for `scene.json`.
"""
import random
from pathlib import Path

import numpy as np
from PIL import Image

kit = Path(__file__).resolve().parent.parent
RAW, OUT = kit.parent / 'assets-src/pointnclick/raw/light-beam-clear', kit / 'scenes/light-beam'
JOIN, UNIT = 1023, 768 / 941
FAR, NEAR = (538, .22), (680, .832)
# The middle of the bridge; it ends on the painted landing in front of the gate.
MIDDLE = [(-60, 652), (400, 645), (800, 630), (1200, 602), (1500, 570), (1700, 547), (1800, 540)]
END = 1735


def background():
    left, right = (np.asarray(Image.open(RAW / f'{n}.png').convert('RGB')).astype(float) for n in ('left', 'draft'))
    shared = left.shape[1] - JOIN
    ramp = np.clip((np.arange(shared) - 40) / (shared - 240), 0, 1)
    ramp = (ramp * ramp * (3 - 2 * ramp))[None, :, None]
    # The left sheet is a little bluer; its tone follows the right one.
    left = left - (left[:, JOIN:] - right[:, :shared]).mean((0, 1)) * .8
    whole = np.concatenate([left[:, :JOIN], left[:, JOIN:] * (1 - ramp) + right[:, :shared] * ramp, right[:, shared:]], axis=1)
    picture = Image.fromarray(np.clip(whole, 0, 255).astype('uint8'))
    picture.save(OUT / 'background.webp', quality=93, method=6)
    print('background', picture.size, (OUT / 'background.webp').stat().st_size // 1024, 'kB')


def scale(y):
    return FAR[1] + (NEAR[1] - FAR[1]) * (y - FAR[0]) / (NEAR[0] - FAR[0])


def middle(x):
    """A smooth curve through MIDDLE."""
    xs, ys = np.array(MIDDLE, float).T
    slopes = np.gradient(ys, xs)
    i = int(np.clip(np.searchsorted(xs, x) - 1, 0, len(xs) - 2))
    w = xs[i + 1] - xs[i]
    t = (x - xs[i]) / w
    return ((2 * t**3 - 3 * t**2 + 1) * ys[i] + (t**3 - 2 * t**2 + t) * w * slopes[i]
            + (3 * t**2 - 2 * t**3) * ys[i + 1] + (t**3 - t**2) * w * slopes[i + 1])


def beside(x, off):
    """A point beside the middle; `off` in the figure's own size, positive towards the viewer."""
    y = middle(x)
    return x, y + off * scale(y)


def line(off, start=-40, stop=END, step=30):
    points = [beside(x, off(x) if callable(off) else off) for x in [*np.arange(start, stop, step), stop]]
    return 'M' + 'L'.join(f'{x:.0f} {y:.1f}' for x, y in points)


def spaced(start, stop, gap):
    x = start
    while x < stop:
        yield x
        x += gap * scale(middle(x))


FILTERS = ''.join(f'<filter id="s{n}" x="-10%" y="-40%" width="120%" height="180%"><feGaussianBlur stdDeviation="{d}"/></filter>'
                  for n, d in ((1, .45), (2, 3), (3, 10)))


def svg(name, box, defs, body):
    left, top, right, bottom = box
    (OUT / f'{name}.svg').write_text(f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="{left} {top} {right - left} {bottom - top}" '
                                     f'width="{right - left}" height="{bottom - top}"><defs>{FILTERS}{defs}</defs>{body}</svg>\n')


def stroke(d, color, width, opacity=1, soft=None, more=''):
    return (f'<path d="{d}" fill="none" stroke="{color}" stroke-width="{width}" stroke-linecap="round" stroke-linejoin="round" '
            f'opacity="{opacity}"{f" filter=\"url(#s{soft})\"" if soft else ""}{more}/>')


def bridge():
    half, rail = 68, 118
    band = line(-half) + 'L' + 'L'.join(line(half)[1:].split('L')[::-1]) + 'Z'
    side = line(half - 2) + 'L' + 'L'.join(line(half + 26)[1:].split('L')[::-1]) + 'Z'
    defs = '''<linearGradient id="way" x1="0" y1="560" x2="0" y2="700" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="#ffe794"/><stop offset="0.5" stop-color="#ffc857"/><stop offset="1" stop-color="#f9a136"/></linearGradient>
<linearGradient id="fade" x1="1610" y1="0" x2="1735" y2="0" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="#fff"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></linearGradient>
<mask id="arrive" maskUnits="userSpaceOnUse" x="-40" y="380" width="1900" height="400"><rect x="-40" y="380" width="1900" height="400" fill="url(#fade)"/></mask>
<radialGradient id="glow"><stop offset="0" stop-color="#ffd27a" stop-opacity="0.5"/><stop offset="1" stop-color="#ffd27a" stop-opacity="0"/></radialGradient>'''
    body = ['<ellipse cx="380" cy="655" rx="640" ry="110" fill="url(#glow)"/><ellipse cx="1250" cy="600" rx="520" ry="80" fill="url(#glow)" opacity="0.8"/>',
            '<ellipse cx="1740" cy="543" rx="120" ry="18" fill="url(#glow)"/>', '<g mask="url(#arrive)">',
            f'<path d="{band}" fill="#ffcf72" opacity="0.6" filter="url(#s3)"/>',
            f'<path d="{side}" fill="#c0672f" opacity="0.8" filter="url(#s1)"/>',
            f'<path d="{band}" fill="url(#way)" filter="url(#s1)"/>']
    # Soft streaks along the way, like light that has come from afar.
    for off, wide, opacity in ((-44, 9, .75), (-26, 4, .55), (-4, 15, .8), (22, 5, .5), (44, 8, .6)):
        streak = line(off - wide) + 'L' + 'L'.join(line(off + wide)[1:].split('L')[::-1]) + 'Z'
        body.append(f'<path d="{streak}" fill="#fff3bc" opacity="{opacity}" filter="url(#s2)"/>')
    for off, width in ((-half, 4), (half, 4)):
        body += [stroke(line(off), '#fff3c4', width * 3, .6, 2), stroke(line(off), '#fffdf0', width, 1, 1)]
    body.append('</g>')
    # The railing of light.
    posts = ''.join('M{:.0f} {:.1f}L{:.0f} {:.1f}'.format(*beside(x, -half), *beside(x, -half - rail)) for x in spaced(14, 1640, 118))
    top = line(-half - rail, stop=1640)
    body += [stroke(top, '#ffd27a', 11, .35, 2), stroke(posts, '#ffd27a', 8, .25, 2), stroke(posts, '#ffeeb4', 2.2, .85, 1), stroke(top, '#fff8da', 3.2, 1, 1)]
    rng = random.Random(7)
    for _ in range(90):
        x = rng.uniform(0, 1620)
        px, py = beside(x, rng.uniform(-half + 8, half - 8))
        body.append(f'<circle cx="{px:.0f}" cy="{py:.0f}" r="{rng.uniform(.9, 2.4):.1f}" fill="#fffef4" opacity="0.85"/>')
    # The little lights the man counts; the last one is new.
    lamps = []
    for n, (x, color, light) in enumerate(((890, '#ff5f93', '#ffc2d6'), (962, '#3fd8e8', '#cdf8ff'), (1032, '#b98cff', '#e6d6ff'), (1100, '#72e862', '#dcffd2'))):
        hx, hy = beside(x, -half - rail)
        s = scale(middle(x)) * 1.9
        defs += f'<radialGradient id="l{n}"><stop offset="0" stop-color="{"#ffd23f" if n == 3 else color}" stop-opacity="0.85"/><stop offset="1" stop-color="{color}" stop-opacity="0"/></radialGradient>'
        defs += f'<radialGradient id="g{n}" cy="0.62"><stop offset="0" stop-color="#ffffff"/><stop offset="0.35" stop-color="{light}"/><stop offset="1" stop-color="{color}"/></radialGradient>'
        body.append(f'<g transform="translate({hx:.0f} {hy:.0f}) scale({s:.2f})"><circle cy="22" r="{34 if n == 3 else 26}" fill="url(#l{n})"/>'
                    f'<path d="M0 0v9" stroke="#8a5a34" stroke-width="2.4" stroke-linecap="round"/>'
                    f'<path d="M-9 12Q0 5 9 12Q13 24 7 33H-7Q-13 24 -9 12Z" fill="url(#g{n})"/><path d="M-6 11Q0 6 6 11M-5 33H5" fill="none" stroke="#8a5a34" stroke-width="3" stroke-linecap="round"/></g>')
        lamps.append((round(hx), round(hy + 22 * s)))
    svg('path', (0, 440, 1860, 768), defs, ''.join(body))
    print('lamps', lamps)
    walk = 46
    upper = [beside(x, -walk) for x in (40, 400, 800, 1200, 1500, 1640)]
    lower = [beside(x, walk) for x in (1640, 1500, 1200, 800, 400, 40)]
    print('floor', [[round(x), round(y)] for x, y in [*upper, (1800, 537), (1806, 543), (1720, 551), *lower]])


def rays():
    lantern = (2013, 147)
    defs = '''<radialGradient id="r" cx="2013" cy="147" r="1080" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="#fff6d0" stop-opacity="0.62"/><stop offset="0.3" stop-color="#ffeaa8" stop-opacity="0.26"/><stop offset="1" stop-color="#ffe9a8" stop-opacity="0"/></radialGradient>
<radialGradient id="p"><stop offset="0" stop-color="#ffd27a" stop-opacity="0.6"/><stop offset="1" stop-color="#ffb45c" stop-opacity="0"/></radialGradient>
<radialGradient id="q" cy="0.65"><stop offset="0" stop-color="#fffbe0"/><stop offset="1" stop-color="#ffc766"/></radialGradient>'''
    x, y = lantern
    body = [f'<path d="M{x - 30} {y - 14}L900 -40L820 130L{x - 30} {y + 12}Z" fill="url(#r)" opacity="0.75" filter="url(#s3)"/>',
            f'<path d="M{x + 30} {y - 12}L2260 60L2260 210L{x + 30} {y + 12}Z" fill="url(#r)" filter="url(#s3)"/>',
            f'<path d="M{x - 26} {y + 4}L1610 520L1700 552L{x - 18} {y + 18}Z" fill="url(#r)" opacity="0.5" filter="url(#s2)"/>']
    for lx, ly, s in ((1470, 250, .8), (1585, 330, .6), (1560, 175, .7), (1700, 262, 1), (1790, 150, .9), (1668, 118, .5), (1880, 262, .7), (2125, 235, .8), (1395, 380, .5), (2150, 60, .6)):
        body.append(f'<g transform="translate({lx} {ly}) scale({s}) rotate({(lx * 7) % 13 - 6})"><circle r="38" fill="url(#p)"/>'
                    '<path d="M-10 -13Q0 -18 10 -13Q14 2 8 14H-8Q-14 2 -10 -13Z" fill="url(#q)" filter="url(#s1)"/><path d="M-7 14H7" stroke="#b86a3e" stroke-width="3" stroke-linecap="round"/></g>')
    svg('rays', (820, 0, 2200, 768), defs, ''.join(body))


def home():
    """The attic window far behind, with somebody waving a yellow parasol in the second state."""
    defs = '''<radialGradient id="hh"><stop offset="0" stop-color="#ffd27a" stop-opacity="0.75"/><stop offset="0.5" stop-color="#ffb45c" stop-opacity="0.25"/><stop offset="1" stop-color="#ffb45c" stop-opacity="0"/></radialGradient>
<radialGradient id="hw" cy="0.75"><stop offset="0" stop-color="#ffe08a"/><stop offset="1" stop-color="#ee8d3c"/></radialGradient>'''
    fir = lambda x, y, k: f'M{x} {y}l{5 * k} {9 * k}h{-2 * k}l{5 * k} {8 * k}h{-2.4 * k}l{5 * k} {10 * k}h{-21.2 * k}l{5 * k} {-10 * k}h{-2.4 * k}l{5 * k} {-8 * k}h{-2 * k}Z'
    house = ('<circle cx="400" cy="478" r="43" fill="url(#hh)"/><path d="M371 470H429L432 514H368Z" fill="#5d2f7c"/><path d="M400 470H429L432 514H400Z" fill="#40205f" opacity=".6"/>'
             '<path d="M359 474Q382 455 400 432Q418 455 441 474Q420 470 400 471Q380 470 359 474Z" fill="#b3214f"/><path d="M359 474Q382 455 400 432" fill="none" stroke="#7f8dff" stroke-width="2" stroke-linecap="round"/>'
             '<path d="M383 502V481Q400 464 418 481V502Z" fill="url(#hw)"/>')
    trees = f'<path d="{fir(368, 492, .95)}{fir(385, 501, .6)}{fir(414, 500, .62)}{fir(433, 490, 1)}M356 510H444V518H356Z" fill="#071a63"/>'
    curtains = '<path d="M383 502V481Q387 476 392 473Q392 488 387 502ZM418 502V481Q413 476 409 473Q409 488 414 502Z" fill="#a93565"/><path d="M380 503H421" stroke="#a8663f" stroke-width="4" stroke-linecap="round"/>'
    shut, wide = 'M397 487C397 476 399 471 400 470C401 471 403 476 403 487Q401 485 400 488Q399 485 397 487Z', 'M387 483C387 467 413 467 413 483Q406 479 400 484Q394 479 387 483Z'
    waving = (f'<path d="M400 476V499" stroke="#7a3f22" stroke-width="1.8" stroke-linecap="round"/><path d="M396 502Q396 494 401 494Q406 494 406 502Z" fill="#5b2a3c"/><circle cx="401" cy="491" r="3.4" fill="#5b2a3c"/>'
              f'<path d="{wide}" fill="#ffe032" stroke="#c98a12" stroke-width="0.8"><animate attributeName="d" values="{";".join([shut, wide] * 4)}" dur="6s" begin="0s" fill="freeze"/></path>')
    svg('home-still', (356, 430, 444, 518), defs, house + curtains + trees)
    svg('home', (356, 430, 444, 518), defs, house + waving + curtains + trees)


if __name__ == '__main__':
    background()
    bridge()
    rays()
    home()
