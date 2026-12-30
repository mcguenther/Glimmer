"""Build the bedroom's pictures from the painted sheets in `assets-src/pointnclick/raw/bedroom/`: python3 pointnclick/painting/bedroom.py

Prints the boxes for `scene.json`. The sheets are 1672 wide for 1700 scene pixels; the scene begins 189 scene pixels below their top.
"""
import sys
from pathlib import Path

import numpy as np
from PIL import Image, ImageDraw, ImageFilter
from scipy import ndimage

kit = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(kit / 'lab/tools'))
from cutting import box_of, cut, resized  # noqa: E402

RAW, OUT = kit.parent / 'assets-src/pointnclick/raw/bedroom', kit / 'scenes/bedroom'
PAPER, TOP, DENSITY = 1672 / 1700, 189, 2


def sheet(name, box):
    rgba = cut(Image.open(RAW / f'{name}.png').crop(box), every_shape=True)
    left, top, right, bottom = box_of(rgba)
    return rgba[top:bottom, left:right]


def warp(rgba, corners, size):
    """Pull a picture into a quadrangle (left top, right top, right bottom, left bottom) of a new picture."""
    h, w = rgba.shape[:2]
    rows = []
    for (x, y), (u, v) in zip(corners, ((0, 0), (w, 0), (w, h), (0, h))):
        rows += [[x, y, 1, 0, 0, 0, -u * x, -u * y, u], [0, 0, 0, x, y, 1, -v * x, -v * y, v]]
    rows = np.array(rows, float)
    data = np.linalg.solve(rows[:, :8], rows[:, 8])
    f = rgba.astype(float)
    f[..., :3] *= f[..., 3:] / 255
    big = Image.fromarray(np.clip(f, 0, 255).astype('uint8'), 'RGBa')
    return np.asarray(big.convert('RGBA').convert('RGBa').transform(size, Image.PERSPECTIVE, tuple(data), Image.BICUBIC).convert('RGBA'))


def toned(rgba, light, tint=(1, 1, 1)):
    """Into the room's night: darker, and a little of its colour."""
    f = rgba.astype(float)
    f[..., :3] *= np.array(tint) * light
    return np.clip(f, 0, 255).astype('uint8')


def under(rgba, back):
    """Lay RGBA `back` (floats) behind a picture."""
    f, b = rgba.astype(float), back
    a, c = f[..., 3:] / 255, b[..., 3:] / 255
    alpha = a + c * (1 - a)
    rgb = (f[..., :3] * a + b[..., :3] * c * (1 - a)) / np.maximum(alpha, 1e-4)
    return np.clip(np.dstack([rgb, alpha * 255]), 0, 255).astype('uint8')


def on_floor(rgba, spots, room):
    """Soft shadows on the floor, `spots` as x, y, half width, half height, strength; `room` is added left, top, right, bottom."""
    left, top, right, bottom = room
    f = np.pad(rgba, ((top, bottom), (left, right), (0, 0)))
    ys, xs = np.mgrid[0:f.shape[0], 0:f.shape[1]]
    dark = np.zeros(f.shape[:2])
    for x, y, rx, ry, strength in spots:
        d = np.hypot((xs - x - left) / rx, (ys - y - top) / ry)
        dark = np.maximum(dark, strength * np.clip(1 - d, 0, 1) ** .8)
    return under(f, np.dstack([np.full(f.shape[:2], c) for c in (18, 8, 38)] + [dark * 255]).astype(float))


def glazed(rgba, strength=30):
    """Panes in the holes: a breath of blue and a few slanting reflections."""
    solid = rgba[..., 3] > 128
    holes = ndimage.binary_fill_holes(solid) & ~solid
    parts, number = ndimage.label(holes)
    sizes = ndimage.sum(holes, parts, range(1, number + 1))
    panes = np.isin(parts, 1 + np.flatnonzero(sizes > holes.size * .02))
    panes = ndimage.gaussian_filter(ndimage.binary_dilation(panes, iterations=2).astype(float), .8)
    ys, xs = np.mgrid[0:rgba.shape[0], 0:rgba.shape[1]]
    along = (xs + ys * .62) / rgba.shape[1]
    shine = sum(np.exp(-((along - at) / width) ** 2) for at, width in ((.34, .025), (.40, .009), (1.02, .03), (1.09, .01)))
    return under(rgba, np.dstack([np.full(panes.shape, c) for c in (198, 214, 255)] + [panes * (strength + 46 * shine)]))


def save(name, rgba, box=None, quality=86):
    Image.fromarray(rgba).save(OUT / f'{name}.webp', quality=quality, method=6)
    print(name, [round(n) for n in box] if box else '', (OUT / f'{name}.webp').stat().st_size // 1024, 'kB')


def standing(name, rgba, left, bottom, width, spots=(), room=(0, 0, 0, 0), quality=86):
    """A piece `width` wide whose painted lowest point stands at `bottom`; sheets are never enlarged."""
    factor = min(1, width * DENSITY / rgba.shape[1])
    picture = resized(rgba, factor)
    density = picture.shape[1] / width
    height = picture.shape[0] / density
    pixels = [round(n * density) for n in room]
    if spots:
        picture = on_floor(picture, [[n * density for n in spot[:4]] + [spot[4]] for spot in spots], pixels)
    box = left - pixels[0] / density, bottom - height - pixels[1] / density, left + width + pixels[2] / density, bottom + pixels[3] / density
    save(name, picture, box, quality)


def background():
    picture = Image.open(RAW / 'background-1.png').convert('RGB')
    # The doorway was painted again, larger: its stairs lead down. The seam runs through the wooden frame.
    left, top, right, bottom = 1382, 300, 1672, 735
    door = Image.open(RAW / 'doorway-1.png').convert('RGB').resize((right - left, bottom - top), Image.LANCZOS)
    mask = Image.new('L', (picture.width * 2, picture.height * 2))
    outline = [(1444, 684), (1428, 560), (1426, 480), (1434, 430), (1454, 390), (1486, 362), (1530, 349), (1576, 356), (1612, 384),
               (1634, 424), (1641, 470), (1638, 540), (1626, 610), (1624, 684)]
    ImageDraw.Draw(mask).polygon([(x * 2, y * 2) for x, y in outline], fill=255)
    mask = mask.resize(picture.size, Image.LANCZOS).filter(ImageFilter.GaussianBlur(3)).crop((left, top, right, bottom))
    picture.paste(door, (left, top), mask)
    picture = picture.crop((0, round(TOP * PAPER), 1672, 941))
    picture.save(OUT / 'background.webp', quality=88, method=6)
    print('background', picture.size, (OUT / 'background.webp').stat().st_size // 1024, 'kB')


def window():
    shut = sheet('window', (0, 100, 815, 840))
    # The painted opening leans: left top, right top, right bottom, left bottom in scene pixels.
    left, top, right, bottom = 628, 44, 1076, 462
    corners = [((x - left) * DENSITY, (y - top) * DENSITY) for x, y in ((636, 48), (1062, 52), (1069, 455), (634, 455))]
    size = (right - left) * DENSITY, (bottom - top) * DENSITY
    save('window-shut', glazed(toned(warp(shut, corners, size), .8, (.96, .9, 1))), (left, top, right, bottom))

    left, top, right, bottom = 520, 40, 1186, 500
    canvas = np.zeros(((bottom - top) * DENSITY, (right - left) * DENSITY, 4), 'uint8')
    for box, corners in (((815, 200, 1030, 800), ((538, 62), (652, 62), (652, 488), (538, 488))),
                         ((1450, 200, 1672, 800), ((1052, 60), (1166, 60), (1166, 486), (1052, 486)))):
        leaf = warp(sheet('window', box), [((x - left) * DENSITY, (y - top) * DENSITY) for x, y in corners], (canvas.shape[1], canvas.shape[0]))
        canvas = np.maximum(canvas, glazed(toned(leaf, .84, (.98, .92, 1)), 22))
    save('window-open', canvas, (left, top, right, bottom))


def things():
    bed = toned(sheet('things', (20, 130, 900, 800)), .8, (.93, .9, 1.04))
    standing('bed', bed, 24, 668, 428, [(214, 288, 232, 34, .8), (30, 284, 34, 11, .85), (394, 284, 34, 11, .85), (310, 306, 62, 14, .7), (360, 317, 62, 13, .7)], (14, 0, 14, 14))
    standing('bag', toned(sheet('things', (940, 90, 1270, 400)), .9), 622, 462, 84, [(42, 79, 46, 8, .55)], (5, 0, 5, 5))
    standing('cord', toned(sheet('things', (970, 580, 1490, 740)), .95), 912, 467, 114)
    standing('moth', sheet('things', (1290, 100, 1640, 390)), 922, 196, 114)


if __name__ == '__main__':
    background()
    window()
    things()
