"""Turn painted poses into frames of one size around the anchor (needs Pillow, numpy and scipy).

Usage: python3 align.py <reference side view.png> <output folder> <name> <pictures.json> [density]
pictures.json: {"pictures": [{"file": "sheet.png", "cells": [4, 2], "frames": [1, 3, ...]}], "count": 16, "stride": 220,
"planted": 0.6, "head": [x, y], "headBox": [x, y, width, height], "box": [left, top, width, height]}.
`head` is where the middle of the head belongs, `headBox` is the head in the reference at 420 px. Each cell becomes one frame:
1. cut from the magenta, the largest shape and what touches it only;
2. sized so that the head is as large as in the reference (headband and face are compared, never the pose);
   with "size": "height" as tall as the reference instead;
3. put with its lowest point on the floor line and with the head above the anchor;
   `bob` brings back the rise and fall of the body that a painter leaves out: the legs are shortened by up to so many pixels;
4. colours moved to those of the reference, measured on the head alone; with "colour": "own" they stay, except where a picture
   names "colours": [[from, to], ...], pairs of RGB that lay a line through each channel.
A picture may also have "shift": [x, y], pixels of the figure, if its painter set the body a little aside,
and "rows": [[from, to], ...], heights to be moved, such as collar and hem;
or {"all": [...], "8": [...]} with others for single frames.
Prints what was corrected and what remains, and writes <name>-<frame>.webp and <name>.json.
"""
import json
import sys

import numpy as np
from PIL import Image
from scipy import ndimage, signal

from cutting import box_of, cut, resized

ref_file, out, name, plan_file, *rest = sys.argv[1:]
density = float(rest[0]) if rest else 2
plan = json.load(open(plan_file))
LEFT, TOP, WIDTH, HEIGHT = plan['box']


def on_grey(rgba):
    a = rgba[..., 3:] / 255
    return (rgba[..., :3] * a + 128 * (1 - a)).mean(axis=2)


def find(patch, picture):
    """Best place of the patch in the picture and how alike they are, 0 to 1."""
    p = patch - patch.mean()
    top = signal.fftconvolve(picture, p[::-1, ::-1], mode='valid')
    ones = np.ones_like(patch)
    mean = signal.fftconvolve(picture, ones, mode='valid') / patch.size
    power = signal.fftconvolve(picture ** 2, ones, mode='valid') - patch.size * mean ** 2
    score = top / np.sqrt(np.maximum(power, 1) * (p ** 2).sum())
    y, x = np.unravel_index(np.argmax(score), score.shape)
    return score[y, x], x, y


reference = cut(Image.open(ref_file))
x0, y0, x1, y1 = box_of(reference)
reference = reference[y0:y1, x0:x1]
WORK = 420 / reference.shape[0]  # compare at 420 px
small = resized(reference, WORK)
hx, hy, hw, hh = plan['headBox']  # the head in the reference, in pixels of a 420 px figure from its top left
head = small[hy:hy + hh, hx:hx + hw]
patch = on_grey(head)
print(f'{"frame":>5} {"size":>6} {"alike":>6} {"head x":>7} {"head y":>7}  colour R G B')

cells = []
origin = {}
for entry in plan['pictures']:
    picture = Image.open(entry['file']).convert('RGB')
    columns, rows = entry.get('cells', [1, 1])
    w, h = picture.width / columns, picture.height / rows
    for i, frame in enumerate(entry['frames']):
        x, y = i % columns * w, i // columns * h
        rgba = cut(picture.crop((round(x), round(y), round(x + w), round(y + h))))
        origin[frame] = entry
        cells.append((frame, rgba, 420 / (reference.shape[0]) if columns == 1 else None, h))

frames = []
for frame, rgba, _, cell in sorted(cells, key=lambda c: c[0]):
    x0, y0, x1, y1 = box_of(rgba)
    figure = rgba[y0:y1, x0:x1]
    first = 420 / figure.shape[0]
    coarse = resized(figure, first * 1.2) if first < .8 else figure  # quicker to try sizes on
    back = figure.shape[0] / coarse.shape[0]
    tries = []
    for change in (np.arange(.9, 1.101, .02), None):
        steps = change if change is not None else tries[0][1] / first + np.arange(-.015, .0151, .005)
        found = []
        for step in steps:
            factor = first * step
            grey = on_grey(np.pad(resized(coarse, factor * back)[:hh + 60], ((10, 10), (10, 10), (0, 0))))
            found.append((*find(patch, grey), factor))
        best = max(found, key=lambda f: f[0])
        tries = [(best, best[3])]
    (alike, x, y, factor) = tries[0][0]
    if plan.get('size') == 'height':
        x, y, factor = (x - 10) * first / factor + 10, (y - 10) * first / factor + 10, first
    frames.append({'frame': frame, 'figure': figure, 'factor': factor, 'alike': alike, 'x': x - 10, 'y': y - 10})

meta = []
W, H = round(WIDTH * density), round(HEIGHT * density)
target = head[head[..., 3] > 250][:, :3].astype(float)
for f in frames:
    big = resized(f['figure'], f['factor'] * density)
    # Colour: the same head in both pictures, so its mean and spread must agree.
    hx1, hy1 = round(f['x'] * density), round(f['y'] * density)
    face = big[max(0, hy1):hy1 + round(hh * density), max(0, hx1):hx1 + round(hw * density)]
    face = face[face[..., 3] > 250][:, :3].astype(float)
    shift = target.mean(0) - face.mean(0)
    gain = np.clip(target.std(0) / face.std(0), .9, 1.1)
    pairs = np.array(origin[f['frame']].get('colours', []), dtype=float)
    if len(pairs):
        lines = [np.polyfit(pairs[:, 0, k], pairs[:, 1, k], 1) for k in range(3)]
        big[..., :3] = np.clip(np.dstack([np.polyval(lines[k], big[..., k].astype(float)) for k in range(3)]), 0, 255).round().astype('uint8')
    elif plan.get('colour') != 'own':
        big[..., :3] = np.clip((big[..., :3] - face.mean(0)) * gain + target.mean(0), 0, 255).astype('uint8')
    canvas = np.zeros((H, W, 4), 'uint8')
    left = round((plan['head'][0] - LEFT) * density) - round((f['x'] + hw / 2) * density)
    top = round(-TOP * density) - big.shape[0]
    dx, dy = origin[f['frame']].get('shift', [0, 0])
    left, top = left + round(dx * density), top + round(dy * density)
    a, b = max(0, -left), max(0, -top)
    piece = big[b:b + H - max(0, top), a:a + W - max(0, left)]
    canvas[max(0, top):max(0, top) + piece.shape[0], max(0, left):max(0, left) + piece.shape[1]] = piece
    if piece.shape[1] < big.shape[1] or piece.shape[0] < big.shape[0]:
        print('  cut off at the box:', f['frame'])
    moves = origin[f['frame']].get('rows', [])
    if isinstance(moves, dict):
        moves = moves.get(str(f['frame']), moves['all'])
    if moves:
        # Heights that this painter put elsewhere, moved to where the other pictures have them; what lies between is stretched.
        marks = [(y0, y1) for y0, y1 in ([TOP, TOP], *moves, [0, 0], [TOP + HEIGHT, TOP + HEIGHT])]
        ys = np.arange(H) / density + TOP
        rows = (np.interp(ys, [m[1] for m in marks], [m[0] for m in marks]) - TOP) * density
        c = canvas.astype(float)
        c[..., :3] *= c[..., 3:] / 255
        c = np.dstack([ndimage.map_coordinates(c[..., k], np.meshgrid(rows, np.arange(W), indexing='ij'), order=1, mode='nearest') for k in range(4)])
        c[..., :3] = c[..., :3] / np.maximum(c[..., 3:], 1) * 255
        canvas = np.clip(c, 0, 255).round().astype('uint8')
    if plan.get('bob'):
        # Highest over the leg that carries the body, as core/gait.js has it.
        rise = (1 - np.cos(4 * np.pi * ((f['frame'] - 1) / plan['count'] - plan['planted'] / 2 + .25))) / 2
        down = round(plan['bob'] * (1 - rise) * density)
        hip, ankle = (round((edge - TOP) * density) for edge in plan['legs'])
        if down:
            c = canvas.astype(float)
            c[..., :3] *= c[..., 3:] / 255
            legs = np.dstack([np.asarray(Image.fromarray(c[hip:ankle, :, k].astype('float32')).resize((W, ankle - hip - down), Image.LANCZOS)) for k in range(4)])
            legs[..., :3] = legs[..., :3] / np.maximum(legs[..., 3:], 1) * 255
            canvas = np.vstack([np.zeros((down, W, 4), 'uint8'), canvas[:hip], np.clip(legs, 0, 255).astype('uint8'), canvas[ankle:]])
    file = f'{name}-{f["frame"]}.webp'
    Image.fromarray(canvas).save(f'{out}/{file}', quality=88, method=6)
    height = f['figure'].shape[0] * f['factor']
    head_y = -height + f['y'] + hh / 2
    meta.append({'frame': f['frame'], 'file': file, 'sourceDensity': round(1 / f['factor'], 2), 'alike': round(float(f['alike']), 3), 'height': round(height, 1), 'headY': round(head_y, 1)})
    print(f'{f["frame"]:>5} {height:>6.1f} {f["alike"]:>6.3f} {f["x"] + hw / 2:>7.1f} {head_y:>7.1f}  {shift.round(1)}')

# Feet: where the sole on the floor really is, against where the walk needs it.
if 'stride' in plan:
    count, half = plan['count'], plan['count'] // 2
    feet = []
    for m in meta:
        alpha = np.asarray(Image.open(f'{out}/{m["file"]}'))[..., 3]
        floor = round(-TOP * density)
        touching = (alpha[floor - round(5 * density):floor] > 128).any(axis=0)
        shapes, number = ndimage.label(ndimage.binary_closing(touching, iterations=round(8 * density)))
        soles = [(np.where(shapes == s)[0].min() / density + LEFT, np.where(shapes == s)[0].max() / density + LEFT) for s in range(1, number + 1)]
        m['soles'] = [[round(float(a), 1), round(float(b), 1)] for a, b in soles]
        # From the second frame after touching down until the heel lifts, one foot stands flat.
        k = (m['frame'] - 1) % half
        if .1 < k / count < plan['planted'] - .12 and soles:
            feet.append((k, (m['frame'] - 1) // half, max(soles, key=lambda s: s[1] - s[0])))
    for side in (0, 1):
        ks, xs = zip(*[(k, (s[0] + s[1]) / 2) for k, which, s in feet if which == side])
        slope, start = np.polyfit(ks, xs, 1)
        off = np.array(xs) - (start + slope * np.array(ks))
        print(f'{"near" if side == 0 else "far"} foot moves back {-slope:.1f} px a frame, so the stride is {-slope * count:.0f}; off that line by {np.abs(off).max():.1f} px at most; positions {[round(float(x)) for x in xs]}')
json.dump(meta, open(f'{out}/{name}.json', 'w'), indent=1)
