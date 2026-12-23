# /// script
# requires-python = ">=3.10,<3.13"
# dependencies = ["torch==2.14.1", "torchvision==0.29.1", "spandrel==0.4.2", "pillow", "numpy"]
#
# [tool.uv.sources]
# torch = [{ index = "pytorch-cuda", marker = "sys_platform != 'darwin'" }]
# torchvision = [{ index = "pytorch-cuda", marker = "sys_platform != 'darwin'" }]
#
# [[tool.uv.index]]
# name = "pytorch-cuda"
# url = "https://download.pytorch.org/whl/cu126"
# explicit = true
# ///
"""Enlarge painted pictures with local models and build a page to compare them (#86).

Use:     uv run tools/images/upscale.py <picture> --apply plksr --out <folder> [--patch <file>@<x>,<y> ...]
         (see codex.md; plksr is the owner's choice)
Compare: uv run tools/images/upscale.py <picture>... --out <folder> [--models plksr,dat2] [--reference <picture>]
Comparing writes per picture and method a PNG at the target width (same aspect ratio as the source), index.html and results.json.
The page shows the detail spots named in upscale-spots.json; after changing it or upscale.html use --page-only.
Every model also gets a "-colour" variant: fine detail from the model, colours and large areas from plain enlargement.
Runs on an Nvidia card (CUDA), Apple Silicon (MPS) or the CPU. Models are downloaded once, checked against their
SHA-256 and kept outside the repository (GLIMMER_UPSCALE_CACHE, default ~/.cache/glimmer-upscale).
"""
import argparse
import hashlib
import io
import json
import os
import random
import time
import urllib.request
from pathlib import Path

import numpy as np
import torch
from PIL import Image, ImageFilter
from spandrel import ModelLoader

PHHOFM = 'https://github.com/Phhofm/models/releases/download'
MODELS = {
    'x2plus': {
        'label': 'Real-ESRGAN x2plus', 'licence': 'BSD-3-Clause',
        'url': 'https://github.com/xinntao/Real-ESRGAN/releases/download/v0.2.1/RealESRGAN_x2plus.pth',
        'sha256': '49fafd45f8fd7aa8d31ab2a22d14d91b536c34494a5cfe31eb5d89c2fa266abb',
    },
    'plksr': {
        'label': 'Nomos2 RealPLKSR 4x', 'licence': 'CC-BY-4.0',
        'url': f'{PHHOFM}/4xNomos2_realplksr_dysample/4xNomos2_realplksr_dysample.pth',
        'sha256': '96c8476ed2c42107628d10562b32ae89e7be3c2f7a53d29504823e9bafe8121d',
    },
    'dat2': {
        'label': 'Nomos2 HQ DAT2 4x', 'licence': 'CC-BY-4.0',
        'url': f'{PHHOFM}/4xNomos2_hq_dat2/4xNomos2_hq_dat2.pth',
        'sha256': '1f2be2b4786b5031776aed90e1818564f5576ab1e44da9355c7f3788ea25bdea',
    },
}
TILE, OVERLAP = 256, 32


def model_file(entry):
    folder = Path(os.environ.get('GLIMMER_UPSCALE_CACHE', Path.home() / '.cache' / 'glimmer-upscale')) / 'models'
    path = folder / entry['url'].rsplit('/', 1)[1]
    if not path.exists():
        folder.mkdir(parents=True, exist_ok=True)
        print(f'downloading {path.name}')
        part = path.with_suffix('.part')
        urllib.request.urlretrieve(entry['url'], part)
        part.replace(path)
    if hashlib.sha256(path.read_bytes()).hexdigest() != entry['sha256']:
        raise SystemExit(f'{path} does not match its checksum; delete it and run again')
    return path


def starts(length, tile):
    if length <= tile:
        return [0]
    return sorted({*range(0, length - tile, tile - OVERLAP), length - tile})


def enlarge(model, picture, device):
    """The picture at the model's own scale, computed in overlapping tiles that are blended into each other."""
    source = torch.from_numpy(np.array(picture, np.float32) / 255).permute(2, 0, 1)[None]
    _, _, height, width = source.shape
    scale = model.scale
    result = torch.zeros(3, height * scale, width * scale)
    weights = torch.zeros(1, height * scale, width * scale)
    for top in starts(height, TILE):
        for left in starts(width, TILE):
            tile = source[:, :, top:top + TILE, left:left + TILE]
            with torch.inference_mode():
                out = model(tile.to(device))[0].float().clamp(0, 1).cpu()
            ramps = []
            for size, begin, end in ((out.shape[1], top > 0, top + TILE < height),
                                     (out.shape[2], left > 0, left + TILE < width)):
                ramp = torch.ones(size)
                fade = torch.linspace(0, 1, OVERLAP * scale + 2)[1:-1]
                if begin:
                    ramp[:len(fade)] = fade
                if end:
                    ramp[-len(fade):] = torch.minimum(ramp[-len(fade):], fade.flip(0))
                ramps.append(ramp)
            weight = ramps[0][:, None] * ramps[1][None, :]
            y, x = top * scale, left * scale
            result[:, y:y + out.shape[1], x:x + out.shape[2]] += out * weight
            weights[:, y:y + out.shape[1], x:x + out.shape[2]] += weight
    pixels = (result / weights).permute(1, 2, 0).numpy()
    return Image.fromarray((pixels * 255).round().astype(np.uint8))


def blur(pixels, sigma):
    """Gaussian blur of a height x width x 3 float array."""
    radius = int(3 * sigma)
    kernel = torch.exp(-torch.arange(-radius, radius + 1.0) ** 2 / (2 * sigma ** 2))
    kernel /= kernel.sum()
    data = torch.from_numpy(pixels).permute(2, 0, 1)[:, None]
    data = torch.nn.functional.pad(data, [radius] * 4, mode='reflect')
    data = torch.nn.functional.conv2d(data, kernel.view(1, 1, 1, -1))
    data = torch.nn.functional.conv2d(data, kernel.view(1, 1, -1, 1))
    return data[:, 0].permute(1, 2, 0).numpy()


def array(picture):
    return np.array(picture, np.float32)


def keep_colours(result, plain, sigma=8):
    """Fine detail of `result` on the colours and large areas of `plain`."""
    detail = array(result) - blur(array(result), sigma)
    return Image.fromarray((blur(array(plain), sigma) + detail).clip(0, 255).round().astype(np.uint8))


def measure(result, plain, source):
    """Differences in levels of 0-255: to the source (shrunk back to its size) and to plain enlargement."""
    back = array(result.resize(source.size, Image.LANCZOS))
    original = array(source)
    colour = np.abs(blur(back, 8) - blur(original, 8)).max(2)
    buffer = io.BytesIO()
    result.save(buffer, 'WEBP', quality=86)
    return {
        'colour_mean': round(float(colour.mean()), 2),
        'colour_p99': round(float(np.percentile(colour, 99)), 2),
        'mean_rgb_shift': [round(float(v), 2) for v in (back - original).mean((0, 1))],
        'content_mean': round(float(np.abs(back - original).mean()), 2),
        'versus_plain_mean': round(float(np.abs(array(result) - array(plain)).mean()), 2),
        'webp_kb': round(len(buffer.getvalue()) / 1024),
    }


def convert(args, device):
    """One picture and its patches, enlarged with one model and saved as WebP for use."""
    model = ModelLoader().load_from_file(model_file(MODELS[args.apply])).to(device).eval()
    source = Image.open(args.pictures[0]).convert('RGB')
    size = (args.width, round(source.height * args.width / source.width))
    fx, fy = size[0] / source.width, size[1] / source.height

    def finished(picture):
        started = time.perf_counter()
        result = keep_colours(enlarge(model, picture, device).resize(size, Image.LANCZOS),
                              picture.resize(size, Image.LANCZOS))
        print(f'enlarged in {time.perf_counter() - started:.1f} s')
        return result

    def save(picture, name):
        path = args.out / f'{Path(name).stem}.webp'
        picture.save(path, 'WEBP', quality=86)
        print(f'{path}: {picture.width}x{picture.height}, {round(path.stat().st_size / 1024)} kB')

    save(finished(source), args.pictures[0].name)
    for entry in args.patch:
        # A patch is enlarged while it lies on its picture, so both get the same treatment along its edge.
        file, _, position = entry.rpartition('@')
        x, y = (int(v) for v in position.split(','))
        patch = Image.open(file).convert('RGBA')
        composite = source.convert('RGBA')
        composite.alpha_composite(patch, (x, y))
        box = (x * fx, y * fy, (x + patch.width) * fx, (y + patch.height) * fy)
        cut_size = (round(patch.width * fx), round(patch.height * fy))
        # Exactly the area the patch covered, so it keeps its place in percent of the picture.
        cut = finished(composite.convert('RGB')).resize(cut_size, Image.LANCZOS, box=box)
        # The cut already holds the blend with the picture, so a half transparent edge would blend twice. It is opaque
        # wherever the patch had any paint and fades out just outside, where both pictures are alike.
        shape = patch.getchannel('A').resize(cut_size, Image.LANCZOS).point(lambda value: 255 if value > 8 else 0)
        cut.putalpha(shape.filter(ImageFilter.MaxFilter(9)).filter(ImageFilter.GaussianBlur(2)))
        save(cut, file)


def device_name():
    if torch.cuda.is_available():
        return 'cuda', torch.cuda.get_device_name()
    if torch.backends.mps.is_available():
        return 'mps', 'Apple Silicon'
    return 'cpu', 'CPU'


def build_page(out):
    """index.html from results.json; methods get letters in an order that stays the same for one run."""
    results = (out / 'results.json').read_bytes()
    data = json.loads(results)
    data['run'] = hashlib.sha256(results).hexdigest()[:12]
    data['letters'] = [v['id'] for v in data['pictures'][0]['variants'] if not v['id'].endswith('-colour')]
    random.Random(data['run']).shuffle(data['letters'])
    data['spots'] = json.loads(Path(__file__).with_name('upscale-spots.json').read_text(encoding='utf-8'))
    page = Path(__file__).with_name('upscale.html').read_text(encoding='utf-8')
    (out / 'index.html').write_text(page.replace('/*DATA*/null', json.dumps(data)), encoding='utf-8')
    print(f'compare: {(out / "index.html").resolve().as_uri()}')


def main():
    parser = argparse.ArgumentParser(description=__doc__.split('\n')[0])
    parser.add_argument('pictures', nargs='*', type=Path)
    parser.add_argument('--page-only', action='store_true', help='rebuild index.html from an earlier run')
    parser.add_argument('--out', required=True, type=Path)
    parser.add_argument('--models', default=','.join(MODELS))
    parser.add_argument('--width', type=int, default=2752)
    parser.add_argument('--reference', type=Path, help='a published picture to show beside the results')
    parser.add_argument('--apply', choices=MODELS, help='enlarge one picture with this model instead of comparing')
    parser.add_argument('--patch', action='append', default=[], metavar='FILE@X,Y',
                        help='with --apply: a patch of the picture and its position in picture pixels')
    args = parser.parse_args()
    if args.patch and not args.apply:
        parser.error('--patch needs --apply')
    if args.apply:
        if len(args.pictures) != 1:
            parser.error('--apply takes one picture')
        args.out.mkdir(parents=True, exist_ok=True)
        return convert(args, device_name()[0])
    if args.page_only:
        return build_page(args.out)
    if not args.pictures:
        parser.error('name at least one picture')
    names = [name for name in args.models.split(',') if name]
    if unknown := set(names) - set(MODELS):
        parser.error(f'unknown models: {", ".join(sorted(unknown))}')
    args.out.mkdir(parents=True, exist_ok=True)
    device, hardware = device_name()
    print(f'device: {hardware} ({device}), torch {torch.__version__}')

    pictures = []
    for path in args.pictures:
        source = Image.open(path).convert('RGB')
        size = (args.width, round(source.height * args.width / source.width))
        plain = source.resize(size, Image.LANCZOS)
        plain.save(args.out / f'{path.stem}-lanczos.png')
        pictures.append({'name': path.stem, 'source': source, 'plain': plain, 'size': size, 'variants': [
            {'id': 'lanczos', 'label': 'Lanczos (no AI)', 'file': f'{path.stem}-lanczos.png',
             **measure(plain, plain, source)}]})
    if len({p['name'] for p in pictures}) < len(pictures):
        parser.error('pictures need different file names')

    for name in names:
        model = ModelLoader().load_from_file(model_file(MODELS[name])).to(device).eval()
        for picture in pictures:
            started = time.perf_counter()
            large = enlarge(model, picture['source'], device)
            seconds = round(time.perf_counter() - started, 1)
            result = large.resize(picture['size'], Image.LANCZOS)
            for suffix, image in (('', result), ('-colour', keep_colours(result, picture['plain']))):
                file = f'{picture["name"]}-{name}{suffix}.png'
                image.save(args.out / file)
                picture['variants'].append({'id': name + suffix, 'label': MODELS[name]['label'], 'file': file,
                                            'licence': MODELS[name]['licence'], 'seconds': seconds,
                                            **measure(image, picture['plain'], picture['source'])})
            print(f'{picture["name"]} {name}: {seconds} s')

    data = {'device': hardware, 'torch': torch.__version__, 'pictures': [
        {'name': p['name'], 'width': p['size'][0], 'height': p['size'][1], 'source_width': p['source'].width,
         'variants': p['variants']}
        for p in pictures]}
    if args.reference:
        reference = Image.open(args.reference).convert('RGB')
        reference.save(args.out / 'reference.png')
        data['reference'] = {'file': 'reference.png', 'width': reference.width, 'height': reference.height}
    (args.out / 'results.json').write_text(json.dumps(data, indent=2), encoding='utf-8')
    build_page(args.out)


if __name__ == '__main__':
    main()
