"""Cut the painted sheets of the style comparison into drawings, and shrink the rooms.

python3 pointnclick/lab/styles/cut.py   (needs Pillow, numpy, scipy; the raw pictures lie outside Git)
Writes drawn/*.webp and drawn/drawings.json: for every drawing its size and where its feet stand, in units of a figure 420 tall.
"""
import json
import sys
from pathlib import Path

import numpy as np
from PIL import Image
from scipy import ndimage

sys.path.insert(0, str(Path(__file__).parent.parent / 'tools'))
from cutting import box_of, cut  # noqa: E402

HERE = Path(__file__).parent
RAW = HERE.parents[2] / 'assets-src/pointnclick/raw/bedroom-trials'
drawings = {}


def soles(rgba, anchor, unit):
    """Where each yellow boot ends, from the anchor: [x, y], left one first. Two boots in one shape count as one."""
    red, green, blue, alpha = (rgba[..., i].astype(int) for i in range(4))
    boots = ndimage.binary_opening((alpha > 200) & (red > 130) & (green > 85) & (blue < green * .62) & (green > red * .55), iterations=2)
    boots[:int(anchor[1] - 130 / unit)] = False
    marks, n = ndimage.label(ndimage.binary_dilation(boots, iterations=2))
    found = []
    for k in range(1, n + 1):
        y, x = np.where(marks == k)
        if len(y) > 900 / unit ** 2:
            found.append([round((x.mean() - anchor[0]) * unit, 1), round((y.max() + 5 / unit - anchor[1]) * unit, 1)])
    return sorted(found)[:2]


def places(rgba):
    """Jacket, hair and trousers, boots, skin: told apart by colour."""
    r, g, b, a = (rgba[..., i].astype(float) for i in range(4))
    inside = (a > 200) & (r + g + b > 150)
    warm = inside & (r > b * 1.25)
    return {'jacket': inside & (r < g * 1.02) & (b > r * .95), 'hair': warm & (g < r * .55) & (r > 120), 'trousers': warm & (g < r * .62) & (r <= 120), 'boots': warm & (g >= r * .6) & (b < g * .55), 'skin': warm & (b >= g * .55) & (g >= r * .55)}


def tuned(rgba, wanted):
    """The same colours as on the sheet with the standing poses, so that nothing changes when Mika stops."""
    out = rgba.astype(float)
    for key, mask in places(rgba).items():
        if mask.sum() > 300:
            soft = ndimage.gaussian_filter(mask.astype(float), 1.2)[..., None]
            factor = np.clip(wanted[key] / rgba[mask][:, :3].mean(0), .7, 1.4)
            out[..., :3] *= 1 + (factor - 1) * soft
    return np.clip(out, 0, 255).astype(np.uint8)


def save(name, rgba, anchor, unit):
    left, top, right, bottom = box_of(rgba)
    left, top, right, bottom = max(0, left - 3), max(0, top - 3), min(rgba.shape[1], right + 3), min(rgba.shape[0], bottom + 3)
    Image.fromarray(rgba[top:bottom, left:right]).save(HERE / f'drawn/{name}.webp', quality=90, method=6)
    drawings[name] = {'size': [round((right - left) * unit, 1), round((bottom - top) * unit, 1)], 'foot': [round((anchor[0] - left) * unit, 1), round((anchor[1] - top) * unit, 1)]}
    if not name.startswith('man'):
        drawings[name]['soles'] = soles(rgba, anchor, unit)


def shapes(sheet):
    """The eight drawings of a sheet, first row first, each alone on the whole sheet."""
    rgba = cut(Image.open(RAW / sheet), every_shape=True)
    marks, n = ndimage.label(ndimage.binary_dilation(rgba[..., 3] > 40, iterations=2))
    areas = ndimage.sum(rgba[..., 3] > 40, marks, range(1, n + 1))
    big = sorted(np.argsort(areas)[-8:] + 1, key=lambda k: (ndimage.center_of_mass(marks == k)[0] > rgba.shape[0] / 2, ndimage.center_of_mass(marks == k)[1]))
    for k in big:
        one = rgba.copy()
        one[..., 3] = np.where(marks == k, one[..., 3], 0)
        yield one


def feet(rgba):
    """Between the soles, on the floor."""
    left, top, right, bottom = box_of(rgba)
    columns = np.where((rgba[int(bottom - (bottom - top) * .06):bottom, :, 3] > 128).any(0))[0]
    return (columns.min() + columns.max()) / 2, bottom


for sheet, names, tall in (('m1-cord.png', 'cord', 444), ('m5-stand.png', 'stand', 444), ('m4-man.png', 'man', 438)):
    for i, one in enumerate(shapes(sheet)):
        anchor = feet(one)
        if (names, i) == ('stand', 0):
            wanted = {key: one[mask][:, :3].mean(0) for key, mask in places(one).items()}
            print({key: value.round().tolist() for key, value in wanted.items()})
        save(f'{names}-{i + 1}', one, anchor, 420 / tall)
        if (names, i) == ('stand', 3):
            # The second half of the wave: hand and forearm turned about the elbow.
            y, x = np.mgrid[0:one.shape[0], 0:one.shape[1]]
            arm = one.copy()
            arm[..., 3] = np.where((x > 1452) & (y < 172) & (x - 1452 > (y - 150) * .2), one[..., 3], 0)
            rest = one.copy()
            rest[..., 3] = np.where(arm[..., 3] > 0, 0, one[..., 3])
            turned = Image.fromarray(arm).rotate(-24, Image.BICUBIC, center=(1466, 172))
            both = Image.new('RGBA', turned.size)
            both.alpha_composite(turned)
            both.alpha_composite(Image.fromarray(rest))
            save('stand-4b', np.asarray(both).copy(), anchor, 420 / tall)

# The walk keeps the cells of its guide: 340 × 454 units at density 1.13, the figure's origin at (165, 438).
for sheet, first in (('m2-walk.png', 1), ('m3-walk-between.png', 2)):
    if not (RAW / sheet).exists():
        continue
    scale = Image.open(RAW / sheet).width / 1360
    for i, one in enumerate(shapes(sheet)):
        if i == 0:
            print(sheet, {key: one[mask][:, :3].mean(0).round().tolist() for key, mask in places(one).items()})
        save(f'walk-{first + 2 * i}', tuned(one, wanted), ((i % 4 * 340 + 165) * scale, (i // 4 * 454 + 438) * scale), 1 / scale)

(HERE / 'drawn/drawings.json').write_text('{\n' + ',\n'.join(f'{json.dumps(name)}: {json.dumps(one)}' for name, one in drawings.items()) + '\n}\n')
for room, file in {'a': 'a-words', 'b': 'b-blockout', 'c': 'c-light', 'd': 'd2-paint', 'e': 'e2-empty', 'e2': 'i3-empty', 'e3': 'i1-empty', 'e4': 'i2-empty', 'f': 'f-miniature', 'g': 'g3-empty'}.items():
    if (RAW / f'{file}.png').exists():
        Image.open(RAW / f'{file}.png').convert('RGB').save(HERE / f'rooms/{room}.webp', quality=88, method=6)
print(len(drawings), 'drawings;', sum(f.stat().st_size for f in HERE.glob('*/*.webp')) // 1000, 'kB')
