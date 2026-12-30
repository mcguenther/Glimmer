"""Give every frame of a walk the same head and let its hair swing (needs Pillow, numpy and scipy).

Usage: python3 head.py <plan.json> <folder with frames> <name> <output folder>
Plan: {"count", "planted", "bob", "head": {"file": side view on magenta, "cell": [left, top, width, height] if
it is a sheet, "crop": [left, top, right,
bottom] of the head in it, "patches": [{"outline", "colour"}] in it to paint out the jacket, "at": [x, y] of the crop's top left corner in the
frame, "scale"}, "box": as for align.py, "button": heights between which the button lies, "cut": height below which nothing of the old head remains,
optionally "front": [x, y], nothing
right of and below it is removed, "sharpen": [radius, percent], "frames": only these, from 0, "hair": {"reach", "fall", "sway", "ripple"}}. Everything but `file`, `crop` and `patches` is in pixels of the figure.
The painted hair is bent, never repainted: close to the face it stays, further out it follows later and further, so nothing flickers.
It comes back to where it began after a double step.
"""
import json
import multiprocessing
import sys

import numpy as np
from PIL import Image, ImageDraw, ImageFilter
from scipy import ndimage

from cutting import box_of, cut, resized

plan_file, source, name, out = sys.argv[1:]
plan = json.load(open(plan_file))
DENSITY = 2
LEFT, TOP, WIDTH, HEIGHT = plan['box']
spec, hair, count = plan['head'], plan['hair'], plan['count']

picture = Image.open(spec['file'])
if 'cell' in spec:
    x, y, w, h = spec['cell']
    picture = picture.crop((x, y, x + w, y + h))
side = cut(picture)
x0, y0, x1, y1 = box_of(side)
fine = (y1 - y0) / 420  # pixels of the picture for each pixel of the figure
a, b, c, d = spec['crop']
head = Image.fromarray(side[b:d, a:c])
draw = ImageDraw.Draw(head)
for patch in spec['patches']:  # what the collar hides: neck and hair instead of the jacket, or nothing
    draw.polygon([(x - a, y - b) for x, y in patch['outline']], fill=tuple(patch['colour']))
head = resized(np.asarray(head), DENSITY * spec.get('scale', 1) / fine)
canvas = np.zeros((HEIGHT * DENSITY, WIDTH * DENSITY, 4))
x, y = round((spec['at'][0] - LEFT) * DENSITY), round((spec['at'][1] - TOP) * DENSITY)
canvas[y:y + head.shape[0], x:x + head.shape[1]] = head

# Skin, headband, eye and teeth stay as they are; the rest of the head is hair.
red, green = canvas[..., 0], canvas[..., 1]
firm = (canvas[..., 3] > 200) & (red > 140) & (green > red * .42)
firm = ndimage.binary_opening(firm, iterations=2)
shapes, number = ndimage.label(ndimage.binary_closing(firm, iterations=6))
firm = ndimage.binary_fill_holes(shapes == 1 + np.argmax(ndimage.sum(firm, shapes, range(1, number + 1))))
away = ndimage.distance_transform_edt(~firm) / DENSITY
t = np.clip((away - 5) / hair['reach'], 0, 1)
weight = ndimage.gaussian_filter(t * t * (3 - 2 * t), 6)
premultiplied = canvas.copy()
premultiplied[..., :3] *= canvas[..., 3:] / 255
rows, columns = np.mgrid[:canvas.shape[0], :canvas.shape[1]].astype(float)


def head_at(phase, down):
    """The head at a phase of the double step. The body rises twice in it; the hair answers later the further out it is."""
    turn = 4 * np.pi * (phase - plan['planted'] / 2 + .25)
    late = turn - 1.3 * t
    fall = -hair['fall'] * np.cos(late)
    sway = hair['sway'] * (np.sin(late) + .45 * np.sin(turn / 2 - .8 * t))
    ripple = hair['ripple'] * np.sin(turn - columns / 38 + rows / 47)
    dy, dx = weight * (fall + ripple) * DENSITY, weight * (sway + ripple * .6) * DENSITY
    moved = np.dstack([ndimage.map_coordinates(premultiplied[..., k], (rows - dy - down, columns - dx), order=3, mode='constant') for k in range(4)])
    return np.clip(moved, 0, 255)


def renew(i):
    frame = np.asarray(Image.open(f'{source}/{name}-{i + 1}.webp').convert('RGBA')).astype(float)
    rise = (1 - np.cos(4 * np.pi * (i / count - plan['planted'] / 2 + .25))) / 2
    down = plan['bob'] * (1 - rise) * DENSITY
    # Of the old frame above the cut only the jacket stays, with its outline.
    r, g, b_, alpha = np.moveaxis(frame, 2, 0)
    cloth = (alpha > 200) & (g > r * .66) & (b_ < g * .62) & (r > 45) & (r < 190)
    cloth = ndimage.binary_opening(cloth, iterations=1)
    shapes, number = ndimage.label(ndimage.binary_closing(cloth, iterations=5))
    parts = 1 + np.flatnonzero(ndimage.sum(cloth, shapes, range(1, number + 1)) > 400)
    # The button lies at the very edge of the cloth and has a line of its own.
    button = (alpha > 200) & (r > 170) & (g > r * .4) & (g < r * .75) & (b_ < 90)
    button[:round((plan['button'][0] - TOP) * DENSITY + down)] = button[round((plan['button'][1] - TOP) * DENSITY + down):] = False
    cloth = np.isin(shapes, parts)
    cloth = ndimage.binary_fill_holes(ndimage.binary_closing(cloth | (button & ndimage.binary_dilation(cloth, iterations=14)), iterations=6))
    keep = np.clip(ndimage.gaussian_filter(ndimage.binary_dilation(cloth, iterations=plan.get('outline', 6)).astype(float), .8) * 1.6 - .3, 0, 1)
    line = round((plan['cut'] - TOP) * DENSITY + down)
    keep[line:] = 1
    if 'front' in plan:  # no hair hangs in front of the chest, so nothing there needs to go
        keep[round((plan['front'][1] - TOP) * DENSITY + down):, round((plan['front'][0] - LEFT) * DENSITY):] = 1
    body = frame.copy()
    body[..., 3] *= keep
    body[..., :3] *= body[..., 3:] / 255
    behind = head_at(i / count, down)
    whole = body + behind * (1 - body[..., 3:] / 255)
    whole[..., :3] = whole[..., :3] / np.maximum(whole[..., 3:], 1) * 255
    done = Image.fromarray(np.clip(whole, 0, 255).astype('uint8'))
    if plan.get('sharpen'):  # for pictures painted smaller than they are shown
        radius, percent = plan['sharpen']
        edge = np.clip((whole[..., 3] - 128) * 1.6 + 128, 0, 255).astype('uint8')
        done = done.convert('RGB').filter(ImageFilter.UnsharpMask(radius, percent, 0))
        done.putalpha(Image.fromarray(edge))
    done.save(f'{out}/{name}-{i + 1}.webp', quality=90, method=6)


with multiprocessing.get_context('fork').Pool(6) as pool:
    pool.map(renew, plan.get('frames', range(count)))
