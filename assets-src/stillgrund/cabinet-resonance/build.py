"""Rebuild the Cabinet after the resonance from its two Codex pictures (see ../cabinet-resonance.md). Makes no Codex call.

Usage, from the repository root: python assets-src/stillgrund/cabinet-resonance/build.py <work folder outside the repository>
Needs Pillow and numpy. Writes tools/playtest-p1/cabinet/resonance.webp and, in the work folder, the input crop that
was sent to Codex, review pictures, and patches and masks for the five painted extras (not used by the game yet).
"""
import hashlib
import json
import os
import sys

import numpy as np
from PIL import Image, ImageDraw, ImageFilter

HERE = os.path.dirname(os.path.abspath(__file__))
ROOM = 'public/missions/small-misunderstanding/rooms/cabinet'
LAYER = 'tools/playtest-p1/cabinet/resonance.webp'
GROW = 8  # scene pixels the layer keeps clear around every target of the second search


def difference(a, b, blur=0):
    a, b = (np.asarray(i.filter(ImageFilter.GaussianBlur(blur)) if blur else i, float) for i in (a, b))
    return np.abs(a - b).max(2)


def fit(edit, original):
    """As in codex_patch.py: scaled, or for one lost column placed left or right, whichever differs least."""
    if edit.size == original.size:
        return edit
    options = [edit.resize(original.size, Image.LANCZOS)]
    if edit.size == (original.width - 1, original.height):
        for x in (0, 1):
            moved = original.copy()
            moved.paste(edit, (x, 0))
            options.append(moved)
    return min(options, key=lambda option: difference(option, original).mean())


def polygon(size, points, blur=3):
    mask = Image.new('L', size, 0)
    ImageDraw.Draw(mask).polygon([tuple(p) for p in points], fill=255)
    return mask.filter(ImageFilter.GaussianBlur(blur)) if blur else mask


def save(picture, name):
    picture.save(os.path.join(work, name))


work = sys.argv[1]
os.makedirs(work, exist_ok=True)
spec = json.load(open(os.path.join(HERE, 'outlines.json'), encoding='utf-8'))
fixture = json.load(open('tools/playtest-p1/fixture.json', encoding='utf-8'))['rooms']['cabinet']
first, targets = fixture['items'], fixture['laterSearches'][0]['items']
room = {item['id']: item for item in json.load(open(f'{ROOM}/room.json', encoding='utf-8'))['items']}
X0, Y0, X1, Y1 = spec['crop']
size = tuple(spec['size'])
scale = size[0] / (X1 - X0)


def patch(item_id):
    x0, y0, x1, y1 = room[item_id]['patch']
    return Image.open(f'{ROOM}/items/{item_id}/patch.webp').convert('RGBA').resize((x1 - x0, y1 - y0)), (x0, y0)


def with_patches(picture, ids):
    picture = picture.copy()
    for item_id in ids:
        picture.alpha_composite(*patch(item_id))
    return picture


def mask_of(item_id):
    return Image.open(f'{ROOM}/items/{item_id}/mask.png').convert('L').resize(scene.size)


# 1. What the player sees on returning: the first search is complete, the five targets are in their painted places.
scene = Image.open(f'{ROOM}/scene.webp').convert('RGBA')
base = with_patches(scene, first)
crop = base.convert('RGB').crop((X0, Y0, X1, Y1)).resize(size, Image.LANCZOS)
save(crop, 'input-crop.png')
digest = hashlib.sha256(open(os.path.join(work, 'input-crop.png'), 'rb').read()).hexdigest()
print('input crop', 'matches the one sent to Codex' if digest == spec['inputSha256'] else f'DIFFERS ({digest})')

# 2. The changed region, cut along the outline, never over a target of the second search.
changed = fit(Image.open(os.path.join(HERE, 'call-1-changed.png')).convert('RGB'), crop)
footprint = Image.new('L', scene.size, 0)
for item_id in targets:
    picture, at = patch(item_id)
    footprint.paste(255, at, picture.split()[3].point(lambda v: 255 if v else 0))
keep_clear = footprint.filter(ImageFilter.MaxFilter(2 * GROW + 1)).crop((X0, Y0, X1, Y1)).resize(size, Image.BILINEAR)
alpha = np.asarray(polygon(size, spec['change']), float) * (1 - np.asarray(keep_clear.filter(ImageFilter.GaussianBlur(3)), float) / 255)
alpha = np.where(np.asarray(keep_clear) > 0, 0, alpha)
mask = Image.fromarray(alpha.round().astype(np.uint8))
seam = (alpha > 10) & (alpha < 245)
raw = difference(changed, crop)
print(f'change: seam mean {raw[seam].mean():.1f}, 95th percentile {np.percentile(raw[seam], 95):.0f} (crop pixels)')
cut = changed.convert('RGBA')
cut.putalpha(mask)
small = cut.convert('RGBa').resize((X1 - X0, Y1 - Y0), Image.LANCZOS).convert('RGBA')
layer = Image.new('RGBA', scene.size, (0, 0, 0, 0))
layer.paste(small, (X0, Y0))
os.makedirs(os.path.dirname(LAYER), exist_ok=True)
layer.save(LAYER, 'WEBP', quality=90, method=6)
shipped = Image.open(LAYER).convert('RGBA')
covered = np.asarray(shipped.split()[3])[np.asarray(footprint) > 0]
print(f'{LAYER}: {os.path.getsize(LAYER) // 1024} kB, layer alpha over targets: max {covered.max()}')
for item_id in targets:
    over = np.asarray(shipped.split()[3])[np.asarray(mask_of(item_id)) > 127]
    print(f'  {item_id}: layer alpha over its mask max {over.max()}')

# 3. Review pictures at the size of the small scene.
after = base.copy()
after.alpha_composite(shipped)
found = with_patches(base, targets)
found.alpha_composite(shipped)
marks = after.copy()
draw = ImageDraw.Draw(marks)
for item_id in targets:
    edge = mask_of(item_id).point(lambda v: 255 if v > 127 else 0)
    ring = edge.filter(ImageFilter.MaxFilter(9))
    outline = Image.fromarray(((np.asarray(ring) > 0) & (np.asarray(edge) == 0)).astype(np.uint8) * 255)
    marks.paste((255, 0, 255, 255), (0, 0), outline)
outline = Image.fromarray(((np.asarray(shipped.split()[3]) > 10) & (np.asarray(shipped.split()[3].filter(ImageFilter.MinFilter(5))) <= 10)).astype(np.uint8) * 255)
marks.paste((0, 255, 255, 255), (0, 0), outline)
half = (scene.width // 2, scene.height // 2)
for name, picture in (('before', base), ('after', after), ('after-found', found), ('after-marks', marks)):
    save(picture.convert('RGB').resize(half, Image.LANCZOS), f'{name}.png')
pair = Image.new('RGB', (half[0] * 2 + 16, half[1]))
pair.paste(base.convert('RGB').resize(half, Image.LANCZOS), (0, 0))
pair.paste(after.convert('RGB').resize(half, Image.LANCZOS), (half[0] + 16, 0))
save(pair, 'compare.png')

# 4. The five painted extras: patches from the picture without them, for a later search (not used by the game yet).
removed = fit(Image.open(os.path.join(HERE, 'call-2-removed.png')).convert('RGB'), changed)
soft = difference(changed, removed, 2)
removal_raw = difference(changed, removed)
print('extras (scene pixels):')
taken = np.zeros(soft.shape, bool)
for name, points in spec['extras'].items():
    area = np.asarray(polygon(size, points, 0)) > 0
    hit = Image.fromarray(((soft > 40) & area).astype(np.uint8) * 255).filter(ImageFilter.MaxFilter(11)).filter(ImageFilter.MinFilter(5))
    edge = np.asarray(hit.filter(ImageFilter.MaxFilter(11)).filter(ImageFilter.GaussianBlur(3)), float) * area
    left, top, right, bottom = Image.fromarray(edge.astype(np.uint8)).getbbox()
    folder = os.path.join(work, 'extras', name)
    os.makedirs(folder, exist_ok=True)
    piece = removed.convert('RGBA')
    piece.putalpha(Image.fromarray(edge.astype(np.uint8)))
    box = [round(X0 + left / scale), round(Y0 + top / scale), round(X0 + right / scale), round(Y0 + bottom / scale)]
    piece.crop((left, top, right, bottom)).convert('RGBa').resize((box[2] - box[0], box[3] - box[1]), Image.LANCZOS).convert('RGBA').save(os.path.join(folder, 'patch.png'))
    full = Image.new('L', scene.size, 0)
    full.paste(hit.crop((0, 0) + size).resize((X1 - X0, Y1 - Y0), Image.BILINEAR), (X0, Y0))
    full.resize((scene.width // 2, scene.height // 2), Image.BILINEAR).point(lambda v: 255 if v > 127 else 0).save(os.path.join(folder, 'mask.png'))
    band = (edge > 10) & (edge < 245)
    mx0, my0, mx1, my1 = full.getbbox()
    overlap = bool((taken & (np.asarray(hit) > 0)).any())
    taken |= np.asarray(hit) > 0
    inside_change = bool((alpha[np.asarray(hit) > 0] >= 245).all())
    print(f'  {name}: object {mx1 - mx0}x{my1 - my0}, patch box {box}, seam mean {removal_raw[band].mean():.1f}, '
          f'overlaps another extra: {overlap}, fully inside the layer: {inside_change}')
far = np.ones(soft.shape, bool)
for points in spec['extras'].values():
    far &= np.asarray(polygon(size, points, 0).filter(ImageFilter.MaxFilter(31))) == 0
print(f'removal: {(soft * far > 25).sum()} px clearly changed away from the five extras')
