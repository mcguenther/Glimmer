# Workshop: enlarged pictures

**`scene.webp` and the item patches ship enlarged** ([#86](https://github.com/mcguenther/Glimmer/issues/86),
2026-12-23): 3096×1728 instead of 2752×1536 (factor 9/8), because of the camera close-up on Flick. This room is part of
the published game. `room.json` keeps counting in 2752×1536; `scene-1376.webp`, masks, sprites and icons are unchanged.
There is no larger painting: the model painted at 2752×1536.

To repeat it, start from the pictures at their original size (git history, commit `12780be`), never from the shipped
ones. Copy each `items/<id>/patch.webp` to `<in>/<id>.webp`, so the results get different names, and pass every patch
with the first two numbers of its `patch` box in `room.json`:

```
uv run tools/images/upscale.py <in>/scene.webp --apply plksr --width 3096 --out <folder> --patch <in>/door-shim.webp@692,1203 ...
```

Then cut the alpha of the `sorry-card` patch back to its old value inside the mask of the `tiny-top-hat`. Otherwise
collecting both paints a sliver of the hat back in. A new paint-in export writes 2752 px pictures again.
