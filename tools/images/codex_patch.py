"""Cut one changed object out of a full-picture edit and measure how well it fits the original (see codex.md).

Usage: python tools/images/codex_patch.py <original.png> <edit.png> <output-folder> "x,y x,y x,y ..."
The outline is in pixels of the original and runs just outside the object's frame. Needs Pillow and numpy.
Writes patch.png (transparent cut-out), patched.png (original with the patch) and compare.png (original, edit, patched).
"""
import os
import sys

import numpy as np
from PIL import Image, ImageDraw, ImageFilter


def difference(a, b, blur=0):
    a, b = (np.asarray(i.filter(ImageFilter.GaussianBlur(blur)) if blur else i, float) for i in (a, b))
    return np.abs(a - b).max(2)


def fit(edit, original):
    """The edit at the size of the original: scaled, or for one lost column moved left or right, whichever differs least."""
    if edit.size == original.size:
        return edit, 'same size'
    options = [(edit.resize(original.size, Image.LANCZOS), 'scaled')]
    if edit.size == (original.width - 1, original.height):
        for x in (0, 1):
            moved = original.copy()
            moved.paste(edit, (x, 0))
            options.append((moved, f'placed at x {x}'))
    return min(options, key=lambda option: difference(option[0], original).mean())


original, edit = (Image.open(path).convert('RGB') for path in sys.argv[1:3])
folder, outline = sys.argv[3], [tuple(map(int, point.split(','))) for point in sys.argv[4].split()]
os.makedirs(folder, exist_ok=True)
size = edit.size
edit, how = fit(edit, original)
mask = Image.new('L', original.size, 0)
ImageDraw.Draw(mask).polygon(outline, fill=255)
mask = mask.filter(ImageFilter.GaussianBlur(3))
alpha = np.asarray(mask)
seam, outside = (alpha > 10) & (alpha < 245), np.asarray(mask.filter(ImageFilter.MaxFilter(15))) == 0
raw, soft = difference(edit, original), difference(edit, original, 3)
print(f'edit {size[0]}x{size[1]}, {how}')
print(f'seam: mean {raw[seam].mean():.1f}, 95th percentile {np.percentile(raw[seam], 95):.0f}')
y, x = np.unravel_index((soft * outside).argmax(), soft.shape)
print(f'outside: mean {raw[outside].mean():.1f}, {(soft * outside > 25).sum()} px clearly changed, strongest at {x},{y}')
left, top, right, bottom = box = mask.point(lambda value: 255 if value else 0).getbbox()
print(f'patch box {left},{top} - {right},{bottom}')

patched = Image.composite(edit, original, mask)
patched.save(os.path.join(folder, 'patched.png'))
cut = edit.convert('RGBA')
cut.putalpha(mask)
cut.crop(box).save(os.path.join(folder, 'patch.png'))
around = (max(0, left - 90), max(0, top - 60), min(original.width, right + 90), min(original.height, bottom + 60))
width, height = around[2] - around[0], around[3] - around[1]
compare = Image.new('RGB', (width * 3 + 20, height))
for index, picture in enumerate((original, edit, patched)):
    compare.paste(picture.crop(around), (index * (width + 10), 0))
compare.save(os.path.join(folder, 'compare.png'))
