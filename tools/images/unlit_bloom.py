"""Take the glow out of the painted lantern bloom: python3 tools/images/unlit_bloom.py

Writes tools/playtest-p1/garden/unlit.webp, a patch for the box in GardenLight.vue. Warm, bright pixels lose their
light and most of their colour; the edge fades out, so the patch blends with the picture. No new artwork.
"""
from pathlib import Path

import numpy as np
from PIL import Image, ImageFilter

ROOT = Path(__file__).resolve().parents[2]
BOX = (380, 700, 820, 1060)  # exclusive end; GardenLight.vue uses inclusive pixels
room = ROOT / "public/missions/small-misunderstanding/rooms/arboretum"
scene = Image.open(room / "scene.webp").convert("RGB").crop(BOX)
pixels = np.asarray(scene, float) / 255
grey = pixels @ [0.3, 0.59, 0.11]
# How far a pixel is above the light of the leaves around it.
glow = np.clip((grey - 0.2) / 0.5, 0, 1)[..., None]
cool = grey[..., None] * np.array([0.92, 1.0, 0.98])
dim = (pixels * 0.45 + cool * 0.55) * (1 - 0.52 * glow)
height, width = grey.shape
y, x = np.mgrid[0:height, 0:width]
distance = np.hypot((x - width / 2) / (width / 2), (y - height / 2) / (height / 2))
alpha = np.clip((1 - distance) / 0.28, 0, 1)
patch = np.dstack([dim, alpha])
Image.fromarray((patch * 255).round().astype("uint8"), "RGBA").save(ROOT / "tools/playtest-p1/garden/unlit.webp", quality=88)
