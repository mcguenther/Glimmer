# Speaking figures: Codex trial

Painted for the conversations of the adventure preview, 2026-12-22. The owner approved four pictures and all four calls
succeeded at the first attempt. The PNG files here are the unmodified tool output. Whether they are good enough for a
release is a separate owner decision.

| Picture | Size | Key colour | Used as |
| --- | --- | --- | --- |
| [register.png](register.png) | 1024×1536 | green | Register, hanging in the Cabinet |
| [ranke.png](ranke.png) | 1024×1536 | magenta | Ranke, growing in the Arboretum |
| [pip.png](pip.png) | 1536×1024 | magenta | Pip, guest beside the card |
| [horn.png](horn.png) | 1024×1536 | magenta | The ship: guest beside the card, and over the small horn in the lower corridor |

Same tool and sign-in as the [lower corridor](../lower-corridor.md). The four calls moved the 5-hour window from 16% to 20%
and the weekly window from 73% to 74%. No API key, no credits.

Attached to each call: a flat sketch of the figure drawn in code, and a room as style reference (Cabinet, Arboretum,
Workshop). For the horn: an enlarged detail of `lower-corridor.png`. The sketches are not in the repository.

## Cutting

From the repository root. `<out>` is a new folder; the results are the files in `tools/playtest-p1/figures/`
(`horn-body.webp` is `horn.webp` there). Register's hanging arm was split on 2026-12-23 from the same picture: the ball
turns with the lower rod and hides the end of the upper one.

```bash
python tools/images/codex_cutout.py assets-src/stillgrund/figures/register.png green <out> register \
  "arm-left:40,760 180,760 262,930 285,935 303,952 303,975 262,1080 290,1260 200,1260 40,900|!c=295,948,25" \
  "arm-right:680,680 940,680 940,1030 740,1030 700,985 686,965 686,935 712,925 740,890 690,880|!c=694,951,25" \
  "head:c=495,574,208|686,500 700,470 690,340 880,340 880,520 740,520 720,550 690,545|!430,745 560,745 560,785 430,785|!475,362 545,362 545,400 475,400" \
  "rod-upper:400,0 700,0 700,110 640,158 584,184 560,190 400,60" \
  "rod-lower:c=627,200,50|480,372 575,225 660,240 560,380"
python tools/images/codex_cutout.py assets-src/stillgrund/figures/ranke.png magenta <out> ranke \
  "arm-left:215,770 380,775 470,830 512,882 490,890 400,925 215,850|!c=496,880,15" \
  "arm-right:524,856 523,822 550,745 590,690 800,700 800,760 660,870 545,862|!c=532,854,14" \
  "head:150,20 870,20 870,375 725,395 725,520 645,612 560,621 440,621 350,602 280,520 280,375 150,375"
python tools/images/codex_cutout.py assets-src/stillgrund/figures/pip.png magenta <out> pip \
  "rotor-left:290,165 765,165 765,239 290,239" "rotor-right:768,165 1240,165 1240,239 768,239"
python tools/images/codex_cutout.py assets-src/stillgrund/figures/horn.png magenta <out> horn
```

## Everything else is code

- Joints, eyes, mouth lights and motion: `SceneFigure.vue`. Places in the rooms and the camera: `stage.js`.
- Schwelle is the painted Core door. Only her eyes and her handle are drawn in code.
- The horn in the lower corridor covers the painted one. Its foot fades into the painting just above the armrest, because
  the painted foot already stands behind the armrest with the right shadow.
- The crystal in the Core is part of the room picture. `CrystalLight.vue` lights up its painted facets.
- Flick is the small fabricator painted on the bench in the Workshop. Only its eyes and the light in its tray are drawn in code.

## Prompts

### Register

```text
Hand-painted digital illustration typical of premium hidden-object adventure games, soft painterly brushwork, warm cinematic lighting, high detail. No people, no text, no letters, no labels, no numbers anywhere. Tall portrait format 2:3.

Paint ONE single game character as an isolated cut-out figure on a perfectly flat, uniform, pure green background (#00FF00).

Image 1 is a rough flat sketch of the character. Keep its design, proportions, pose and the position of every part. Replace the flat vector look completely with rich painting.
Image 2 is the room the character belongs to. Use it only for the way things are painted: brushwork, aged brass, warm wood, shading, warm lamp light from above. Do not paint the room.

The character: Register, a small, fussy, lovable archivist machine that hangs from the ceiling. From top to bottom:
- a jointed brass arm that comes down from the very top edge of the picture, bends once at a ball joint and holds the head;
- a round brass head like an old magnifying lens or a ship's porthole, with one very large round lens. The lens is plain, dark, empty glass: no pupil, no iris, no light, no reflection of a face, only a faint soft sheen at the rim. A small brass eyelid shade covers its upper edge and gives a slightly strict look. A small extra magnifying glass on a short hinge at the upper right of the head;
- a short brass neck with three small speaker slits;
- a body that is a small, worn wooden card-index cabinet with brass edges: two narrow brass-rimmed slots at the top, a blank card sticking out of the left one, and two little drawers with blank label frames and round knobs;
- two thin jointed brass arms. The left one hangs down and holds a large white quill. The right one is raised and holds one blank cream card.

Important for cutting the figure into moving parts: both arms, the quill and the card stand clearly away from the body, with green background visible between them and the body. Nothing overlaps except at the shoulder joints. The whole figure is visible with a small margin at the left, right and bottom.

Background: only flat #00FF00, no gradient, no floor, no shadow on the background, no glow, no texture. No green anywhere on the figure. Clean, crisp outer edges.

Avoid: photorealism, 3D render look, black ink outlines, flat vector shapes, human face, second eye, writing on cards or labels, frames, borders.
```

### Ranke

```text
Hand-painted digital illustration typical of premium hidden-object adventure games, soft painterly brushwork, warm cinematic lighting, high detail. No people, no text, no letters, no labels, no numbers anywhere. Tall portrait format 2:3.

Paint ONE single game character as an isolated cut-out figure on a perfectly flat, uniform, pure magenta background (#FF00FF).

Image 1 is a rough flat sketch of the character. Keep its design, proportions, pose and the position of every part. Replace the flat vector look completely with rich painting.
Image 2 is the room the character belongs to. Use it only for the way things are painted: brushwork, foliage, copper, soft yellow-green daylight from above. Do not paint the room.

The character: Ranke, a patient, curious garden machine that has grown together with a plant. From top to bottom:
- a crown of five fresh green leaves behind the head;
- a rounded, dented old copper head made from the rose of a large watering can. Its front is one oval, dark copper-brown plate with a ring of small sprinkler holes along the rim. The middle of the plate is completely plain and empty: no eyes, no mouth, no light. A little green patina and a few tiny moss tufts on the copper;
- a sturdy, gently curved green vine as neck and body, with a thin copper pipe winding around it;
- two large leaves in the upper half of the vine that work like arms, one stretched to the left, one raised to the right;
- two smaller leaves and a few fine curling tendrils further down. The vine ends in a clean cut at the lower edge of the picture.

Important for cutting the figure into moving parts: the two arm leaves stand clearly away from the head and from each other, with magenta background visible between them and the head. The whole figure is visible with a small margin at the left, right and top.

Background: only flat #FF00FF, no gradient, no pot, no soil, no floor, no shadow on the background, no glow, no texture. No pink or purple anywhere on the figure. Clean, crisp outer edges.

Avoid: photorealism, 3D render look, black ink outlines, flat vector shapes, human face, flower petals, eyes, frames, borders.
```

### Pip

```text
Hand-painted digital illustration typical of premium hidden-object adventure games, soft painterly brushwork, warm cinematic lighting, high detail. No people, no text, no letters, no labels, no numbers anywhere. Landscape format 3:2.

Paint ONE single game character as an isolated cut-out figure on a perfectly flat, uniform, pure magenta background (#FF00FF).

Image 1 is a rough flat sketch of the character. Keep its design, colours, proportions and the position of every part. Replace the flat vector look completely with rich painting.
Image 2 is a room of the same ship. Use it only for the way things are painted: brushwork, metal surfaces, shading. Do not paint the room.

The character: Pip, a small, cheeky, self-important flying scanner drone, a companion everybody likes. He consists of:
- a plump, egg-shaped body lying on its side, dark navy-blue enamelled metal with a few friendly scratches, small rivets and one slightly crooked patch plate;
- a bright turquoise band running around the front of the body like a rim;
- in the middle one very large round lens in a steel ring. The lens is plain, dark, empty glass: no pupil, no iris, no light, only a faint soft sheen at the rim;
- three tiny turquoise signal lamps in a row below the lens;
- two short steel masts on top, each with one flat rotor seen from the side, as thin solid metal blades with small hubs, not blurred.

He is seen straight from the front. The rotors stand clearly above the body, with magenta background visible between rotors and body. The whole figure is visible with a small margin on all sides.

Background: only flat #FF00FF, no gradient, no floor, no shadow on the background, no glow, no motion blur, no texture. No pink or purple anywhere on the figure. Clean, crisp outer edges.

Avoid: photorealism, 3D render look, black ink outlines, flat vector shapes, human face, second eye, arms, legs, frames, borders.
```

### The ship's horn

```text
Hand-painted digital illustration typical of premium hidden-object adventure games, soft painterly brushwork, warm cinematic lighting, high detail. No people, no text, no letters, no labels, no numbers anywhere. Tall portrait format 2:3.

Paint ONE single object as an isolated cut-out on a perfectly flat, uniform, pure magenta background (#FF00FF).

Image 1 is an enlarged, blurry detail of an existing painting. It shows a brass speaking horn on a wall. Paint exactly this horn again in high resolution: same shape, same angle, same proportions, same golden brass colour, same painting style. Leave out everything else in the detail: no wall, no cushions, no bench, no books, no shelf.

The horn, through which a friendly old spaceship speaks to its guests:
- a large, elegant funnel opening to the right, seen at an angle as an upright oval, with a thick rolled rim;
- the inside of the funnel is dark, warm brass that fades into deep shadow. It is plain and empty: no light, no glow, no turquoise, no stripes;
- behind the funnel a curved neck with a collar, and a round loop-shaped tube as a handle at the left;
- below the collar a thick, fluted, S-shaped brass stem with one small curled ornament at the left. The stem runs down to the lower edge of the picture;
- fine painted detail: soft highlights, a few dents, slightly darker brass in the grooves.

The whole object is visible with a small margin at the left, right and top. Magenta background is visible inside the loop-shaped handle.

Background: only flat #FF00FF, no gradient, no shadow on the background, no glow, no texture. No pink or purple reflections on the brass. Clean, crisp outer edges.

Avoid: photorealism, 3D render look, black ink outlines, flat vector shapes, gramophone box, musical instrument keys, frames, borders.
```
