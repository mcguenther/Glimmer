"""Look closely at a painted picture: read coordinates off a grid, or find where an edit changed it (see codex.md).

  python tools/images/measure.py grid <picture> <out.png> x0,y0,x1,y1 ["x,y x,y ..."]
      enlarges one part with a pixel grid for tracing outlines; an outline given as well is drawn on top
  python tools/images/measure.py changes <original.png> <edit.png>
      lists the regions that clearly differ, largest first, and says whether the picture has slipped

Needs Pillow and numpy.
"""
import sys

import numpy as np
from PIL import Image, ImageDraw, ImageFilter


def grid(picture, out, box, outline=''):
    x0, y0, x1, y1 = (int(v) for v in box.split(','))
    scale = min(12, 1600 / (x1 - x0), 1600 / (y1 - y0))
    step = 5 if scale >= 6 else 20
    size = round((x1 - x0) * scale), round((y1 - y0) * scale)
    image = Image.open(picture).convert('RGB').crop((x0, y0, x1, y1)).resize(size, Image.LANCZOS).convert('RGBA')
    lines = Image.new('RGBA', size)
    draw = ImageDraw.Draw(lines)
    for axis, (start, end) in enumerate(((x0, x1), (y0, y1))):
        for value in range((start // step + 1) * step, end, step):
            at, strong = (value - start) * scale, value % (step * 2) == 0
            draw.line([(at, 0), (at, size[1])] if axis == 0 else [(0, at), (size[0], at)],
                      fill=(255, 255, 255, 110) if strong else (0, 0, 0, 60))
            if strong:
                draw.text((at + 2, 0) if axis == 0 else (2, at), str(value), fill='white')
    line = [((float(x) + .5 - x0) * scale, (float(y) + .5 - y0) * scale) for x, y in (p.split(',') for p in outline.split())]
    if line:
        draw.line(line + line[:1], fill='cyan', width=2)
    Image.alpha_composite(image, lines).convert('RGB').save(out)


def changes(original, edit, limit=40, cell=8):
    a, b = (Image.open(p).convert('RGB') for p in (original, edit))
    print('sizes', a.size, b.size)
    if a.size != b.size:
        b = b.resize(a.size, Image.LANCZOS)
    x, y = (np.asarray(i.filter(ImageFilter.GaussianBlur(2)), float) for i in (a, b))
    d = np.abs(x - y).max(2)
    print('mean difference', round(float(d.mean()), 1))

    # does the whole picture sit where it was? best offset of the brightness in each of twelve tiles
    x, y = (np.asarray(i.convert('L').filter(ImageFilter.GaussianBlur(1)), float) for i in (a, b))
    w, h = a.size
    slips = []
    for ty in range(3):
        for tx in range(4):
            l, t, r, u = tx * w // 4 + 8, ty * h // 3 + 8, (tx + 1) * w // 4 - 8, (ty + 1) * h // 3 - 8
            slips.append(min((np.median(np.abs(x[t:u, l:r] - y[t + dy:u + dy, l + dx:r + dx])), abs(dx) + abs(dy), dx, dy)
                             for dx in range(-3, 4) for dy in range(-3, 4))[2:])
    print('slipped by (x, y) in 4 x 3 tiles:', *slips)

    # neighbouring cells with changed pixels form one region
    ys, xs = np.nonzero(d > limit)
    counts = np.zeros((h // cell + 1, w // cell + 1), int)
    np.add.at(counts, (ys // cell, xs // cell), 1)
    open_cells = {(int(r), int(c)) for r, c in zip(*np.nonzero(counts > 3))}
    regions = []
    while open_cells:
        stack, region = [open_cells.pop()], []
        while stack:
            r, c = stack.pop()
            region.append((r, c))
            near = {(r + i, c + j) for i in (-1, 0, 1) for j in (-1, 0, 1)} & open_cells
            open_cells -= near
            stack.extend(near)
        rows, cols = zip(*region)
        regions.append((sum(counts[r, c] for r, c in region), min(cols) * cell, min(rows) * cell, (max(cols) + 1) * cell, (max(rows) + 1) * cell))
    for region in sorted(regions, reverse=True):
        if region[0] >= 60:
            print('%7d px  %d,%d - %d,%d' % region)


if __name__ == '__main__':
    commands = {'grid': (grid, (3, 4)), 'changes': (changes, (2,))}
    run, counts = commands.get(sys.argv[1] if len(sys.argv) > 1 else '', (None, ()))
    if not run or len(sys.argv) - 2 not in counts:
        sys.exit(__doc__)
    run(*sys.argv[2:])
