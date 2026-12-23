"""Rebuild every picture of the arrival airlock from the saved Codex results. Makes no Codex call.

Usage: python assets-src/stillgrund/arrival-room/build.py <work-folder>

Reads draft-3.png, the edit-*.png and outlines.json beside this script. Writes
  ../arrival-room.png            the original: draft 3 with the new screwdriver and the closed toolbox
  tools/playtest-p1/arrival/     the WebP files of the preview
  <work-folder>/                 pictures to look at (all states, three random subsets, before and after of every object,
                                 outlines) and all-cleared.png, the base for edits of the emptied
                                 room (-box-open: with the toolbox open)
and prints position, seam and coverage of every patch. Needs Pillow and numpy. See ../arrival-room.md.
"""
import json
import os
import random
import subprocess
import sys
from concurrent.futures import ThreadPoolExecutor

import numpy as np
from PIL import Image, ImageDraw, ImageFilter

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.abspath(os.path.join(HERE, '..', '..', '..'))
ORIGINAL = os.path.join(HERE, '..', 'arrival-room.png')
OUT = os.path.join(ROOT, 'tools', 'playtest-p1', 'arrival')


def points(outline):
    return [tuple(float(v) for v in p.split(',')) for p in outline.split()]


def mask(size, outline, blur):
    s = 4
    big = Image.new('L', (size[0] * s, size[1] * s))
    ImageDraw.Draw(big).polygon([((x + .5) * s, (y + .5) * s) for x, y in points(outline)], fill=255)
    return big.resize(size, Image.BOX).filter(ImageFilter.GaussianBlur(blur))


def source(name, size=None):
    image = Image.open(os.path.join(HERE, name + '.png')).convert('RGB')
    return image if size in (None, image.size) else image.resize(size, Image.LANCZOS)


def bare(region):
    """Draft 3 without its screwdriver, which seemed to float. Edit 5 has the one-piece mallet that was behind it."""
    draft = source('draft-3')
    return Image.composite(source('edit-5-cleared', draft.size), draft, mask(draft.size, region, 3))


def back(before, after):
    """The patch that turns `after` into `before` again: every changed pixel, with a soft edge outside of them."""
    changed = Image.fromarray(((np.asarray(before) != np.asarray(after)).any(2) * 255).astype('uint8'))
    cover = changed.filter(ImageFilter.MaxFilter(9)).filter(ImageFilter.GaussianBlur(1.2))
    box = cover.point(lambda value: 255 if value else 0).getbbox()
    patch = before.convert('RGBA')
    patch.putalpha(cover)
    return patch.crop(box), box[0], box[1]


def cut(jobs, work):
    """jobs: name -> (original, edit, outline). Runs codex_patch.py side by side; returns name -> (patch, x, y)."""
    tool = os.path.join(ROOT, 'tools', 'images', 'codex_patch.py')
    running = {n: subprocess.Popen([sys.executable, tool, a, os.path.join(HERE, b + '.png'), os.path.join(work, 'cut', n), o],
                                   stdout=subprocess.PIPE, universal_newlines=True) for n, (a, b, o) in jobs.items()}
    patches = {}
    for name, job in running.items():
        text = job.communicate()[0].splitlines()
        assert job.returncode == 0, name
        box, seam = text[-1].replace('patch box ', ''), next(t for t in text if t.startswith('seam'))
        x, y = (int(v) for v in box.split(' - ')[0].split(','))
        patches[name] = Image.open(os.path.join(work, 'cut', name, 'patch.png')), x, y
        print(f'{name:18s} {box:22s} {seam}')
    return patches


def lay(base, patches):
    image = base.convert('RGBA')
    for patch, x, y in patches:
        image.alpha_composite(patch, (x, y))
    return image.convert('RGB')


def alpha(size, placed):
    patch, x, y = placed
    full = Image.new('L', size)
    full.paste(patch.getchannel('A'), (x, y))
    return np.asarray(full)


def before_after(original, cleared, patches):
    sheet = Image.new('RGB', (2010, (len(patches) + 1) // 2 * 330), 'white')
    for i, (patch, x, y) in enumerate(patches):
        box = max(0, x - 25), max(0, y - 25), x + patch.width + 25, y + patch.height + 25
        s = min(320 / (box[3] - box[1]), 495 / (box[2] - box[0]))
        size = int((box[2] - box[0]) * s), int((box[3] - box[1]) * s)
        for k, image in enumerate((original, cleared)):
            sheet.paste(image.crop(box).resize(size, Image.LANCZOS), (i % 2 * 1010 + k * 500, i // 2 * 330))
    return sheet


def main(work):
    os.makedirs(work, exist_ok=True)
    os.makedirs(OUT, exist_ok=True)
    path = lambda name: os.path.join(work, name + '.png')
    data = json.load(open(os.path.join(HERE, 'outlines.json')))
    objects, cuts, states = data['objects'], data['cuts'], data['states']

    # draft 3 with two changes: another screwdriver, flat on the table, and the toolbox closed
    empty_place = bare(data['mallet'])
    empty_place.save(path('no-screwdriver'))
    painted = cut({'screwdriver': (path('no-screwdriver'), 'edit-9-screwdriver', data['painted-in']['screwdriver']),
                   'toolbox-closed': (path('no-screwdriver'), 'edit-10-toolbox-closed', data['painted-in']['toolbox-closed'])}, work)
    box_open = lay(empty_place, [painted['screwdriver']])
    original = lay(box_open, [painted['toolbox-closed']])
    original.save(ORIGINAL)
    size = original.size

    gone = cut({n + '-gone': (ORIGINAL, 'edit-5-cleared', o) for n, o in cuts.items()}, work)
    gone['screwdriver-gone'] = back(lay(empty_place, [painted['toolbox-closed']]), original)
    toolbox = back(box_open, original)
    cleared = lay(original, gone.values())
    cleared.save(path('all-cleared'))
    lay(cleared, [toolbox]).save(path('all-cleared-box-open'))
    state = cut({'cell': (path('all-cleared-box-open'), 'edit-6-cell', states['cell']),
                 'hatch-open': (ORIGINAL, 'edit-7-hatch-open', states['hatch-open'])}, work)

    # patches must hide their object, share no pixel and change nothing outside themselves
    everything = dict(gone, **{'toolbox-open': toolbox}, **state)
    for name in ('screwdriver-gone', 'toolbox-open'):
        patch, x, y = everything[name]
        print(f'{name:18s} {x},{y} - {x + patch.width},{y + patch.height}')
    cover = {n: alpha(size, p) for n, p in everything.items()}
    for name, outline in objects.items():
        inside = cover[name + '-gone'][np.asarray(mask(size, outline, 0)) > 127]
        print(f'{name:18s} hidden: {100 * (inside > 240).mean():.1f}% opaque, weakest {inside.min()} of 255')
    shared = int((sum((c > 0).astype(int) for n, c in cover.items() if n != 'cell') > 1).sum())
    same = (np.asarray(cleared) == np.asarray(original)).all(2)
    outside = int((~same & ~np.any([cover[n] > 0 for n in gone], 0)).sum())
    print(f'pixels shared by two patches: {shared}, changed outside the patches: {outside}')

    # the complete flashlight, whose lower end the sponge hides in the room
    whole = source('edit-8-flashlight', size).convert('RGBA')
    whole.putalpha(mask(size, data['flashlight-whole'], 2).point(lambda v: max(0, min(255, int((v - 110) * 255 / 70)))))
    box = whole.getchannel('A').getbbox()
    whole = whole.crop(box)
    print('flashlight-whole  ', '%d,%d - %d,%d' % box)

    # the cell without the toolbox around it, for the tool case
    icon = source('edit-6-cell', size).convert('RGBA')
    icon.putalpha(mask(size, data['cell-icon'], .6))
    icon = icon.crop(icon.getchannel('A').getbbox())

    files = {n: p[0] for n, p in everything.items()}
    files.update({'room': original, 'flashlight-whole': whole, 'cell-icon': icon})
    with ThreadPoolExecutor(4) as pool:
        list(pool.map(lambda name: files[name].save(os.path.join(OUT, name + '.webp'), quality=92, method=6), files))

    lay(original, everything.values()).save(path('all-cleared-cell-hatch-open'))
    lay(cleared, [toolbox, state['cell']]).save(path('cell'))
    lay(original, [state['hatch-open']]).save(path('hatch-open'))
    before_after(original, cleared, list(gone.values())).save(path('before-after'))
    random.seed(20261223)
    for i, count in enumerate((3, 5, 7), 1):
        some = random.sample(list(gone), min(count, len(gone)))
        lay(original, [gone[n] for n in some]).save(path(f'subset-{i}'))
        print(f'subset {i}:', ', '.join(some))
    for name, base, group in (('outlines', original, dict(objects, **data['room'])), ('outlines-cuts', original, dict(cuts, **states))):
        image = base.resize((size[0] * 2, size[1] * 2), Image.LANCZOS)
        draw = ImageDraw.Draw(image)
        for outline in group.values():
            line = [((x + .5) * 2, (y + .5) * 2) for x, y in points(outline)]
            draw.line(line + line[:1], fill='#00ffff', width=2)
        image.save(path(name))


if __name__ == '__main__':
    if len(sys.argv) != 2:
        sys.exit(__doc__)
    main(sys.argv[1])
