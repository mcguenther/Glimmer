"""Shared by the scripts that build a scene from painted sheets: cut, bend, darken and glaze pieces and paint their shadows."""
import sys
from pathlib import Path

import numpy as np
from PIL import Image, ImageDraw
from scipy import ndimage

kit = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(kit / 'lab/tools'))
from cutting import box_of, cut, resized  # noqa: E402

DENSITY = 2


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


def cut_violet(picture):
    """For violet and pink things, which `cut` would take for ground: by the distance from the ground's own colour."""
    a = np.asarray(picture.convert('RGB')).astype(float)
    ground = np.median(np.concatenate([a[0], a[-1], a[:, 0], a[:, -1]]), axis=0)
    alpha = np.clip((np.linalg.norm(a - ground, axis=2) - 30) / 110, 0, 1)
    solid = ndimage.binary_erosion(alpha > .97, iterations=2)
    # The rim takes its colour from the paint next to it.
    nearest = ndimage.distance_transform_edt(~solid, return_distances=False, return_indices=True)
    rgb = np.where(solid[..., None], a, a[nearest[0], nearest[1]])
    alpha = np.minimum(alpha, ndimage.gaussian_filter(ndimage.minimum_filter(alpha, 3), .7))
    return np.dstack([rgb, np.where(solid, 1, alpha) * 255]).astype('uint8')


def without(picture, outlines):
    """Take painted things off a plain wall: inside each outline the colours of its edge flow together."""
    a = np.asarray(picture.convert('RGB')).astype(float)
    for outline in outlines:
        mask = Image.new('L', picture.size)
        ImageDraw.Draw(mask).polygon(outline, fill=255)
        hole = np.asarray(mask) > 0
        r, c = np.where(hole)
        part = slice(r.min() - 2, r.max() + 3), slice(c.min() - 2, c.max() + 3)
        inside, f = hole[part][..., None], a[part].copy()
        f = np.where(inside, f[~hole[part]].mean(0), f)
        for _ in range(2500):
            f = np.where(inside, (np.roll(f, 1, 0) + np.roll(f, -1, 0) + np.roll(f, 1, 1) + np.roll(f, -1, 1)) / 4, f)
        a[part] = f
    return Image.fromarray(a.round().astype('uint8'))


class Scene:
    """Sheets in `assets-src/pointnclick/raw/<sheets>/`, finished pictures in `scenes/<scene>/`. Prints the boxes for `scene.json`."""

    def __init__(self, scene, sheets=None):
        self.raw, self.out = kit.parent / 'assets-src/pointnclick/raw' / (sheets or scene), kit / 'scenes' / scene

    def sheet(self, name, box, violet=False):
        """What is painted inside `box` of a sheet, cut from its magenta."""
        picture = Image.open(self.raw / f'{name}.png').crop(box)
        rgba = cut_violet(picture) if violet else cut(picture, every_shape=True)
        left, top, right, bottom = box_of(rgba)
        return rgba[top:bottom, left:right]

    def save(self, name, rgba, box=None, quality=86):
        Image.fromarray(rgba).save(self.out / f'{name}.webp', quality=quality, method=6)
        print(name, [round(n) for n in box] if box else '', (self.out / f'{name}.webp').stat().st_size // 1024, 'kB')

    def standing(self, name, rgba, left, bottom, width, spots=(), room=(0, 0, 0, 0), quality=86):
        """A piece `width` wide whose painted lowest point stands at `bottom`; sheets are never enlarged."""
        factor = min(1, width * DENSITY / rgba.shape[1])
        picture = resized(rgba, factor)
        density = picture.shape[1] / width
        height = picture.shape[0] / density
        pixels = [round(n * density) for n in room]
        if spots:
            picture = on_floor(picture, [[n * density for n in spot[:4]] + [spot[4]] for spot in spots], pixels)
        box = left - pixels[0] / density, bottom - height - pixels[1] / density, left + width + pixels[2] / density, bottom + pixels[3] / density
        self.save(name, picture, box, quality)
