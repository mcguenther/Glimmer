"""Lay finished frames out as a sheet for repainting: `python3 contact.py <frame-%d.webp> <1,2,...> <out.png> [rows]` (Pillow, numpy).

Cells of 384 × 512, four in a row, floor at 462, figure 444 px tall. `rows` as "152:147,258:240" moves heights of a cell to others,
with everything between them stretched, so that hem and collar sit where the finished sheet has them.
"""
import sys

import numpy as np
from PIL import Image

pattern, frames, out, *rest = sys.argv[1:]
frames = [int(f) for f in frames.split(',')]
points = [(0, 0), (18, 18), *[tuple(map(int, p.split(':'))) for p in (rest[0].split(',') if rest else [])], (462, 462), (512, 512)]
SCALE = 444 / 420
sheet = Image.new('RGB', (1536, 512 * -(-len(frames) // 4)), (255, 0, 255))
for i, frame in enumerate(frames):
    figure = Image.open(pattern % frame).convert('RGBA')
    figure = figure.resize((round(256 * SCALE), round(436 * SCALE)), Image.LANCZOS)
    cell = Image.new('RGB', (384, 512), (255, 0, 255))
    cell.paste(figure, (round(201 - 128 * SCALE), round(462 - 432 * SCALE)), figure)
    pixels = np.asarray(cell).astype(float)
    source = np.interp(np.arange(512), [p[1] for p in points], [p[0] for p in points])
    low = np.floor(source).astype(int).clip(0, 510)
    share = (source - low)[:, None, None]
    sheet.paste(Image.fromarray((pixels[low] * (1 - share) + pixels[low + 1] * share).round().astype('uint8')), (i % 4 * 384, i // 4 * 512))
sheet.save(out)
