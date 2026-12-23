"""Rebuild the painted Cabinet of the adventure preview from its Codex pictures (see ../cabinet-resonance.md).

Makes no Codex call. Usage, from the repository root:

    python assets-src/stillgrund/cabinet-resonance/build.py <work folder outside the repository>

Needs Pillow and numpy. Writes, in tools/playtest-p1/cabinet/:
  decor.webp       the recoloured decor, part of the room's background from the first visit on
  resonance.webp   the room after the resonance, while its search is open
  items.json and items/<id>/  targets painted by Codex: mask, patch, sprite and icon of each
and, in the work folder, the input crops sent to Codex (checked against their checksums) and review pictures.
The layers are pictures of the whole scene (2752x1536), transparent where nothing changed.
"""
import hashlib
import json
import os
import shutil
import sys

import numpy as np
from PIL import Image, ImageDraw, ImageFilter

HERE = os.path.dirname(os.path.abspath(__file__))
ROOM = 'public/missions/small-misunderstanding/rooms/cabinet'
OUT = 'tools/playtest-p1/cabinet'
GROW = 8  # scene pixels a layer keeps clear around every patch of the released room that can still change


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


def polygon(size, points, blur=0):
    mask = Image.new('L', size, 0)
    ImageDraw.Draw(mask).polygon([tuple(p) for p in points], fill=255)
    return mask.filter(ImageFilter.GaussianBlur(blur)) if blur else mask


def save(picture, name):
    path = os.path.join(work, name)
    os.makedirs(os.path.dirname(path), exist_ok=True)
    picture.save(path)
    return path


def checksum(path):
    return hashlib.sha256(open(path, 'rb').read()).hexdigest()


def source(name):
    return Image.open(os.path.join(HERE, name)).convert('RGB')


work = sys.argv[1]
os.makedirs(work, exist_ok=True)
spec = json.load(open(os.path.join(HERE, 'outlines.json'), encoding='utf-8'))
fixture = json.load(open('tools/playtest-p1/fixture.json', encoding='utf-8'))['rooms']['cabinet']
room = {item['id']: item for item in json.load(open(f'{ROOM}/room.json', encoding='utf-8'))['items']}
first = fixture['items']
second = fixture['laterSearches'][0]['items']
story = [item_id for item_id in second if item_id in room]
scene = Image.open(f'{ROOM}/scene.webp').convert('RGBA')
SIZE = tuple(spec['size'])
HALF = (scene.width // 2, scene.height // 2)
painted = {}  # targets cut from Codex pictures: id -> {bbox, patch, picture, mask}


def released_patch(item_id, exact=True):
    """A patch of the released room where the browser draws it: its box with both edges included.
    The first build (and the decor inputs sent to Codex) drew it one pixel smaller: exact=False."""
    x0, y0, x1, y1 = room[item_id]['patch']
    size = (x1 - x0 + 1, y1 - y0 + 1) if exact else (x1 - x0, y1 - y0)
    return Image.open(f'{ROOM}/items/{item_id}/patch.webp').convert('RGBA').resize(size), (x0, y0)


def patch_of(item_id, exact=True):
    if item_id in painted:
        return painted[item_id]['picture'], tuple(painted[item_id]['patch'][:2])
    return released_patch(item_id, exact)


def with_patches(picture, ids, exact=True):
    picture = picture.copy()
    for item_id in ids:
        picture.alpha_composite(*patch_of(item_id, exact))
    return picture


def footprint(ids, grow=GROW):
    """Where the patches of these targets can show, grown."""
    area = Image.new('L', scene.size, 0)
    for item_id in ids:
        picture, at = patch_of(item_id)
        area.paste(255, at, picture.split()[3].point(lambda v: 255 if v else 0))
    return area.filter(ImageFilter.MaxFilter(2 * grow + 1)) if grow else area


def mask_of(item_id):
    if item_id in painted:
        return painted[item_id]['mask']
    return Image.open(f'{ROOM}/items/{item_id}/mask.png').convert('L').resize(scene.size)


class Crop:
    """A part of the scene enlarged to the size Codex paints, and back."""

    def __init__(self, box):
        self.box = tuple(box)
        x0, y0, x1, y1 = self.box
        self.scale = SIZE[0] / (x1 - x0)

    def take(self, picture):
        return picture.convert('RGB').crop(self.box).resize(SIZE, Image.LANCZOS)

    def take_mask(self, mask):
        return mask.crop(self.box).resize(SIZE, Image.BILINEAR)

    def put(self, cut):
        """A transparent cut of crop size as a picture of the whole scene."""
        x0, y0, x1, y1 = self.box
        small = cut.convert('RGBa').resize((x1 - x0, y1 - y0), Image.LANCZOS).convert('RGBA')
        layer = Image.new('RGBA', scene.size, (0, 0, 0, 0))
        layer.paste(small, (x0, y0))
        return layer

    def put_mask(self, mask):
        x0, y0, x1, y1 = self.box
        full = Image.new('L', scene.size, 0)
        full.paste(mask.resize((x1 - x0, y1 - y0), Image.BILINEAR), (x0, y0))
        return full

    def scene_box(self, box):
        left, top, right, bottom = box
        x0, y0 = self.box[:2]
        return [round(x0 + left / self.scale), round(y0 + top / self.scale),
                min(scene.width - 1, round(x0 + right / self.scale)), min(scene.height - 1, round(y0 + bottom / self.scale))]


def send(crop, picture, name, expected):
    """The input crop exactly as it was sent to Codex."""
    path = save(crop.take(picture), name)
    digest = checksum(path)
    print(f'{name}:', 'matches the one sent to Codex' if digest == expected else f'DIFFERS ({digest})')
    return Image.open(path).convert('RGB')


def cut_layer(crop, edit, original, region, clear):
    """A soft cut of `edit` along `region` (crop pixels, 0-255), never over `clear` (scene mask); with its seam."""
    keep = crop.take_mask(clear)
    alpha = np.asarray(region, float) * (1 - np.asarray(keep.filter(ImageFilter.GaussianBlur(3)), float) / 255)
    alpha = np.where(np.asarray(keep) > 0, 0, alpha)
    band = (alpha > 10) & (alpha < 245)
    raw = difference(edit, original)[band]
    cut = edit.convert('RGBA')
    cut.putalpha(Image.fromarray(alpha.round().astype(np.uint8)))
    return crop.put(cut), (raw.mean(), np.percentile(raw, 95))


def ship(layer, name):
    path = os.path.join(OUT, name)
    layer.save(path, 'WEBP', quality=90, method=6)
    print(f'{path}: {os.path.getsize(path) // 1024} kB')
    return Image.open(path).convert('RGBA')


def cut_targets(crop, shown, removed, outlines):
    """Targets that Codex painted and then removed in one edit: mask, patch and sprite from the two pictures.

    The hit mask stays inside the target's outline, so no two targets share a pixel. The patch follows everything the
    removal changed around the target, because Codex also repaints a little of the surroundings (the inside of a
    drawer, a shadow): a patch cut at the outline would leave a visible step there. It keeps clear of the other
    targets, softly, so collecting one never takes part of another away."""
    soft = difference(shown, removed, 2)
    raw = difference(shown, removed)
    changed = (soft > 20)
    areas = {item_id: np.asarray(polygon(SIZE, points)) > 0 for item_id, points in outlines.items()}
    hits = {}
    for item_id, area in areas.items():
        hit = Image.fromarray((changed & area).astype(np.uint8) * 255).filter(ImageFilter.MaxFilter(15)).filter(ImageFilter.MinFilter(5))
        hits[item_id] = Image.fromarray(np.where(area, np.asarray(hit), 0).astype(np.uint8))  # never into a neighbour's outline
    region = Image.fromarray(changed.astype(np.uint8) * 255).filter(ImageFilter.MaxFilter(15))
    taken = np.zeros(soft.shape, bool)
    for item_id, area in areas.items():
        hit = hits[item_id]
        others = np.zeros(soft.shape, float)
        for other_id, other in hits.items():
            if other_id != item_id:
                others = np.maximum(others, np.asarray(other.filter(ImageFilter.MaxFilter(13)).filter(ImageFilter.GaussianBlur(4)), float))
        ys, xs = np.nonzero(area)
        near = np.zeros(soft.shape, bool)  # the changes that belong to this target: within 60 crop px of its outline
        near[max(ys.min() - 60, 0):ys.max() + 61, max(xs.min() - 60, 0):xs.max() + 61] = True
        own = Image.fromarray((np.asarray(region) > 0) & near & (others < 128)).convert('L').point(lambda v: 255 if v else 0)
        own = np.maximum(np.asarray(own), np.asarray(hit.filter(ImageFilter.MaxFilter(15))))
        edge = np.asarray(Image.fromarray(own).filter(ImageFilter.GaussianBlur(3)), float) * (1 - others / 255)
        edge = np.clip(edge, 0, 255)
        left, top, right, bottom = Image.fromarray(edge.astype(np.uint8)).getbbox()
        box = crop.scene_box((left, top, right, bottom))
        size = (box[2] - box[0] + 1, box[3] - box[1] + 1)
        piece = removed.convert('RGBA')
        piece.putalpha(Image.fromarray(edge.astype(np.uint8)))
        picture = piece.crop((left, top, right, bottom)).convert('RGBa').resize(size, Image.LANCZOS).convert('RGBA')
        mask = crop.put_mask(hit).point(lambda v: 255 if v > 127 else 0)
        mx0, my0, mx1, my1 = mask.getbbox()
        bbox = [mx0, my0, mx1 - 1, my1 - 1]
        object_only = Image.fromarray((changed & area).astype(np.uint8) * 255)
        ox0, oy0, ox1, oy1 = crop.put_mask(object_only).point(lambda v: 255 if v > 127 else 0).getbbox()
        band = (edge > 10) & (edge < 245)
        step = raw[(edge >= 245) & (np.asarray(Image.fromarray(edge.astype(np.uint8)).filter(ImageFilter.MinFilter(3))) < 245)]
        overlap = bool((taken & (np.asarray(hit) > 0)).any())
        taken |= np.asarray(hit) > 0
        painted[item_id] = {'bbox': bbox, 'patch': [box[0], box[1], box[2], box[3]], 'picture': picture, 'mask': mask,
                            'crop': crop, 'shown': shown, 'hit': hit}
        print(f'  {item_id}: object {ox1 - ox0}x{oy1 - oy0} (short side {min(ox1 - ox0, oy1 - oy0)}), mask {mx1 - mx0}x{my1 - my0}, '
              f'patch box {box}, seam mean {raw[band].mean():.1f}, hard edge {step.mean() if step.size else 0:.1f}, overlaps another: {overlap}')
    return taken


def write_media(item_id, layer_below):
    """mask.png (half size), patch.webp, sprite.webp (the bbox of the scene as it is shown) and icon.webp."""
    entry = painted[item_id]
    folder = os.path.join(OUT, 'items', item_id)
    os.makedirs(folder, exist_ok=True)
    entry['mask'].resize(HALF, Image.BILINEAR).point(lambda v: 255 if v > 127 else 0).save(os.path.join(folder, 'mask.png'))
    entry['picture'].save(os.path.join(folder, 'patch.webp'), 'WEBP', quality=90, method=6)
    x0, y0, x1, y1 = entry['bbox']
    shown = layer_below.crop((x0, y0, x1 + 1, y1 + 1))
    soft = entry['mask'].filter(ImageFilter.GaussianBlur(1)).crop((x0, y0, x1 + 1, y1 + 1))
    sprite = shown.copy()
    sprite.putalpha(soft)
    sprite.save(os.path.join(folder, 'sprite.webp'), 'WEBP', quality=90, method=6)
    icon = sprite.crop(sprite.split()[3].getbbox())
    icon.thumbnail((128, 128), Image.LANCZOS)
    icon.save(os.path.join(folder, 'icon.webp'), 'WEBP', quality=90, method=6)


# 1. Decor: the first visit (targets of the second search patched over) with its pale decor repainted. The layer
#    lies directly on the scene, below every patch, so it never covers a patch of the released room.
visit_sent = with_patches(scene, story, exact=False)
first_painted = [item_id for item_id in first if item_id in spec['decorTargets']]
clear = footprint([item_id for item_id in first + story if item_id not in first_painted])
decor = Image.new('RGBA', scene.size, (0, 0, 0, 0))
edits = {}
for name, part in spec['decor'].items():
    crop = Crop(part['crop'])
    original = send(crop, visit_sent, f'input-decor-{name}.png', part['inputSha256'])
    edit = fit(source(f'decor-{name}.png'), original)
    edits[name] = (crop, edit)
    changed = Image.fromarray(((difference(edit, original, 2) > part['threshold']) * 255).astype(np.uint8))
    changed = changed.filter(ImageFilter.MaxFilter(9)).filter(ImageFilter.MinFilter(9)).filter(ImageFilter.MaxFilter(2 * part['grow'] + 1))
    region = np.minimum(np.asarray(changed), np.asarray(polygon(SIZE, part['area'])))
    for target in part.get('targets', {}).values():  # a target painted again keeps the layer opaque around it
        region = np.maximum(region, np.asarray(polygon(SIZE, target)))
    region = Image.fromarray(region).filter(ImageFilter.GaussianBlur(part['blur']))
    layer, (mean, p95) = cut_layer(crop, edit, original, region, clear)
    print(f'decor {name}: seam mean {mean:.1f}, 95th percentile {p95:.0f} (crop pixels)')
    decor.alpha_composite(layer)
decor = ship(decor, 'decor.webp')
over = np.asarray(decor.split()[3])[np.asarray(footprint([i for i in first + story if i not in first_painted], 0)) > 0]
print(f'decor alpha over the released patches that can still show: max {over.max()}')

# Targets of the first search inside the repainted decor: patches from a second picture without them.
print('first search targets painted again (scene pixels):')
for name, part in spec['decor'].items():
    if part.get('targets'):
        crop, edit = edits[name]
        cut_targets(crop, edit, fit(source(f'decor-{name}-without-{"-".join(part["targets"])}.png'), edit), part['targets'])

base = scene.copy()
base.alpha_composite(decor)
for item_id in first_painted:
    write_media(item_id, base)
visit = with_patches(base, story)
returning = with_patches(base, first)

# 2. The room after the resonance, painted on the room as the player finds it on returning.
change = spec['change']
crop = Crop(change['crop'])
original = send(crop, returning, 'input-change.png', change['inputSha256'])
layers = [('decor', decor)]
if os.path.exists(os.path.join(HERE, 'changed.png')):
    edit = fit(source('changed.png'), original)
    region = polygon(SIZE, change['outline'], 3)
    layer, (mean, p95) = cut_layer(crop, edit, original, region, footprint(story))
    print(f'change: seam mean {mean:.1f}, 95th percentile {p95:.0f} (crop pixels)')
    resonance = ship(layer, 'resonance.webp')
    covered = np.asarray(resonance.split()[3])[np.asarray(footprint(story, 0)) > 0]
    print(f'resonance alpha over the patches of the story targets: max {covered.max()}')
    layers.append(('resonance', resonance))
    if os.path.exists(os.path.join(HERE, 'changed-without-targets.png')):
        print('targets painted into the change (scene pixels):')
        removed = fit(source('changed-without-targets.png'), edit)
        taken = cut_targets(crop, edit, removed, change['targets'])
        far = np.ones(SIZE[::-1], bool)
        for points in change['targets'].values():
            far &= np.asarray(polygon(SIZE, points).filter(ImageFilter.MaxFilter(31))) == 0
        print(f'removal: {(difference(edit, removed, 2) * far > 25).sum()} px clearly changed away from the targets')
        changed_room = returning.copy()
        changed_room.alpha_composite(resonance)
        for item_id in change['targets']:
            write_media(item_id, changed_room)

# 3. The preview's item data, from the outlines and the cut targets.
names = spec['names']
items = []
for item_id, entry in painted.items():
    data = {'id': item_id, 'bbox': entry['bbox'], 'patch': entry['patch']}
    if item_id not in room:
        data.update({'name': names[item_id], 'sign': True})
    items.append(data)
note = ('Made by assets-src/stillgrund/cabinet-resonance/build.py (see cabinet-resonance.md): targets with pictures of the '
        'preview\'s own. An entry with a name is new; `sign` means it is painted into the change of the room and shows with it.')
with open(os.path.join(OUT, 'items.json'), 'w', encoding='utf-8', newline='\n') as file:
    file.write('{\n  "note": ' + json.dumps(note) + ',\n  "items": [\n' +
               ',\n'.join('    ' + json.dumps(item, ensure_ascii=False) for item in items) + '\n  ]\n}\n')
for folder in os.listdir(os.path.join(OUT, 'items')):
    if folder not in painted:
        shutil.rmtree(os.path.join(OUT, 'items', folder))

# 4. Review pictures at half size.
def marked(picture, ids, colour):
    picture = picture.copy()
    for item_id in ids:
        edge = mask_of(item_id).point(lambda v: 255 if v > 127 else 0)
        ring = Image.fromarray(((np.asarray(edge.filter(ImageFilter.MaxFilter(9))) > 0) & (np.asarray(edge) == 0)).astype(np.uint8) * 255)
        picture.paste(colour, (0, 0), ring)
    return picture


reviews = [('1-first-visit-before', with_patches(scene, story)), ('2-first-visit-after', visit),
           ('3-first-visit-marked', marked(visit, first, (255, 0, 255, 255))),
           ('4-first-search-found', returning)]
if len(layers) > 1:
    after = returning.copy()
    after.alpha_composite(layers[1][1])
    found = with_patches(returning, story)
    found.alpha_composite(layers[1][1])
    found = with_patches(found, list(change['targets']))
    tidied = with_patches(returning, story)
    reviews += [('5-changed', after), ('6-changed-marked', marked(after, story + list(change['targets']), (255, 0, 255, 255))),
                ('7-changed-all-found', found), ('8-after-the-search', tidied)]
for name, picture in reviews:
    save(picture.convert('RGB').resize(HALF, Image.LANCZOS), f'review/{name}.png')
