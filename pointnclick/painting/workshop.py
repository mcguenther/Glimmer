"""The workshop for figures in pieces: cut painted sheets, lay the pieces out and join them (needs Pillow, numpy and scipy).

Everything is laid out in the figure's own pixels: origin between the feet, up is negative, 420 tall. At a joint the
lower piece ends round and with its outline; the upper one lies on top and ends round without, so no line crosses.
`mika.py` shows how to use it.
"""
import json
import sys
from pathlib import Path

import numpy as np
from PIL import Image
from scipy import ndimage

kit = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(kit / 'lab/tools'))
from cutting import cut  # noqa: E402


class Workshop:
    """Sheets lie in `assets-src/pointnclick/raw/<sheets>/`, the figure goes to `figures/<figure>/`. `room` is left, top, width, height."""

    def __init__(self, figure, sheets=None, room=(-130, -450, 260, 480), density=2.6, line=2, dark=(74, 24, 8)):
        self.sheets = kit.parent / 'assets-src/pointnclick/raw' / (sheets or figure)
        self.out = kit / 'figures' / figure
        self.left, self.top, width, height = room
        self.density, self.line, self.dark = density, line, dark
        self.size = round(width * density), round(height * density)
        self.xs, self.ys = np.meshgrid((np.arange(self.size[0]) + .5) / density + self.left, (np.arange(self.size[1]) + .5) / density + self.top)
        self.sources, self.joints = {}, {}

    def source(self, sheet, box):
        """Colours weighted by alpha, or the magenta would come back at the edges."""
        if (sheet, box) not in self.sources:
            rgba = cut(Image.open(self.sheets / f'{sheet}.png').convert('RGB').crop(box), every_shape=True).astype(float)
            # Nothing in our figures is pink: what is, is ground shining through a narrow gap.
            pink = (rgba[..., 2] > rgba[..., 1]) & (rgba[..., 0] > rgba[..., 2])
            rgba[..., 2] = np.where(pink, rgba[..., 1], rgba[..., 2])
            rgba[..., :3] *= rgba[..., 3:] / 255
            self.sources[sheet, box] = rgba
        return self.sources[sheet, box]

    def paint(self, sheet, box, pin, at, scale, angle=0, flip=False, keep=None):
        """The part of a sheet inside `box`, with its pixel `pin` at `at`. `scale` may differ across and along; `keep` is a mask by pixels."""
        rgba = self.source(sheet, box)
        if keep:
            rows, columns = np.mgrid[0:rgba.shape[0], 0:rgba.shape[1]]
            rgba = rgba * ndimage.gaussian_filter(keep(columns + box[0], rows + box[1]).astype(float), .8)[..., None]
        across, along = scale if isinstance(scale, tuple) else (scale, scale)
        a = np.radians(angle)
        dx, dy = self.xs - at[0], self.ys - at[1]
        u = (dx * np.cos(a) + dy * np.sin(a)) * (-1 if flip else 1) / across + pin[0] - box[0]
        v = (-dx * np.sin(a) + dy * np.cos(a)) / along + pin[1] - box[1]
        # Blurred first, so that making it smaller leaves no jagged edges.
        soft = [max(0, .42 * (1 / (s * self.density) - 1)) for s in (along, across)]
        planes = [ndimage.map_coordinates(ndimage.gaussian_filter(rgba[..., c], soft), [v - .5, u - .5], order=1, cval=0) for c in range(4)]
        return np.dstack(planes)

    def over(self, *layers):
        """From back to front."""
        result = np.zeros((self.size[1], self.size[0], 4))
        for layer in layers:
            result = layer + result * (1 - layer[..., 3:] / 255)
        return result

    def end(self, layer, at, towards, radius, outlined):
        """Cut a tube at the joint `at`. The rest lies in the direction `towards` (degrees, 0 is down, clockwise like the pieces); the end is round."""
        ramp = lambda distance: np.clip(distance * self.density + .5, 0, 1)
        a = np.radians(towards)
        along = -(self.xs - at[0]) * np.sin(a) + (self.ys - at[1]) * np.cos(a)
        distance = np.hypot(self.xs - at[0], self.ys - at[1])
        disc = ramp((radius if outlined else radius - self.line) - distance)
        result = layer * np.maximum(ramp(along), disc)[..., None]
        if outlined:
            ring = ramp(distance - radius + self.line) * disc * ramp(-along) * layer[..., 3] / 255
            result = result * (1 - ring[..., None]) + np.array([*self.dark, 255.]) * ring[..., None] * (result[..., 3:] / 255)
        return result

    def save(self, name, layer, at):
        """One piece as a picture; `at` is where its joint lies."""
        rows, columns = np.where(layer[..., 3] > 2)
        left, top = max(0, columns.min() - 1), max(0, rows.min() - 1)
        right, bottom = min(self.size[0], columns.max() + 2), min(self.size[1], rows.max() + 2)
        piece = layer[top:bottom, left:right].copy()
        piece[..., :3] = piece[..., :3] / np.maximum(piece[..., 3:], 1) * 255
        (self.out / 'parts').mkdir(parents=True, exist_ok=True)
        Image.fromarray(np.clip(piece, 0, 255).round().astype('uint8')).save(self.out / f'parts/{name}.webp', quality=88, method=6)
        self.joints[name] = {
            'file': f'parts/{name}.webp', 'size': [round((right - left) / self.density, 2), round((bottom - top) / self.density, 2)],
            'pivot': [round(at[0] - self.left - left / self.density, 2), round(at[1] - self.top - top / self.density, 2)],
        }

    def write(self, views, **more):
        """`figure.json`, with whatever else belongs in it."""
        figure = {'id': self.out.name, **more, 'height': 420, 'joints': self.joints, 'views': views}
        (self.out / 'figure.json').write_text(json.dumps(figure, indent=1, ensure_ascii=False) + '\n')
        print(self.out.name, len(self.joints), 'pieces,', sum(f.stat().st_size for f in (self.out / 'parts').glob('*.webp')) // 1024, 'kB')
