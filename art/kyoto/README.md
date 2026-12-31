# The prints of the Kyoto skin

The skin's pictures are drawn by code, then given the look of a woodblock print. The app never runs
any of this: it only loads the finished files in `src/assets/kyoto`.

| File | What it does |
|---|---|
| `layers.cjs` | every picture, cut into the layers the app puts together. Start here |
| `seasons.cjs` | what the time of year changes: the inks of sky, hills and ground, snow on what stands there, fireworks, flowers, birds, the trays |
| `kit.cjs`, `pk.cjs`, `lib.cjs`, `tools.cjs`, `patterns.cjs` | what they are drawn with: trees, houses, stones, wood grain, skies, the things on the shelves, the cloth patterns |
| `night.cjs` | turns the inks of the day into those of the night |
| `press.py` | swelling lines, inks a little off their line, the grain of block and paper |
| `forge.cjs`, `forge.py` | the forge: a scene of its own, drawn and printed in its own way. The other night scenes are printed with its tools. The app keeps it and shows it on no night. See below |
| `festival.cjs`, `festival.py` | the timer on a summer night: the river festival, in the style of the forge. See below |
| `pond.cjs`, `pond.py` | the timer on a spring night: the temple pond. The two are drawn with the hands of `window.cjs`. See below |
| `parade.cjs`, `parade.py` | the timer on an autumn night: the ghost parade. See below |
| `window.cjs`, `window.py` | the timer on a winter night: the round window, in the style of the forge. See below |
| `catpaint.py`, `catbrush.py` | the cat in every picture of the timer, painted with a brush made of bristles. See below |
| `weather.cjs` | the snow and the cherry petals that the app lets fall. See below |
| `lantern.mjs` | the street lantern beside the next task in a small dashboard, as lines and flat colours. See below |
| `paper.py` | the fibres of the paper, `paper.webp` |
| `kanji.py` | `kanji.woff2`: Noto Serif JP cut down to the 44 characters on the signs |

To change a picture, run this in this folder. A name can end in `*`; without a name all of them are drawn.

```bash
node layers.cjs 'city*' 'garden-winter'
```

```bash
python3 press.py
```

The first needs Playwright with Chromium, the second NumPy, OpenCV and Pillow. `paper.py` also needs
SciPy, and `kanji.py` needs fontTools with Brotli. The same drawing always gives the same file.

* `seam` makes a picture run on from its foot into its head, `seamx: n` from its right edge into its left: draw it `n` wider
  than it repeats.
* A layer with `day: 1` is the same by day and by night; the others are written twice, as `-day` and `-night`.
* `mask` adds a layer that holds only a shape, `-cloth`, `-leaf` or `-roof` (snow). The app fills it with the colour of
  the project or of the season.
* The scenes are drawn whole for every season: `-spring`, `-summer`, `-autumn` and `-winter`. Smaller pieces have only a `-winter`
  of their own, with snow on them.
* Summer has inks of its own for the day: `inks` in `seasons.cjs` gives the colours of a season for the time that is being drawn. `cityInks` is the same for the city, whose autumn nights have hills in moonlight.
* What stands on the ground of the city goes through `dry` in `layers.cjs`, which stops the drawing when a place lies in the river.
* `LITE=1` before `node` draws the land of a season without its birds, its people's things and its food, to compare the two.
* The measure for the size of a print is a 2K monitor (2560 by 1440, at 100% and 125%): there no picture may be shown larger than its file.
* `s` is how many pixels of the file stand for one of the drawing. The city has 1.8, because the dashboard shows it 1.18 times as large as it is drawn.
* A new character on a sign has to be added to `kanji.py` first, or it falls back to another font.

## The forge

```bash
node forge.cjs
```

```bash
python3 forge.py
```

`forge.cjs` draws the smith, the fox spirit and their workshop in layers and lists the 28 moments of one blow in `FRAMES`. `forge.py` prints them and
writes `forge.webp`, the picture at rest, and one sheet of cells for every part that moves: fire, fox, smith, sparks, the steel by the share of the session,
and `over`, what stands in front of the steel. A cell holds only what differs from the picture at rest, and the first one is empty.

* It puts all moments together again from the finished files and stops when one does not match the whole drawing. With any word
  after its name it also writes the pairs to `work/forge/put*.png`, to compare by eye.
* It writes where the cells lie to `src/lib/forge.json`, and prints `BLOW` to copy to `src/lib/kyoto.ts`. `src/test/kyoto.test.ts` fails when they
  no longer follow the drawing.
* `PO` holds her poses. At rest (`R`, the still picture) the hammer stands on the floor. With `near` the arm next to us is drawn in front of her: a hand on the shaft always
  has an arm. `off` draws the small hammer back while the large one passes; its cell brings a bit of flame along, so such a moment has `fi: 2`.
* `low()` keeps the sparks off the faces: one that would rise in front of her or of him flies lower, and only between the two do they climb.
* A browser unpacks a sheet whole, four bytes a point, so each cell is cut as tight as it goes. None is printed smaller than the still picture: it would look blurred beside it.
* `outside()` is the open side of the forge, up to the corner post, on the night of the harvest moon. The wall begins behind the post, because her shadow needs one.
* `forge(DONE)` is the end of the session: the sword stands upright on a wooden stand on the block, its point to the ceiling and at nobody, his hands are in his lap and
  her hammer stands on the floor. `forge-done.webp` holds only what differs from the still picture.
* The scene has its own frame, so a change to the veranda does not reach it. The boards, the tray and the signs are those of the garden.

## The river festival

```
node forge.cjs            # festival.py needs its frame
node festival.cjs         # draws every part into work/forge
python3 festival.py       # packs them into src/assets/kyoto and prints the lines for src/index.css and SHOW for src/lib/kyoto.ts
```

* `festival(share)` is the whole picture at any share of the session. The app never loads that: it has the night at rest, the light on the two of them, and
  a sheet with the fireworks and their light on the water. The largest and its rocket have a second one, `festival-last.webp`, which loads shortly before the goal. The glows are a quarter of the size, because a glow has no edges.
* `festival.py` puts the parts together again at four shares and stops when they differ from the whole picture.
* `SHOW` says when each firework goes up, from small to large, and the largest only at the goal. `festival(1, 0)` is the moment it has opened, `festival(1)` the willow it sinks into.
  Of each rocket there is the whole trail, and the app lets a piece of it climb in two seconds, at the start and at the goal. The tests compare `SHOW` with the one in `src/lib/kyoto.ts`. Her tails are those of the forge, from the same function.

## The round window

```
node forge.cjs            # window.py prints with its tools
node window.cjs           # draws every step into work/forge
python3 window.py         # packs them into src/assets/kyoto and writes src/lib/window.json
```

* `room(share)` is the whole picture at any share of the session, and `at(share)` says how far the frame, the snow and the faces are.
* The order of the work stands in tables at the top of the pair: `FOX` and `HEN` (canes per step), `FOXUP` and `HENUP` (height of the snow), `ON` (the step in which a part is there), `HIS` and `HERS`
  (what the two do in each step), `CANES` and `SNOW` (what is left on the heap and in the basket). Hands are placed with `onFox` and `onHen`, in the measures of the figure they work on, so they move with it.
  Whoever moves a part has to move the hands of that step.
* The app shows it in `STEPS` steps. `window.webp` is the room before the clock starts; a step holds only the part of the window that changes, the same box for all of them.
  Whatever changes outside that box makes every file larger, so the pine and the sky stay as they are.
* `window-gone.webp` is the finished pair with nobody in the garden. It stands between the last step and the end.
* `window-done.webp` is the end, with the two of them in the room. It has a box of its own.
* `window-front.webp` is what of the two lies before the opening of the window, on a clear ground. The app lays it over the snow, which goes on falling at the end.
* `window.py` puts every step together again from the finished files and stops when one does not match the whole drawing. With any word after its name it also writes
  them to `work/forge/window-put*.png`.
* The scene has no veranda frame. The boards, the tray and the signs are those of the garden.

## Snow and petals

```bash
node weather.cjs
```

* It writes three sheets of snow, `snow-far.svg`, `snow-mid.svg` and `snow-near.svg`, and the petals in three inks, `petals-day.svg` and `petals-night.svg`. They need no print: a flake is four pixels wide.
* A sheet runs on into itself on all four sides. `SHEETS` says how large it is before it repeats, and `.snow-far`, `.snow-mid` and `.snow-near` in `src/index.css` have the same numbers.
* The app moves them, so no print of winter or spring may have snow or petals in the air. Petals that lie on the ground belong to the print.

## The cat

```
python3 catpaint.py       # paints every pose, cuts it into layers in src/assets/kyoto and writes src/lib/cat.json
```

* `catbrush.py` is the brush: `stroke` is a bundle of bristles that run out of ink, `fill` is a flat colour with a torn edge that lies a little off the line. The same drawing always gives the same file.
* `cut(part, move)` ends a layer. `move` is one of `tail`, `reach`, `blink`, `look` and `breath`, and has its keyframes in `src/index.css`.
* `AT` says where he is in each picture, how large, and whether it is night. His places are for a picture of 727 x 836.
* The eyes are a layer of their own that lies over the face for a moment: shut over open ones, or open over shut ones at the goal.

## The pond

```
node forge.cjs            # pond.py prints with its tools
node pond.cjs             # draws every part into work/forge, and the moving sheets as SVG into src/assets/kyoto
python3 pond.py           # packs them into src/assets/kyoto and writes src/lib/pond.json
```

* The parts lie on each other in this order: the pond before the first lantern (`pond.webp`), the lit cherry in the water, the lanterns, the two, the current, the shore in front, the four boughs, the petals, and the two again above the water.
* A bough is printed twice, dark and lit. The app lays the lit one over the dark one behind a mask of vertical strands, so the light can stand at any share without a file for it.
* `pond.py` puts the parts together again at the start and at the goal and stops when they differ from the whole picture. With any word after its name it also writes both into `work/forge`.
* The water's edge is in `pond.json` and as a percentage in `src/index.css`. A test compares the two.
* The current repeats: a sheet has to end on the right as it begins on the left.

## The parade

```
node forge.cjs            # parade.py prints with its tools
node parade.cjs           # draws every part into work/forge, with the way in parade.json
python3 parade.py         # packs them into src/assets/kyoto and writes src/lib/parade.json
```

* The parts lie on each other in this order: the hill in the dark (`parade.webp`), the light in the shrine, the lit maples, the lit stone lanterns, the ghosts from the first to the last, and the two who watch with the ground before them.
* `PLACES` is worked out from `WAY`: the next place is the first one from which no ghost would cover another. `ORDER` says who walks behind whom. Whoever changes the way changes how many steps a session has.
* A ghost is drawn once, round its feet and in the size of the first place, and the app makes it smaller up the hill. Below a size of .24 the app shows `parade-far.webp` instead, a dark shape with its light.
* `MAPLES` has the seven trees. Those that stand together are one part (`GROVES`), or a lit one would shine through a dark one before it.
* `parade.py` puts the parts together with everything lit and nobody on the way, and stops when they differ from the whole picture. With any word after its name it also writes both into `work/forge/parade-put.png`.
* `autumn/` has the other ideas for an autumn night, which the app does not use. `parade.cjs` takes its leaves, grass and colours from `autumn/common.cjs`.

## The street lantern

```bash
node lantern.mjs           # writes src/lib/lantern.json
```

It is no picture but paths, because it is small, stands on the paper of the app and has to change with day, night, snow and what it says. Every
part names its ink (paper, shade, roof, eave, wood, line), and `src/index.css` gives the ink its colour. The lines are straight, swell in the
middle and run a little past their corners; the colours lie a little beside them. The post is far longer than any strip, which cuts it off.
Two characters stand on the paper: 次, next, and 今, now. They are outlines from Yuji Syuku, a brush typeface under the SIL Open Font License 1.1.
Earlier versions had a glow, a cloud, fallen leaves and a cat, and looked made by a machine. What was taken away is the point of this one.
