"""Build the umbrella shop's pictures from the painted sheets in `assets-src/pointnclick/raw/shop-clear/`: python3 pointnclick/painting/shop.py

Prints the boxes for `scene.json`. The sheets are 1672 wide for 1900 scene pixels; the scene begins 301 scene pixels below their top.
"""
import numpy as np
from PIL import Image, ImageDraw, ImageFilter
from scipy import ndimage

from sheets import DENSITY, Scene, kit, resized, toned, without

scene = Scene('umbrella-shop', 'shop-clear')
sheet, standing = scene.sheet, scene.standing
PAPER, TOP = 1672 / 1900, 301


def background():
    picture = Image.open(scene.raw / 'background.png').convert('RGB')
    # Two umbrellas that the lamp half hides go, and the tip of one in front of the beam.
    picture = without(picture, [[(498, 314), (536, 314), (536, 326), (530, 340), (516, 368), (516, 396), (498, 396)],
                                [(648, 296), (684, 296), (684, 396), (664, 396), (658, 366), (648, 350)]])
    beam = picture.crop((206, 240, 246, 300))
    soft = Image.new('L', beam.size)
    ImageDraw.Draw(soft).rectangle((5, 5, 34, 52), fill=255)
    picture.paste(beam, (249, 242), soft.filter(ImageFilter.GaussianBlur(2)))
    picture = picture.crop((0, round(TOP * PAPER), 1672, 941))
    picture.save(scene.out / 'background.webp', quality=90, method=6)
    print('background', picture.size, (scene.out / 'background.webp').stat().st_size // 1024, 'kB')


def furniture():
    shut, opened = sheet('furniture', (55, 120, 335, 845)), sheet('furniture', (485, 120, 830, 845))
    standing('cabinet-shut', shut, 1076, 490, 104, [(52, 288, 66, 14, .7)], (12, 0, 12, 12))
    standing('cabinet-open', opened, 1076, 490, 104 * opened.shape[1] / shut.shape[1], [(52, 288, 66, 14, .7)], (12, 0, 12, 12))
    standing('counter', sheet('furniture', (970, 120, 1610, 890)), 862, 598, 256, [(128, 310, 140, 20, .75)], (14, 0, 14, 14))


def umbrellas():
    standing('rack', sheet('umbrellas', (90, 50, 410, 630), violet=True), 577, 574, 138, [(69, 262, 84, 16, .75)], (16, 0, 16, 12))
    standing('hook', sheet('umbrellas', (565, 75, 890, 620)), 634, 552, 138)
    standing('rain', sheet('umbrellas', (955, 20, 1160, 525)), 382, 366, 76)
    standing('parasol', sheet('umbrellas', (1270, 40, 1600, 640)), 1500, 454, 126)
    standing('nervous', sheet('umbrellas', (695, 620, 950, 920), violet=True), 1713, 505, 102)
    standing('table', sheet('umbrellas', (1140, 655, 1380, 910)), 1711, 609, 106, [(53, 112, 58, 12, .7)], (8, 0, 8, 9))
    # Its lower part lies below the edge of the scene.
    bowl = toned(sheet('umbrellas', (60, 645, 530, 931)), .62)
    width, top = 264, 644
    bowl = resized(bowl, min(1, width * DENSITY / bowl.shape[1]))
    bowl = bowl[:round((768 - top) * bowl.shape[1] / width)]
    scene.save('foreground', bowl, (344, top, 344 + width, 768))


def vase():
    box = 60, 40, 600, 900
    left, top = box[:2]
    empty = Image.fromarray(np.dstack([np.zeros((860, 540, 3), 'uint8'), np.zeros((860, 540), 'uint8')]))
    cutting = sheet('vase', box)
    painted = np.asarray(Image.open(scene.raw / 'vase.png').convert('RGB').crop(box)).astype(int)
    alpha = np.asarray(Image.open(scene.raw / 'vase.png').convert('RGB').crop(box)).astype(int)
    spill = np.minimum(alpha[..., 0], alpha[..., 2]) - alpha[..., 1]
    rows, columns = np.where(spill < 90)
    x0, y0 = columns.min(), rows.min()
    # The glass tube was painted in one flat colour, so that code can fill it.
    tube = np.linalg.norm(painted - (18, 56, 63), axis=2) < 42
    parts, _ = ndimage.label(tube)
    tube = parts == np.argmax(np.bincount(parts[250:680, 300:430].ravel())[1:]) + 1
    tube = ndimage.binary_fill_holes(ndimage.binary_closing(tube, iterations=9))
    r, c = np.where(tube)
    t_left, t_right, t_top, t_bottom = c.min(), c.max(), r.min(), r.max()
    soft = ndimage.gaussian_filter(tube.astype(float), 1)
    ys, xs = np.mgrid[0:painted.shape[0], 0:painted.shape[1]]

    cork = sheet('vase', (1240, 310, 1600, 650))
    cork = Image.fromarray(resized(cork, (t_right - t_left - 8) / cork.shape[1]))
    bunch, lying = (Image.fromarray(resized(sheet('vase', b), k)) for b, k in (((700, 25, 1050, 495), .92), ((655, 595, 1140, 880), .62)))

    for name, water, key, flowers in (('sunk', False, 'below', True), ('afloat', True, 'above', False), ('taken', True, None, False)):
        body = np.zeros((*painted.shape[:2], 4))
        h, w = cutting.shape[:2]
        body[y0:y0 + h, x0:x0 + w] = cutting
        marks = np.clip((np.linalg.norm(painted - (18, 56, 63), axis=2) - 24) / 60, 0, 1)
        across = (xs - t_left) / (t_right - t_left)
        glass = np.stack([np.full(tube.shape, float(v)) for v in ((86, 168, 206) if water else (58, 74, 70))], axis=2)
        glass *= (.72 + .5 * np.exp(-((across - .72) / .3) ** 2))[..., None]
        level = t_top + 26
        if water:
            above = (ys < level)[..., None]
            glass = np.where(above, (70, 92, 92), glass)
            glass += (np.exp(-((ys - level) / 3) ** 2) * 110)[..., None]
        glass = np.clip(glass, 0, 255)
        body[..., :3] = body[..., :3] * (1 - soft[..., None]) + glass * soft[..., None]
        picture = Image.fromarray(np.clip(body, 0, 255).astype('uint8'))
        if key:
            at = t_left + 4, (t_bottom - cork.height + 2 if key == 'below' else level - cork.height // 2)
            picture.alpha_composite(cork, (int(at[0]), int(at[1])))
        # Reflections and marks lie on the glass, in front of the cork.
        shine = soft * (.5 * np.exp(-((across - .16) / .05) ** 2) + .8 * marks * (across > .5) * (across < .97))
        picture.alpha_composite(Image.fromarray(np.dstack([np.full((*tube.shape, 3), (244, 250, 236)), shine * 200]).astype('uint8'), 'RGBA'))
        canvas = Image.new('RGBA', (painted.shape[1] + 20, painted.shape[0] + 400))
        canvas.alpha_composite(picture, (0, 370))
        funnel = 172, 370 + 57  # middle of the opening
        if water:
            pool = Image.new('RGBA', (canvas.width * 2, canvas.height * 2))
            draw = ImageDraw.Draw(pool)
            draw.ellipse([2 * v for v in (funnel[0] - 126, funnel[1] - 28, funnel[0] + 126, funnel[1] + 32)], fill=(84, 168, 210, 255))
            draw.arc([2 * v for v in (funnel[0] - 100, funnel[1] - 16, funnel[0] + 80, funnel[1] + 20)], 150, 250, fill=(214, 240, 250, 220), width=9)
            canvas.alpha_composite(pool.resize(canvas.size, Image.LANCZOS).filter(ImageFilter.GaussianBlur(1)))
            canvas.alpha_composite(lying, (canvas.width - lying.width - 10, canvas.height - lying.height))
        if flowers:
            # The stems end inside the funnel; its front rim covers them.
            layer = Image.new('RGBA', canvas.size)
            layer.alpha_composite(bunch, (funnel[0] - bunch.width // 2, funnel[1] - bunch.height + 20))
            canvas.alpha_composite(layer)
        rgba = np.asarray(canvas)
        rgba = rgba[np.where(rgba[..., 3] > 100)[0].min():]
        width = canvas.width * .305
        standing(f'vase-{name}', rgba, 1284, 646, width, [(52, rgba.shape[0] * .305 - 17, 62, 13, .75)], (10, 0, 10, 8))


def items():
    """The same things for the bag, 160 square."""
    folder = kit / 'stories/black-umbrella/items'
    size = Image.open(scene.raw / 'black.png').size
    for name, picture, turn in (('hook', sheet('umbrellas', (565, 75, 890, 620)), 0), ('rain', sheet('umbrellas', (955, 20, 1160, 525)), -28),
                                ('parasol', sheet('umbrellas', (1270, 40, 1590, 640)), -28), ('key', sheet('vase', (1240, 310, 1600, 650)), 0),
                                ('black', sheet('black', (0, 0, *size)), 0)):
        image = Image.fromarray(picture).convert('RGBa').rotate(turn, Image.BICUBIC, expand=True)
        image = image.crop(image.convert('RGBA').getchannel('A').point(lambda v: 255 * (v > 60)).getbbox())
        image.thumbnail((152, 152), Image.LANCZOS)
        icon = Image.new('RGBA', (160, 160))
        icon.alpha_composite(image.convert('RGBA'), ((160 - image.width) // 2, (160 - image.height) // 2))
        icon.save(folder / f'{name}.webp', quality=86, method=6)


if __name__ == '__main__':
    items()
    background()
    furniture()
    umbrellas()
    vase()
