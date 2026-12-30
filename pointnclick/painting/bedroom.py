"""Build the bedroom's pictures from the painted sheets in `assets-src/pointnclick/raw/bedroom-clear/`: python3 pointnclick/painting/bedroom.py

Prints the boxes for `scene.json`. The sheets are 1672 wide for 1700 scene pixels; the scene begins 189 scene pixels below their top.
"""
import numpy as np
from PIL import Image

from sheets import DENSITY, Scene, glazed, toned, warp

scene = Scene('bedroom', 'bedroom-clear')
RAW, OUT, sheet, save, standing = scene.raw, scene.out, scene.sheet, scene.save, scene.standing
PAPER, TOP = 1672 / 1700, 189


def background():
    picture = Image.open(RAW / 'background.png').convert('RGB')
    # A longer cord for the lamp, so that Mika reaches it: the bead moves down and the cord above it is repeated.
    left, top, right, bottom, down = 370, 494, 402, 530, 44
    bead, cord = picture.crop((left, top, right, bottom)), picture.crop((left, top - down, right, top))
    picture.paste(cord, (left, top))
    picture.paste(bead, (left, top + down))
    picture = picture.crop((0, round(TOP * PAPER), 1672, 941))
    picture.save(OUT / 'background.webp', quality=90, method=6)
    print('background', picture.size, (OUT / 'background.webp').stat().st_size // 1024, 'kB')


def window():
    shut = sheet('window', (30, 120, 800, 830))
    # Left top, right top, right bottom, left bottom in scene pixels.
    left, top, right, bottom = 620, 46, 1076, 466
    corners = [((x - left) * DENSITY, (y - top) * DENSITY) for x, y in ((630, 57), (1063, 57), (1064, 457), (629, 457))]
    size = (right - left) * DENSITY, (bottom - top) * DENSITY
    save('window-shut', glazed(toned(warp(shut, corners, size), .72, (.94, .9, 1.1)), 16), (left, top, right, bottom))

    left, top, right, bottom = 520, 40, 1186, 500
    canvas = np.zeros(((bottom - top) * DENSITY, (right - left) * DENSITY, 4), 'uint8')
    for box, corners in (((820, 230, 1046, 792), ((538, 62), (652, 62), (652, 488), (538, 488))),
                         ((1410, 230, 1636, 792), ((1052, 62), (1166, 62), (1166, 488), (1052, 488)))):
        leaf = warp(sheet('window', box), [((x - left) * DENSITY, (y - top) * DENSITY) for x, y in corners], (canvas.shape[1], canvas.shape[0]))
        canvas = np.maximum(canvas, glazed(toned(leaf, .78, (.96, .92, 1.06)), 22))
    save('window-open', canvas, (left, top, right, bottom))


def things():
    night = .8, (.94, .92, 1.08)
    bed = toned(sheet('things', (30, 130, 820, 850)), *night)
    standing('bed', bed, 24, 668, 428, [(214, 330, 232, 34, .8), (30, 338, 34, 11, .85), (394, 338, 34, 11, .85), (300, 352, 90, 14, .7)], (14, 0, 14, 14), quality=90)
    satchel = toned(sheet('things', (1255, 470, 1625, 800)), *night)
    standing('satchel', satchel, 474, 640, 118, [(62, 101, 66, 12, .75)], (10, 0, 10, 10), quality=90)
    standing('bag', toned(sheet('things', (885, 130, 1190, 415)), .85), 622, 462, 90, [(45, 82, 48, 8, .55)], (5, 0, 5, 5))
    standing('cord', toned(sheet('things', (835, 645, 1240, 775)), .9), 912, 467, 114)
    standing('moth', sheet('things', (1260, 130, 1610, 395)), 922, 196, 114)


if __name__ == '__main__':
    background()
    window()
    things()
