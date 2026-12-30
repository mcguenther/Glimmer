"""Cut the pieces of a paper puppet from one painted picture (needs Pillow, numpy and scipy).

Usage: python3 parts.py <picture.png> <output folder> <plan.json> [density]
Plan: {"head": {"box": [left, top, right, bottom], "keep": [[x, y], ...], "scale": [x, y], "pivot": [x, y]}, ...} in pixels of
the picture; `keep` is an outline and leaves out painted joint knobs. Prints the entries for `joints` in `figure.json`.
"""
import json
import sys

import numpy as np
from PIL import Image, ImageDraw, ImageFilter

from cutting import cut, resized

file, out, plan_file, *rest = sys.argv[1:]
density = float(rest[0]) if rest else 2
picture = Image.open(file).convert('RGB')
joints = {}
for name, part in json.load(open(plan_file)).items():
    left, top, right, bottom = part['box']
    rgba = cut(picture.crop((left, top, right, bottom)))
    if 'keep' in part:
        mask = Image.new('L', (right - left, bottom - top))
        ImageDraw.Draw(mask).polygon([(x - left, y - top) for x, y in part['keep']], fill=255)
        rgba[..., 3] = np.minimum(rgba[..., 3], np.asarray(mask.filter(ImageFilter.GaussianBlur(.8))))
    sx, sy = part['scale']
    size = [round((right - left) * sx, 1), round((bottom - top) * sy, 1)]
    piece = Image.fromarray(resized(rgba, sx * density)).resize((round(size[0] * density), round(size[1] * density)), Image.LANCZOS)
    piece.save(f'{out}/{name}.webp', quality=90, method=6)
    joints[name] = {'file': f'parts/{name}.webp', 'size': size, 'pivot': [round((part['pivot'][0] - left) * sx, 1), round((part['pivot'][1] - top) * sy, 1)]}
print(json.dumps(joints))
