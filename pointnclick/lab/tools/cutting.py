"""Shared by align.py and parts.py: cut a painted shape from its magenta ground and change its size cleanly."""
import numpy as np
from PIL import Image
from scipy import ndimage


def cut(picture, every_shape=False):
    """RGBA from a magenta ground, as tools/images/codex_cutout.py does it. Keeps the largest shape, or all of them."""
    a = np.asarray(picture.convert('RGB')).astype(float)
    spill = np.clip(np.minimum(a[..., 0], a[..., 2]) - a[..., 1], 0, 255)
    full = np.percentile(spill, 99)
    alpha = np.clip(1 - (spill - 18) / (full * .82 - 18), 0, 1)
    rgb = np.clip((a - (1 - alpha[..., None]) * [255, 0, 255]) / np.maximum(alpha, .05)[..., None], 0, 255)
    extra = np.clip(np.minimum(rgb[..., 0], rgb[..., 2]) - rgb[..., 1] - 10, 0, 255)
    near = ndimage.maximum_filter(alpha < .98, 9)
    for c in (0, 2):
        rgb[..., c] -= extra * near
    alpha = np.minimum(alpha, ndimage.gaussian_filter(ndimage.minimum_filter(alpha, 3), .7))
    shapes, number = ndimage.label(alpha > .1)
    if number > 1 and not every_shape:
        largest = 1 + np.argmax(ndimage.sum(alpha > .1, shapes, range(1, number + 1)))
        alpha = np.where((shapes == largest) | (shapes == 0), alpha, 0)
    return np.dstack([rgb, alpha * 255]).astype('uint8')


def box_of(rgba):
    rows, columns = np.where(rgba[..., 3] > 128)
    return columns.min(), rows.min(), columns.max() + 1, rows.max() + 1


def resized(rgba, factor):
    # Colours weighted by alpha, or the magenta would come back at the edges.
    f = rgba.astype(float)
    f[..., :3] *= f[..., 3:] / 255
    size = max(1, round(f.shape[1] * factor)), max(1, round(f.shape[0] * factor))
    planes = [np.asarray(Image.fromarray(f[..., c].astype('float32')).resize(size, Image.LANCZOS)) for c in range(4)]
    f = np.dstack(planes)
    f[..., :3] = f[..., :3] / np.maximum(f[..., 3:], 1) * 255
    return np.clip(f, 0, 255).astype('uint8')
