"""Build the roofs of the opening from the paintings in `assets-src/pointnclick/raw/rooftops/`: python3 pointnclick/painting/rooftops.py

The camera comes close to the attic, so the scene is painted three times: as a whole, the shop from nearer, the gable from nearer still.
Each closer painting is brought to the colours of the wider one and fades into it at its edges.
"""
from pathlib import Path

import numpy as np
from PIL import Image
from scipy import ndimage
from scipy.interpolate import PchipInterpolator

kit = Path(__file__).resolve().parent.parent
raw, out = kit.parent / 'assets-src/pointnclick/raw/rooftops', kit / 'scenes/rooftops'
SCENE = 1700, 1150
WIDE = 941 / SCENE[1]  # painted pixels for each pixel of the scene
LEFT = 124             # what the painting shows to the left of the scene, in pixels of the scene
SHOP = 130, 310, 1130, 873   # cut from background-1.png for shop.png
GABLE = 334, 90, 1064, 501   # cut from shop.png for the three attics
FINE, NEAR = 1.4, 2.5        # density of the background and of the gable


def read(name):
    return np.asarray(Image.open(raw / f'{name}.png').convert('RGB').resize((1672, 941), Image.LANCZOS)).astype(float)


def resized(rgb, size):
    return np.dstack([np.asarray(Image.fromarray(rgb[..., c].astype('float32')).resize(size, Image.LANCZOS)) for c in range(3)])


def fade(shape, width):
    """1 inside, falling to 0 towards the edges."""
    ramps = [np.clip(np.minimum(np.arange(n), np.arange(n)[::-1]) / width, 0, 1) for n in shape]
    return np.outer(*[r * r * (3 - 2 * r) for r in ramps])


def matched(close, wide, sigma, ignore):
    """The closer painting in the colours of the wider one; the window does not count, it is lit differently."""
    weight = 1 - ndimage.gaussian_filter(ignore, 4)
    low = lambda plane: ndimage.gaussian_filter(plane * weight, sigma) / np.maximum(ndimage.gaussian_filter(weight, sigma), .02)
    return np.dstack([close[..., c] + low(wide[..., c] - close[..., c]) for c in range(3)])


def moon_nearer(rgb):
    """The first view of the opening would cut the moon: the sky around it moves to the right."""
    rgb = rgb.copy()
    star = fade((36, 36), 10)[..., None]  # this one would be torn, so sky from beside it
    rgb[207:243, 352:388] = rgb[207:243, 352:388] * (1 - star) + rgb[207:243, 312:348] * star
    rows, columns = np.mgrid[0:941, 0:1672].astype(float)
    wanted = PchipInterpolator([0, 300, 522, 900, 1672], [0, 150, 372, 900, 1672])(columns)
    calm = np.clip((244 - rows) / 64, 0, 1)
    places = [rows, columns + (wanted - columns) * calm * calm * (3 - 2 * calm)]
    return np.dstack([ndimage.map_coordinates(rgb[..., c], places, order=1, mode='nearest') for c in range(3)])


def without_smoke(rgb):
    """The smoke of the chimney would run through the name of the chapter: sky from beside it instead."""
    left, top, right, bottom = (round(v / WIDE * FINE) for v in (636, 236, 748, 333))
    aside = round(84 / WIDE * FINE)
    mask = fade((bottom - top, right - left), 14 * FINE)
    mask[-round(30 * FINE):] = mask[-round(30 * FINE) - 1]
    old, new = rgb[top:bottom, left:right], rgb[top:bottom, left + aside:right + aside].copy()
    rgb[top:bottom, left:right] = old * (1 - mask[..., None]) + new * mask[..., None]


def save(name, rgb, alpha=None, quality=84):
    layers = np.clip(rgb if alpha is None else np.dstack([rgb, alpha * 255]), 0, 255).round().astype('uint8')
    Image.fromarray(layers).save(out / f'{name}.webp', quality=quality, method=6)
    print(name, layers.shape[1], 'x', layers.shape[0], (out / f'{name}.webp').stat().st_size // 1024, 'kB')


wide, shop, lit = moon_nearer(read('background-1')), read('shop'), read('attic-lit')
dark, found = (np.roll(read(f'attic-{name}'), 1, axis=1) for name in ('dark', 'found'))

# The opening of the window is where the light differs.
opening = ndimage.binary_closing(np.abs(ndimage.gaussian_filter(found - dark, (2, 2, 0))).max(2) > 45, iterations=14)
shapes, number = ndimage.label(opening)
opening = ndimage.binary_fill_holes(shapes == 1 + np.argmax(ndimage.sum(opening, shapes, range(1, number + 1)))).astype(float)

# The shop into the whole.
size = round((SHOP[2] - SHOP[0]) / WIDE * FINE), round((SHOP[3] - SHOP[1]) / WIDE * FINE)
whole = resized(wide, (round(1672 / WIDE * FINE), round(SCENE[1] * FINE)))
x, y = round(SHOP[0] / WIDE * FINE), round(SHOP[1] / WIDE * FINE)
under = whole[y:y + size[1], x:x + size[0]]
window = np.zeros((941, 1672))
small = Image.fromarray((opening * 255).astype('uint8')).resize((GABLE[2] - GABLE[0], GABLE[3] - GABLE[1]))
window[GABLE[1]:GABLE[3], GABLE[0]:GABLE[2]] = np.asarray(small) / 255
window = np.asarray(Image.fromarray(window.astype('float32')).resize(size))
mask = fade(under.shape[:2], 50 * FINE)[..., None]
whole[y:y + size[1], x:x + size[0]] = under * (1 - mask) + matched(resized(shop, size), under, 45 * FINE, window) * mask
without_smoke(whole)
save('background', whole[:, round(LEFT * FINE):round((LEFT + SCENE[0]) * FINE)], quality=80)

# The gable, and what is behind its window.
inside = lambda px, start: start / WIDE + px / 1.672 / WIDE
box = [inside(GABLE[0], SHOP[0]) - LEFT, inside(GABLE[1], SHOP[1]), inside(GABLE[2], SHOP[0]) - LEFT, inside(GABLE[3], SHOP[1])]
size = round((box[2] - box[0]) * NEAR), round((box[3] - box[1]) * NEAR)
at = [round(v * FINE) for v in (box[0] + LEFT, box[1], box[2] + LEFT, box[3])]
under = resized(whole[at[1]:at[3], at[0]:at[2]], size)
opening = np.asarray(Image.fromarray(opening.astype('float32')).resize(size))
gable = matched(resized(lit, size), under, 40 * NEAR, opening)
save('gable', gable, fade(gable.shape[:2], 24 * NEAR), 82)
rows, columns = np.where(ndimage.binary_dilation(opening > .5, iterations=8))
cut = slice(rows.min(), rows.max() + 1), slice(columns.min(), columns.max() + 1)
alpha = np.clip(ndimage.gaussian_filter(ndimage.binary_dilation(opening > .5, iterations=2).astype(float), 1.6), 0, 1)
for name, picture in (('lit', lit), ('dark', dark), ('found', found)):
    save(f'attic-{name}', resized(picture, size)[cut], alpha[cut], 86)
print('gable', [round(v, 1) for v in box])
print('attic', [round(box[i % 2] + v / NEAR, 1) for i, v in enumerate((cut[1].start, cut[0].start, cut[1].stop, cut[0].stop))])
