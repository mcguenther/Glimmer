"""Turn painted phases of a piece of work into frames that share everything that stands still (needs Pillow, numpy, scipy).

Usage: python3 work.py <plan.json> <output folder>
Plan: {"folder", "base", "frames": [...], "scale": picture pixels for each figure pixel, "origin": [x, y] of the anchor in the picture,
"box": [left, top, width, height], "still": [outline, ...], "moving": [outline, ...], "erase": {"frame": [outline, ...]}}, outlines in
picture pixels. Every frame is moved onto the base by its `still` parts, gets the colours of the base, and then those parts
themselves, except where something `moving` crosses them. `erase` removes painted mistakes that stand free.
"""
import json
import sys

import numpy as np
from PIL import Image, ImageDraw, ImageFilter
from scipy import ndimage

from cutting import cut, resized

plan = json.load(open(sys.argv[1]))
out = sys.argv[2]
DENSITY = 2


def area(size, outlines, soft=0):
    mask = Image.new('L', size)
    for outline in outlines:
        ImageDraw.Draw(mask).polygon([tuple(p) for p in outline], fill=255)
    return np.asarray(mask.filter(ImageFilter.GaussianBlur(soft)) if soft else mask).astype(float) / 255


def load(name):
    picture = Image.open(f'{plan["folder"]}/{name}.png').convert('RGB')
    for outline in plan.get('erase', {}).get(name, []):
        ImageDraw.Draw(picture).polygon([tuple(p) for p in outline], fill=(255, 0, 255))
    return cut(picture).astype(float)


flat = lambda rgba: rgba[..., :3].mean(2) * rgba[..., 3] / 255
base = load(plan['base'])
size = base.shape[1], base.shape[0]
still = area(size, plan['still']) * (1 - area(size, plan['moving']))
soft = np.clip(area(size, plan['still'], 1.5) - area(size, plan['moving'], 1.5), 0, 1)[..., None]
for name in plan['frames']:
    frame = base if name == plan['base'] else load(name)
    if frame is not base:
        rows, columns = slice(560, None), slice(None)
        window = np.fft.fft2(flat(base) * still) * np.conj(np.fft.fft2(flat(frame) * still))
        peak = np.fft.ifft2(window).real
        dy, dx = [int(d) if d < s / 2 else int(d) - s for d, s in zip(np.unravel_index(np.argmax(peak), peak.shape), peak.shape)]
        frame = np.dstack([ndimage.shift(frame[..., c], (dy, dx), order=1, cval=0) for c in range(4)])
        both = (frame[..., 3] > 250) & (base[..., 3] > 250) & (still > .5)
        shift = np.median(base[both][:, :3] - frame[both][:, :3], axis=0)
        left = np.abs(flat(base) - flat(frame))[still > .5].mean()
        print(f'{name}: moved by {dx}, {dy} px; colour {shift.round(1)}; still parts differ by {left:.1f} of 255 before they are shared')
        frame[..., :3] = np.clip(frame[..., :3] + shift, 0, 255)
        premultiplied = [np.dstack([f[..., :3] * f[..., 3:] / 255, f[..., 3]]) for f in (frame, base)]
        mixed = premultiplied[0] * (1 - soft) + premultiplied[1] * soft
        frame = np.dstack([mixed[..., :3] / np.maximum(mixed[..., 3:], 1) * 255, mixed[..., 3]])
    factor = DENSITY / plan['scale']
    small = resized(np.clip(frame, 0, 255).astype('uint8'), factor)
    left, top, width, height = plan['box']
    x, y = [round((o / plan['scale'] + edge) * DENSITY) for o, edge in zip(plan['origin'], (left, top))]
    Image.fromarray(small).crop((x, y, x + width * DENSITY, y + height * DENSITY)).save(f'{out}/{name}.webp', quality=88, method=6)
