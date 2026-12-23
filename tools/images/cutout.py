"""Cut every collectable object cleanly out of its painted room: sprite.webp (flies to the list) and icon.webp.

The export of paint_room.py cuts both with the generous interaction mask, which carries shelf, wall and shadow with it.
This step replaces only those two pictures. Masks, patches, scenes and room.json are read, never written.

Usage: python3 tools/images/cutout.py <mission> [<room> [<item> ...]]

The default cut is the salient object found by BiRefNet in a crop around the item's box. Where that is not the whole
object or not only the object, assets-src/missions/<mission>/cutouts.json says how to correct it, per room and item.
All coordinates are scene pixels:

  "source": "sam"          use Segment Anything 2.1 instead, prompted with "box", "points" [[x, y, 1|0]] or the item box;
                           "mask": 0..2 picks one of its three proposals (default: the best rated)
  "source": "shape"        no model: only the outlines in "add", traced by hand
  "with": "sam"            add the SAM mask to the default cut (a leaf, lower feathers)
  "limit": "sam" | "diff"  keep the default cut only near the SAM mask, or only where removing the item changes the room
  "keep" / "drop": [...]   keep only inside, or cut away, these polygons
  "add": [...]             polygons or circles [cx, cy, r] that are solid
  "glass": 0.35            lenses: opacity of the default cut where SAM sees no frame
  "bridge": {...}          paint over something that crosses the object (a table leg), along the given direction
  "parts": 2               separate pieces to keep, largest first (default 1: a neighbour's scrap is dropped)

Needs Pillow, numpy, scipy and onnxruntime; "sam" also needs torch and transformers. All run locally on the CPU.
The BiRefNet weights (MIT, about 1 GB, 10 GB of memory) are downloaded once to ~/.cache/glimmer.
"""
import gc
import json
import os
import sys
import urllib.request

import numpy as np
from PIL import Image, ImageDraw
from scipy import ndimage

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..'))
BIREFNET_URL = 'https://github.com/danielgatis/rembg/releases/download/v0.0.0/BiRefNet-general-epoch_244.onnx'
BIREFNET = os.path.expanduser('~/.cache/glimmer/birefnet-general.onnx')
SAM = 'facebook/sam2.1-hiera-large'


def crop_box(item, width, height):
    x0, y0, x1, y1 = item['bbox']
    pad = max(24, max(x1 - x0, y1 - y0) // 6)
    return max(0, x0 - pad), max(0, y0 - pad), min(width, x1 + 1 + pad), min(height, y1 + 1 + pad)


def run_birefnet(crops):
    """Soft mask (0..1) of the salient object per crop."""
    import onnxruntime as ort
    if not os.path.exists(BIREFNET):
        os.makedirs(os.path.dirname(BIREFNET), exist_ok=True)
        print('downloading', BIREFNET_URL)
        urllib.request.urlretrieve(BIREFNET_URL, BIREFNET + '.part')
        os.replace(BIREFNET + '.part', BIREFNET)
    options = ort.SessionOptions()
    options.enable_cpu_mem_arena = options.enable_mem_pattern = False
    session = ort.InferenceSession(BIREFNET, options, providers=['CPUExecutionProvider'])
    out = {}
    for key, image in crops.items():
        x = np.asarray(image.resize((1024, 1024), Image.BICUBIC), np.float32) / 255
        x = ((x - [0.485, 0.456, 0.406]) / [0.229, 0.224, 0.225]).transpose(2, 0, 1)[None].astype(np.float32)
        logits = session.run(None, {session.get_inputs()[0].name: x})[-1][0, 0]
        p = Image.fromarray((255 / (1 + np.exp(-np.clip(logits, -50, 50)))).astype(np.uint8)).resize(image.size, Image.BICUBIC)
        out[key] = np.asarray(p, np.float32) / 255
        print('birefnet', *key, flush=True)
    return out


def run_sam(jobs):
    """jobs: key -> (crop, box, points, mask index or None), box and points in crop pixels. Returns soft masks."""
    if not jobs:
        return {}
    import torch
    from transformers import Sam2Model, Sam2Processor
    model, processor = Sam2Model.from_pretrained(SAM).eval(), Sam2Processor.from_pretrained(SAM)
    out = {}
    for key, (image, box, points, index) in jobs.items():
        prompts = {}
        if box:
            prompts['input_boxes'] = [[box]]
        if points:
            prompts['input_points'] = [[[[x, y] for x, y, _ in points]]]
            prompts['input_labels'] = [[[label for *_, label in points]]]
        inputs = processor(images=image, return_tensors='pt', **prompts)
        with torch.no_grad():
            result = model(**inputs, multimask_output=True)
        masks = processor.post_process_masks(result.pred_masks, inputs['original_sizes'], binarize=False)[0][0]
        best = int(result.iou_scores[0, 0].argmax()) if index is None else index
        # Contrast keeps the edge anti-aliased and drops the faint haze of unsure areas.
        out[key] = np.clip((torch.sigmoid(masks[best]).numpy() - 0.25) / 0.5, 0, 1)
        print('sam', *key, flush=True)
    return out


def outlines(shapes, box):
    """Anti-aliased union of polygons and circles (scene pixels) inside the crop box."""
    x0, y0, x1, y1 = box
    k = 4
    canvas = Image.new('L', ((x1 - x0) * k, (y1 - y0) * k))
    draw = ImageDraw.Draw(canvas)
    for shape in shapes:
        if len(shape) == 3 and not isinstance(shape[0], list):
            cx, cy, r = shape
            draw.ellipse([(cx - r - x0) * k, (cy - r - y0) * k, (cx + r - x0) * k, (cy + r - y0) * k], fill=255)
        else:
            draw.polygon([((x - x0) * k, (y - y0) * k) for x, y in shape], fill=255)
    return np.asarray(canvas.resize((x1 - x0, y1 - y0), Image.LANCZOS), np.float32) / 255


def bridge(rgb, alpha, spec, box):
    """Fill the polygon by blending the pixels on both sides of it along "along", e.g. a roll behind a table leg."""
    area = outlines([spec['area']], box) > 0.5
    dx, dy = np.array(spec['along'], float) / np.hypot(*spec['along'])
    height, width = area.shape
    for y, x in zip(*np.nonzero(area)):
        ends = []
        for sign in (-1, 1):
            step = 1
            while True:
                sx, sy = int(round(x + sign * step * dx)), int(round(y + sign * step * dy))
                if not (0 <= sx < width and 0 <= sy < height) or not area[sy, sx]:
                    break
                step += 1
            sx = min(max(int(round(x + sign * (step + 2) * dx)), 0), width - 1)
            sy = min(max(int(round(y + sign * (step + 2) * dy)), 0), height - 1)
            ends.append((step, sx, sy))
        (a, ax, ay), (b, bx, by) = ends
        t = a / (a + b)
        rgb[y, x] = rgb[ay, ax] * (1 - t) + rgb[by, bx] * t
        alpha[y, x] = alpha[ay, ax] * (1 - t) + alpha[by, bx] * t


def changed_by_removal(scene, patch, item, box):
    x0, y0, x1, y1 = box
    after = scene.crop(box).convert('RGBA')
    after.alpha_composite(patch, (item['patch'][0] - x0, item['patch'][1] - y0))
    diff = np.abs(np.asarray(after.convert('RGB'), int) - np.asarray(scene.crop(box), int)).max(axis=2)
    return ndimage.binary_fill_holes(ndimage.binary_opening(diff > 24))


def near(mask, pixels):
    return ndimage.binary_dilation(mask, iterations=pixels)


def largest_parts(alpha, count):
    labels, n = ndimage.label(alpha > 0.3)
    if n <= count:
        return alpha
    sizes = ndimage.sum_labels(np.ones_like(alpha), labels, range(1, n + 1))
    keep = np.isin(labels, np.argsort(sizes)[::-1][:count] + 1)
    return np.where(near(keep, 2), alpha, 0)


def needs_birefnet(recipe):
    source = recipe.get('source', 'birefnet')
    return source == 'birefnet' or (source == 'sam' and 'glass' in recipe)


def compose(recipe, box, salient, sam, changed):
    source = recipe.get('source', 'birefnet')
    if source == 'sam':
        alpha = sam.copy()
        if 'glass' in recipe:
            alpha = np.maximum(alpha, salient * recipe['glass'])
    elif source == 'shape':
        alpha = np.zeros((box[3] - box[1], box[2] - box[0]), np.float32)
    else:
        alpha = salient.copy()
        if recipe.get('with') == 'sam':
            alpha = np.maximum(alpha, sam)
        if recipe.get('limit') == 'sam':
            alpha = np.where(near(sam > 0.5, 4), alpha, 0)
        if recipe.get('limit') == 'diff':
            alpha = np.where(near(changed, 2), alpha, 0)
    if 'keep' in recipe:
        alpha = alpha * outlines(recipe['keep'], box)
    if 'drop' in recipe:
        alpha = alpha * (1 - outlines(recipe['drop'], box))
    if 'add' in recipe:
        alpha = np.maximum(alpha, outlines(recipe['add'], box))
    # Remove the faint haze around the object and make its inside fully opaque.
    alpha = np.clip((alpha - 0.08) / 0.84, 0, 1)
    return largest_parts(alpha, recipe.get('parts', 1))


def save(folder, rgb, alpha, item, box):
    """sprite.webp keeps the size of the item box (the flight places it there); icon.webp is trimmed to the object."""
    cut = Image.fromarray(np.dstack([rgb, alpha * 255]).round().astype(np.uint8), 'RGBA')
    x0, y0, x1, y1 = item['bbox']
    sprite = cut.crop((x0 - box[0], y0 - box[1], x1 + 1 - box[0], y1 + 1 - box[1]))
    sprite.save(os.path.join(folder, 'sprite.webp'), quality=90, alpha_quality=100, method=6)
    left, top, right, bottom = sprite.getchannel('A').point(lambda a: 255 if a > 12 else 0).getbbox()
    pad = max(2, max(right - left, bottom - top) // 40)
    icon = sprite.crop((max(0, left - pad), max(0, top - pad), min(sprite.width, right + pad), min(sprite.height, bottom + pad)))
    icon.thumbnail((256, 256), Image.LANCZOS)
    icon.save(os.path.join(folder, 'icon.webp'), quality=90, alpha_quality=100, method=6)
    total = alpha.sum()
    inside = alpha[y0 - box[1]:y1 + 1 - box[1], x0 - box[0]:x1 + 1 - box[0]].sum()
    return 1 - inside / total


def main(mission, only_room=None, *only_items):
    rooms_dir = os.path.join(ROOT, 'public', 'missions', mission, 'rooms')
    recipe_path = os.path.join(ROOT, 'assets-src', 'missions', mission, 'cutouts.json')
    recipes = json.load(open(recipe_path)) if os.path.exists(recipe_path) else {}
    todo, crops, sam_jobs, scenes = {}, {}, {}, {}
    for room in [only_room] if only_room else sorted(os.listdir(rooms_dir)):
        data = json.load(open(os.path.join(rooms_dir, room, 'room.json')))
        # An enlarged painting is read at the size room.json counts in.
        size = data['scene']['width'], data['scene']['height']
        scenes[room] = scene = Image.open(os.path.join(rooms_dir, room, 'scene.webp')).convert('RGB').resize(size, Image.LANCZOS)
        for item in data['items']:
            if only_items and item['id'] not in only_items:
                continue
            key = (room, item['id'])
            recipe = recipes.get(room, {}).get(item['id'], {})
            box = crop_box(item, *scene.size)
            todo[key] = item, recipe, box
            crops[key] = scene.crop(box)
            if recipe.get('source') == 'sam' or recipe.get('with') == 'sam' or recipe.get('limit') == 'sam':
                points = [[x - box[0], y - box[1], label] for x, y, label in recipe.get('points', [])]
                x0, y0, x1, y1 = recipe.get('box', [] if points else item['bbox']) or (None,) * 4
                prompt_box = None if x0 is None else [x0 - box[0], y0 - box[1], x1 - box[0], y1 - box[1]]
                sam_jobs[key] = crops[key], prompt_box, points, recipe.get('mask')
    if not todo:
        sys.exit('no such item')
    salient = run_birefnet({key: crops[key] for key, (_, recipe, _) in todo.items() if needs_birefnet(recipe)})
    gc.collect()
    sam = run_sam(sam_jobs)
    for (room, name), (item, recipe, box) in todo.items():
        folder = os.path.join(rooms_dir, room, 'items', name)
        px0, py0, px1, py1 = item['patch']
        patch = Image.open(os.path.join(folder, 'patch.webp')).convert('RGBA').resize((px1 - px0 + 1, py1 - py0 + 1), Image.LANCZOS)
        changed = changed_by_removal(scenes[room], patch, item, box)
        alpha = compose(recipe, box, salient.get((room, name)), sam.get((room, name)), changed)
        rgb = np.asarray(crops[room, name], np.float32).copy()
        if 'bridge' in recipe:
            bridge(rgb, alpha, recipe['bridge'], box)
        outside = save(folder, rgb, alpha, item, box)
        if outside > 0.01:
            print(f'warning: {room} {name}: {outside:.1%} of the object lies outside its box and is cut off')


if __name__ == '__main__':
    if len(sys.argv) < 2:
        sys.exit(__doc__)
    main(*sys.argv[1:])
