"""Cut a painted figure from its flat key colour and split it into moving parts (see codex.md).

Usage: python tools/images/codex_cutout.py <picture.png> <green|magenta> <output-folder> <name> ["part:x,y x,y ..." ...]
Outlines are in pixels of the picture. Shapes of a part are joined with |, a circle is c=x,y,radius, and a shape with !
belongs to the part and also stays in the body (joints). Writes <name>-<part>.webp and, for the rest, <name>-body.webp,
all at the size of the picture. Needs Pillow and numpy.
"""
import sys

import numpy as np
from PIL import Image, ImageDraw, ImageFilter

src, key, out, name, *parts = sys.argv[1:]
a = np.asarray(Image.open(src).convert('RGB')).astype(float)
r, g, b = a[..., 0], a[..., 1], a[..., 2]
# How much key colour a pixel holds: the surplus of the key channel(s) over the rest.
spill = np.clip(g - np.maximum(r, b), 0, 255) if key == 'green' else np.clip(np.minimum(r, b) - g, 0, 255)
full = np.percentile(spill, 99)
alpha = np.clip(1 - (spill - 18) / (full * .82 - 18), 0, 1)
safe = np.maximum(alpha, .05)[..., None]
bg = np.array([0, 255, 0] if key == 'green' else [255, 0, 255], float)
rgb = np.clip((a - (1 - alpha[..., None]) * bg) / safe, 0, 255)
if key == 'green':
    rgb[..., 1] = np.minimum(rgb[..., 1], np.maximum(rgb[..., 0], rgb[..., 2]) + 6)
else:
    extra = np.clip(np.minimum(rgb[..., 0], rgb[..., 2]) - rgb[..., 1] - 10, 0, 255)
    near = np.asarray(Image.fromarray(((alpha < .98) * 255).astype('uint8')).filter(ImageFilter.MaxFilter(9))) > 0
    for c in (0, 2):
        rgb[..., c] -= extra * near
mask = Image.fromarray((alpha * 255).astype('uint8')).filter(ImageFilter.MinFilter(3)).filter(ImageFilter.GaussianBlur(.7))
alpha = np.minimum(alpha * 255, np.asarray(mask, float))
figure = Image.fromarray(np.dstack([rgb, alpha]).astype('uint8'))
print(figure.size, 'box', figure.getbbox(), 'half transparent', round(((alpha > 5) & (alpha < 250)).mean() * 100, 2), '%')

def shape(draw, text, grow=0, fill=255):
    """One shape: a polygon, or a circle written as c=x,y,radius."""
    if text.startswith('c='):
        x, y, radius = map(float, text[2:].split(','))
        draw.ellipse([x - radius - grow, y - radius - grow, x + radius + grow, y + radius + grow], fill=fill)
    else:
        draw.polygon([tuple(map(int, p.split(','))) for p in text.split()], fill=fill)


rest = Image.new('L', figure.size, 255)
for part in parts:
    label, outlines = part.split(':')
    m, gone = Image.new('L', figure.size, 0), Image.new('L', figure.size, 0)
    for s in outlines.split('|'):
        shape(ImageDraw.Draw(m), s.strip('!'))
        if not s.startswith('!'):
            shape(ImageDraw.Draw(gone), s, 7)
    for s in outlines.split('|'):
        if s.startswith('!'):
            shape(ImageDraw.Draw(gone), s[1:], 1, 0)
    soft = np.asarray(m.filter(ImageFilter.GaussianBlur(.8)), float)
    rest = Image.fromarray(np.minimum(np.asarray(rest), 255 - np.asarray(gone.filter(ImageFilter.GaussianBlur(.8)))))
    piece = figure.copy()
    piece.putalpha(Image.fromarray((np.asarray(figure)[..., 3].astype(float) * soft / 255).astype('uint8')))
    piece.save(f'{out}/{name}-{label}.webp', quality=88)
figure.putalpha(Image.fromarray((np.asarray(figure)[..., 3].astype(float) * np.asarray(rest) / 255).astype('uint8')))
figure.save(f'{out}/{name}-body.webp', quality=88)
