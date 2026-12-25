# The prints of the Kyoto skin

The skin's pictures are drawn by code, then given the look of a woodblock print. The app never runs
any of this: it only loads the finished files in `src/assets/kyoto`.

| File | What it does |
|---|---|
| `layers.cjs` | every picture, cut into the layers the app puts together. Start here |
| `seasons.cjs` | what the time of year changes: the inks of sky, hills and ground, snow, fireworks, flowers, birds, the trays |
| `kit.cjs`, `pk.cjs`, `lib.cjs`, `tools.cjs`, `patterns.cjs` | what they are drawn with: trees, houses, stones, wood grain, skies, the things on the shelves, the cloth patterns |
| `night.cjs` | turns the inks of the day into those of the night |
| `press.py` | swelling lines, inks a little off their line, the grain of block and paper |
| `forge.cjs`, `forge.py` | the timer on an autumn night: a scene of its own, drawn and printed in its own way. See below |
| `paper.py` | the fibres of the paper, `paper.webp` |
| `kanji.py` | `kanji.woff2`: Noto Serif JP cut down to the 32 characters on the signs |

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
* Summer has inks of its own for the day: `inks` in `seasons.cjs` gives the colours of a season for the time that is being drawn.
* What stands on the ground of the city goes through `dry` in `layers.cjs`, which stops the drawing when a place lies in the river.
* `LITE=1` before `node` draws the land of a season without its birds, its people's things and its food, to compare the two.
* `s` is how many pixels of the file stand for one of the drawing. The city has 1.8, because the dashboard shows it 1.18 times as large as it is drawn.
* A new character on a sign has to be added to `kanji.py` first, or it falls back to another font.

## The forge

```bash
node forge.cjs
```

```bash
python3 forge.py
```

`forge.cjs` draws the smith, the fox spirit and their workshop in layers and lists the 26 moments of one blow in `FRAMES`. `forge.py` prints them and
writes `forge.webp`, the picture at rest, and one strip of cells for every part that moves: fire, fox, smith, sparks, the steel by the share of the session,
and `over`, what stands in front of the steel. A cell holds only what differs from the picture at rest, and the first one is empty.

* It puts all moments together again from the finished files and stops when one does not match the whole drawing. With any word
  after its name it also writes the pairs to `work/forge/put*.png`, to compare by eye.
* It prints two things to copy: the places of the strips for `src/index.css`, and `BLOW` for `src/lib/kyoto.ts`. `src/test/kyoto.test.ts` fails when they
  no longer follow the drawing.
* The scene has its own frame, so a change to the veranda does not reach it. The boards, the tray and the signs are those of the garden.
