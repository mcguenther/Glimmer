"""Cut the painted shutters of the Observation Deck out of the two Codex edits. Makes no Codex call.

Usage: python assets-src/stillgrund/observation-deck/shutters.py [<work-folder>]

Reads shutters-closed.png and shutters-closed-lit.png beside this script, the shipped scene, lit.png and the lamp-off
layer. Writes into tools/playtest-p1/deck/
  shutters.webp      closed shutters in the light of the original, for the dark deck (lies under the darkness)
  shutters-lit.webp  closed shutters in the light of the lantern bloom, with the soft left edge of the `lit` layer
  shutters-mask.webp where the shutters may be seen: the window openings without the telescopes and the globe in front
and prints the seam differences and the boxes for `items` of the `dark` layer in layers.json. With a work folder it
also writes the crops given to Codex and pictures to look at. Needs Pillow and numpy. See ../observation-deck.md.
"""
import os
import sys

import numpy as np
from PIL import Image, ImageDraw, ImageFilter

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.abspath(os.path.join(HERE, '..', '..', '..'))
SCENE = os.path.join(ROOT, 'public', 'missions', 'small-misunderstanding', 'rooms', 'observation-deck', 'scene.webp')
OUT = os.path.join(ROOT, 'tools', 'playtest-p1', 'deck')

# The crop given to Codex, in pixels of the 2752 x 1536 scene, enlarged to SIZE. Outlines below are pixels of the crop.
BOX = (1720, 214, 2752, 794)
SIZE = (1680, 944)
# The `lit` layer: its left edge in the scene and the width of its soft edge (layers.json).
LIT_LEFT, LIT_FADE = 1770, 260

# Inner edge of each window frame as Codex painted the shutters, and how far to grow it (px of the crop) so that
# no star of the original glass shows beside it.
WINDOWS = [
    ('arch', 3, '164,649 165,586 167,547 172,513 177,485 180,471 191,438 202,414 214,395 216,392 248,369 257,365 '
                '271,362 297,362 317,366 338,376 368,400 413,461 421,484 427,510 430,529 432,555 432,619 430,681 '
                '427,684 369,709 321,720 226,738 213,739 164,672'),
    ('narrow', 5, '1150,669 1153,506 1156,436 1176,414 1187,408 1193,408 1194,589 1193,645 1191,678 1178,686 '
                  '1165,692 1154,693 1150,686'),
    ('middle', 5, '1256,615 1258,514 1261,432 1264,388 1275,334 1315,303 1368,263 1375,258 1382,258 1383,278 '
                  '1378,719 1377,774 1365,778 1302,754 1273,742 1264,737 1256,621'),
    ('right', 6, '1507,738 1512,525 1519,335 1521,304 1540,150 1544,144 1565,127 1625,81 1675,44 1680,44 '
                 '1680,944 1553,883 1515,843 1507,773'),
]
# Rough outlines of what stands in front of the windows. It stays in the scene, and the shutters are filled in behind
# it so that nothing of it rises with them.
FRONT = [
    ('telescope at the arch', '318,621 335,596 405,633 452,631 452,681 410,670 408,690 407,722 380,722 382,684 '
                              '384,663 342,646 320,627'),
    ('globe', None),
    ('shelf', '150,522 181,522 181,537 150,537'),
    ('shelf', '150,633 180,633 180,648 150,648'),
    ('telescope at the middle window', '1140,704 1190,684 1212,674 1240,668 1262,651 1290,636 1328,619 1334,619 '
                                       '1353,660 1350,669 1332,675 1276,697 1238,708 1140,740'),
]
GLOBE = (193.3, 698.5, 29, 31)  # centre and radii, plus its stand below
GLOBE_STAND = '168,726 206,726 206,746 168,746'


# How far beyond an object in front the shutters are filled in, so that nothing of Codex's copy of it rises with them.
FILL = 2


def points(outline):
    return [tuple(float(v) for v in p.split(',')) for p in outline.split()]


def draw(outline):
    mask = Image.new('L', SIZE, 0)
    ImageDraw.Draw(mask).polygon(points(outline), fill=255)
    return mask


def grow(mask, px):
    return mask.filter(ImageFilter.MaxFilter(2 * px + 1)) if px else mask


def on(mask):
    return np.asarray(mask) > 127


def fill_rows(picture, hole, inside):
    """Paint over the hole row by row, between the shutter pixels left and right of it: the slats run across."""
    data = np.asarray(picture, float).copy()
    for y in np.nonzero(hole.any(1))[0]:
        row_hole, row_in = hole[y], inside[y] & ~hole[y]
        known = np.nonzero(row_in)[0]
        if not len(known):
            continue
        for x in np.nonzero(row_hole)[0]:
            left, right = known[known < x], known[known > x]
            if len(left) and len(right):
                a, b = left[-1], right[0]
                t = (x - a) / (b - a)
                data[y, x] = data[y, a] * (1 - t) + data[y, b] * t
            else:
                data[y, x] = data[y, (left[-1] if len(left) else right[0])]
    return Image.fromarray(np.clip(data, 0, 255).astype(np.uint8))


def blur(values, sigma):
    """Gaussian blur of a float array, channel by channel, through 8-bit-free box passes."""
    r = max(1, int(round(sigma)))
    out = values.astype(float)
    for axis in (0, 1):
        for _ in range(3):
            pad = [(0, 0)] * out.ndim
            pad[axis] = (r + 1, r)
            c = np.cumsum(np.pad(out, pad, mode='edge'), axis=axis)
            n = out.shape[axis]
            out = (np.take(c, range(2 * r + 1, 2 * r + 1 + n), axis=axis) - np.take(c, range(0, n), axis=axis)) / (2 * r + 1)
    return out


def main():
    work = sys.argv[1] if len(sys.argv) > 1 else None
    scene = Image.open(SCENE).convert('RGB')
    original = scene.crop(BOX).resize(SIZE, Image.LANCZOS)
    lit_full = Image.open(os.path.join(HERE, 'lit.png')).convert('RGB')
    sx, sy = lit_full.width / scene.width, lit_full.height / scene.height
    lit = lit_full.transform(SIZE, Image.EXTENT, (BOX[0] * sx, BOX[1] * sy, BOX[2] * sx, BOX[3] * sy), Image.BICUBIC)
    closed = Image.open(os.path.join(HERE, 'shutters-closed.png')).convert('RGB').resize(SIZE, Image.LANCZOS)
    closed_lit = Image.open(os.path.join(HERE, 'shutters-closed-lit.png')).convert('RGB').resize(SIZE, Image.LANCZOS)

    shape = Image.new('L', SIZE, 0)
    for _, px, outline in WINDOWS:
        shape = Image.fromarray(np.maximum(np.asarray(shape), np.asarray(grow(draw(outline), px))))
    front = Image.new('L', SIZE, 0)
    paint = ImageDraw.Draw(front)
    for name, outline in FRONT:
        if outline:
            paint.polygon(points(outline), fill=255)
    x, y, rx, ry = GLOBE
    paint.ellipse((x - rx, y - ry, x + rx, y + ry), fill=255)
    paint.polygon(points(GLOBE_STAND), fill=255)

    # Inside the rough outlines, whatever is night sky neither in the original nor in lit.png is the object itself.
    # lit.png has slipped by up to 2 px, so the object is cut where both pictures show it.
    inside = on(grow(shape, 2))
    sky = np.zeros(inside.shape, bool)
    for picture in (original, lit):
        rgb = np.asarray(picture, float)
        r, g, b = rgb[..., 0], rgb[..., 1], rgb[..., 2]
        sky |= (b - g > 24) | (b - r > 32)
    kept = Image.fromarray((on(grow(front, 4)) & ~sky).astype(np.uint8) * 255)
    kept = on(kept.filter(ImageFilter.MinFilter(3)).filter(ImageFilter.MaxFilter(3))
              .filter(ImageFilter.MaxFilter(5)).filter(ImageFilter.MinFilter(5)))
    hole = on(grow(Image.fromarray(kept.astype(np.uint8) * 255), FILL)) & inside
    closed, closed_lit = fill_rows(closed, hole, inside), fill_rows(closed_lit, hole, inside)

    # The dim shutters lie above the lamp-off layer, so they get its shade here: taken from the walls around the
    # windows, because over the glass it holds the stars of the original.
    shade = Image.open(os.path.join(OUT, 'lamp-off.webp')).convert('RGB')
    k = shade.width / scene.width
    shade = np.asarray(shade.transform(SIZE, Image.EXTENT, tuple(v * k for v in BOX), Image.BILINEAR), float) / 255
    away = 1 - on(grow(shape, 10)).astype(float)
    spread = blur(shade * away[..., None], 90) / np.maximum(blur(away, 90), 1e-6)[..., None]
    shade = np.where(away[..., None] > 0, shade, spread)
    dim = Image.fromarray(np.clip(np.asarray(closed, float) * shade, 0, 255).astype(np.uint8))

    # Where the `lit` layer fades in at its left edge, the lit shutters fade in the same way over the dim ones.
    xs = BOX[0] + (np.arange(SIZE[0]) + 0.5) * (BOX[2] - BOX[0]) / SIZE[0]
    t = np.clip((xs - LIT_LEFT) / LIT_FADE, 0, 1)
    fade = t * t * (3 - 2 * t)

    alpha = inside.astype(np.uint8) * 255
    dim_out = dim.convert('RGBA')
    dim_out.putalpha(Image.fromarray(alpha))
    lit_out = closed_lit.convert('RGBA')
    lit_out.putalpha(Image.fromarray((alpha * fade[None, :]).astype(np.uint8)))
    kept = Image.fromarray(kept.astype(np.uint8) * 255).filter(ImageFilter.GaussianBlur(0.7))
    seen = np.asarray(shape.filter(ImageFilter.GaussianBlur(1)), float) * (1 - np.asarray(kept, float) / 255)
    mask = Image.new('RGBA', SIZE, (255, 255, 255, 0))
    mask.putalpha(Image.fromarray(seen.astype(np.uint8)))
    dim_out.save(os.path.join(OUT, 'shutters.webp'), quality=88, method=6)
    lit_out.save(os.path.join(OUT, 'shutters-lit.webp'), quality=88, method=6)
    mask.save(os.path.join(OUT, 'shutters-mask.webp'), lossless=True, method=6)
    for name in ('shutters.webp', 'shutters-lit.webp', 'shutters-mask.webp'):
        print(name, f'{os.path.getsize(os.path.join(OUT, name)) // 1024} KB')

    # Seam: how much the edit differs from its base along the edge where the shutters meet the scene.
    soft = np.asarray(Image.fromarray(seen.astype(np.uint8)), float)
    seam = (soft > 10) & (soft < 245)
    for name, edit, base in (('dim', closed, original), ('lit', closed_lit, lit)):
        raw = np.abs(np.asarray(edit, float) - np.asarray(base, float)).max(2)
        print(f'seam {name}: mean {raw[seam].mean():.1f}, 95th percentile {np.percentile(raw[seam], 95):.0f}')

    # Boxes of the windows in the scene, for the `items` of the dark layer: there its shade continues from the walls.
    scale = ((BOX[2] - BOX[0]) / SIZE[0], (BOX[3] - BOX[1]) / SIZE[1])
    boxes = []
    for _, px, outline in WINDOWS:
        x0, y0, x1, y1 = grow(draw(outline), px + 2).getbbox()
        boxes.append([round(BOX[0] + x0 * scale[0]), round(BOX[1] + y0 * scale[1]),
                      round(BOX[0] + x1 * scale[0]), round(BOX[1] + y1 * scale[1])])
    print('dark items', boxes)

    if work:
        os.makedirs(work, exist_ok=True)
        original.save(os.path.join(work, 'crop-original.png'))
        lit.save(os.path.join(work, 'crop-lit.png'))
        # Without the darkness layer, which only the browser adds. Lit: the scene as under the soft edge of `lit`.
        under = np.asarray(original, float) * np.asarray(Image.open(os.path.join(OUT, 'lamp-off.webp')).convert('RGB')
                                                         .transform(SIZE, Image.EXTENT, tuple(v * k for v in BOX), Image.BILINEAR), float) / 255
        lit_scene = under * (1 - fade[None, :, None]) + np.asarray(lit, float) * fade[None, :, None]
        for name, layers, base in (('dim', [dim_out], under), ('lit', [dim_out, lit_out], lit_scene)):
            shown = Image.fromarray(np.clip(base, 0, 255).astype(np.uint8)).convert('RGBA')
            for picture in layers:
                moved = picture.copy()
                moved.putalpha(Image.fromarray((np.asarray(picture.getchannel('A'), float) * seen / 255).astype(np.uint8)))
                shown.alpha_composite(moved)
            shown.convert('RGB').save(os.path.join(work, f'closed-{name}.png'))
            Image.fromarray(np.clip(base, 0, 255).astype(np.uint8)).save(os.path.join(work, f'open-{name}.png'))
        Image.fromarray(hole.astype(np.uint8) * 255).save(os.path.join(work, 'filled.png'))


if __name__ == '__main__':
    main()
