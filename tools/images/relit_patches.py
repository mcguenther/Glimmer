"""Removal patches for items that a painted light covers (see codex.md, "Light as layers").

A `cover` layer hides the scene and its patches, so a collected item would stay visible in it. This takes the clean
background from the item's shipped patch and gives it the light around the item: the ratio of the lit picture to the
original, stretched across the item from its outline like a soap film. No picture is generated.

python3 tools/images/relit_patches.py <mission> <room> <lit.webp> <x0,y0,x1,y1 of that layer> <out folder> <item>...
Prints the box of each piece in pixels of the original scene.
"""
import json
import sys

import numpy as np
from PIL import Image, ImageFilter

mission, room, layer, box, out = sys.argv[1:6]
ids = sys.argv[6:]
base = f'public/missions/{mission}/rooms/{room}'
spec = json.load(open(f'{base}/room.json'))
W, H = spec['scene']['width'], spec['scene']['height']
SOFT, GROW, EDGE, PAD = 4, 8, 2, 20


def blur(values, sigma):
    r = int(3 * sigma)
    kernel = np.exp(-np.arange(-r, r + 1) ** 2 / (2 * sigma * sigma))
    kernel /= kernel.sum()
    for axis in (0, 1):
        pad = [(0, 0)] * 3
        pad[axis] = (r, r)
        values = np.apply_along_axis(lambda line: np.convolve(line, kernel, 'valid'), axis, np.pad(values, pad, 'edge'))
    return values



def stretch(values, hole):
    """Fill the hole so that every pixel is the mean of its neighbours. Coarse to fine, so few rounds are enough."""
    if min(hole.shape) > 8:
        h, w = (size // 2 * 2 for size in hole.shape)
        known = (~hole[:h, :w]).astype(float).reshape(h // 2, 2, w // 2, 2).sum((1, 3))
        total = (values[:h, :w] * ~hole[:h, :w, None]).reshape(h // 2, 2, w // 2, 2, -1).sum((1, 3))
        coarse = stretch(total / np.maximum(known, 1)[..., None], known == 0)
        rows, cols = (np.minimum(np.arange(size) // 2, limit - 1) for size, limit in zip(hole.shape, coarse.shape))
        values = np.where(hole[..., None], coarse[rows][:, cols], values)
    for _ in range(200):
        around = np.pad(values, [(1, 1), (1, 1), (0, 0)], 'edge')
        mean = (around[:-2, 1:-1] + around[2:, 1:-1] + around[1:-1, :-2] + around[1:-1, 2:]) / 4
        values = np.where(hole[..., None], mean, values)
    return values

scene = Image.open(f'{base}/scene.webp').convert('RGB').resize((W, H), Image.LANCZOS)
x0, y0, x1, y1 = map(int, box.split(','))
light = Image.open(layer).convert('RGBA').resize((x1 - x0, y1 - y0), Image.LANCZOS)
lit = scene.copy()
lit.paste(light, (x0, y0), light)
clean, taken = scene.copy(), Image.new('L', (W, H))
shape = {}
for item in (entry for entry in spec['items'] if entry['id'] in ids):
    left, top, right, bottom = item['patch']
    patch = Image.open(f"{base}/items/{item['id']}/patch.webp").convert('RGBA').resize((right - left + 1, bottom - top + 1), Image.LANCZOS)
    clean.paste(patch, (left, top), patch)
    mask = Image.open(f"{base}/items/{item['id']}/mask.png").convert('L').resize((W, H)).point(lambda v: 255 * (v > 127))
    shape[item['id']] = mask.filter(ImageFilter.MaxFilter(2 * GROW + 1))
    taken.paste(255, mask=shape[item['id']])

for item in (entry for entry in spec['items'] if entry['id'] in ids):
    left, top, right, bottom = shape[item['id']].getbbox()
    piece = (left - PAD, top - PAD, right + PAD, bottom + PAD)
    before, after, ground = (np.asarray(picture.crop(piece), float) for picture in (scene, lit, clean))
    hole = np.asarray(taken.crop(piece)) > 0
    free = (~hole)[..., None].astype(float)
    # The light is a smooth thing: brush strokes on the outline must not run into the item.
    weight = blur(free, SOFT) + 1e-6
    light = np.log(blur(after * free, SOFT) / weight + 1) - np.log(blur(before * free, SOFT) / weight + 1)
    colour = np.clip(ground * np.exp(stretch(light, hole)), 0, 255)
    alpha = np.asarray(shape[item['id']].filter(ImageFilter.GaussianBlur(EDGE)).crop(piece), float)[..., None]
    result = Image.fromarray(np.concatenate([colour, alpha], -1).round().astype(np.uint8), 'RGBA')
    result.save(f"{out}/{item['id']}-gone.webp", quality=90, alpha_quality=100, method=6)
    print(item['id'], 'box in the original', piece)
