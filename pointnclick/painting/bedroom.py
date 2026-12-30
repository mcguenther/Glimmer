"""Build the bedroom's pictures from the painted sheets in `assets-src/pointnclick/raw/bedroom/`: python3 pointnclick/painting/bedroom.py

Prints the boxes for `scene.json`. The sheets are 1672 wide for 1700 scene pixels; the scene begins 189 scene pixels below their top.
"""
import numpy as np
from PIL import Image, ImageDraw, ImageFilter

from sheets import DENSITY, Scene, glazed, toned, warp

scene = Scene('bedroom')
RAW, OUT, sheet, save, standing = scene.raw, scene.out, scene.sheet, scene.save, scene.standing
PAPER, TOP = 1672 / 1700, 189


def background():
    picture = Image.open(RAW / 'background-1.png').convert('RGB')
    # The doorway was painted again, larger: its stairs lead down. The seam runs through the wooden frame.
    left, top, right, bottom = 1382, 300, 1672, 735
    door = Image.open(RAW / 'doorway-1.png').convert('RGB').resize((right - left, bottom - top), Image.LANCZOS)
    mask = Image.new('L', (picture.width * 2, picture.height * 2))
    outline = [(1444, 684), (1428, 560), (1426, 480), (1434, 430), (1454, 390), (1486, 362), (1530, 349), (1576, 356), (1612, 384),
               (1634, 424), (1641, 470), (1638, 540), (1626, 610), (1624, 684)]
    ImageDraw.Draw(mask).polygon([(x * 2, y * 2) for x, y in outline], fill=255)
    mask = mask.resize(picture.size, Image.LANCZOS).filter(ImageFilter.GaussianBlur(3)).crop((left, top, right, bottom))
    picture.paste(door, (left, top), mask)
    picture = picture.crop((0, round(TOP * PAPER), 1672, 941))
    picture.save(OUT / 'background.webp', quality=88, method=6)
    print('background', picture.size, (OUT / 'background.webp').stat().st_size // 1024, 'kB')


def window():
    shut = sheet('window', (0, 100, 815, 840))
    # The painted opening leans: left top, right top, right bottom, left bottom in scene pixels.
    left, top, right, bottom = 628, 44, 1076, 462
    corners = [((x - left) * DENSITY, (y - top) * DENSITY) for x, y in ((636, 48), (1062, 52), (1069, 455), (634, 455))]
    size = (right - left) * DENSITY, (bottom - top) * DENSITY
    save('window-shut', glazed(toned(warp(shut, corners, size), .8, (.96, .9, 1))), (left, top, right, bottom))

    left, top, right, bottom = 520, 40, 1186, 500
    canvas = np.zeros(((bottom - top) * DENSITY, (right - left) * DENSITY, 4), 'uint8')
    for box, corners in (((815, 200, 1030, 800), ((538, 62), (652, 62), (652, 488), (538, 488))),
                         ((1450, 200, 1672, 800), ((1052, 60), (1166, 60), (1166, 486), (1052, 486)))):
        leaf = warp(sheet('window', box), [((x - left) * DENSITY, (y - top) * DENSITY) for x, y in corners], (canvas.shape[1], canvas.shape[0]))
        canvas = np.maximum(canvas, glazed(toned(leaf, .84, (.98, .92, 1)), 22))
    save('window-open', canvas, (left, top, right, bottom))


def things():
    bed = toned(sheet('things', (20, 130, 900, 800)), .8, (.93, .9, 1.04))
    standing('bed', bed, 24, 668, 428, [(214, 288, 232, 34, .8), (30, 284, 34, 11, .85), (394, 284, 34, 11, .85), (310, 306, 62, 14, .7), (360, 317, 62, 13, .7)], (14, 0, 14, 14))
    standing('bag', toned(sheet('things', (940, 90, 1270, 400)), .9), 622, 462, 84, [(42, 79, 46, 8, .55)], (5, 0, 5, 5))
    standing('cord', toned(sheet('things', (970, 580, 1490, 740)), .95), 912, 467, 114)
    standing('moth', sheet('things', (1290, 100, 1640, 390)), 922, 196, 114)


if __name__ == '__main__':
    background()
    window()
    things()
