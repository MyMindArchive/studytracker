# The gouache of the Vietnam skin

The skin's pictures are drawn by code, stroke by stroke, and then pressed into small files. The app never runs any of this: it only
loads the finished files in `src/assets/vietnam` and the numbers in `src/lib/vietnam.json`.

| File | What it does |
|---|---|
| `layers.cjs` | every picture, cut into the layers the app puts together. Start here |
| `gouache.cjs` | what they are drawn with: the brush, water, light on water, leaves, lanterns, boats |
| `bicycle.cjs` | flowers, bunches and the bicycle; the timer by day |
| `river.cjs` | the river of Hoi An; the timer by night |
| `street.cjs` | the dashboard by day: wall, door, bougainvillea, the bicycles; also the flower field, the buckets, the menu and the page |
| `lilies.cjs` | the dashboard by night: pond, lilies, boats and the shore |
| `road.cjs` | the pass above the sea and its riders, by day and by night |
| `bay.cjs` | the bay with the basket boats, the small boat of today, the menu by night |
| `press.py` | lays the grain of the paper on, cuts the steps out, writes the files and `vietnam.json` |
| `marks.py` | the two brush strokes that shape a bar and a row of the menu, as SVG |

To change a picture, draw its layers and press the part it belongs to. A name can end in `*`; without a name all layers are drawn, in a bit
over a minute. The parts of `press.py` are `timer_day`, `timer_night`, `wall`, `bikes`, `lilies`, `focus`, `inbox` and `frame`.

```bash
RAW=/tmp/raw node art/vietnam/layers.cjs 'pass-*'
```

```bash
RAW=/tmp/raw python3 art/vietnam/press.py focus
```

It needs [Playwright](https://playwright.dev) with Chromium for the first step, and NumPy, SciPy and Pillow for the second. The same drawing
always gives the same file.

* *Steps.* A picture is drawn with nothing open, then with one bunch or lantern open, then with two, and so on. `press.py` compares
  each drawing with the one before, cuts out what has changed and puts all of these pieces side by side on one sheet (`-steps`). The app lays the first so
  many over the closed picture. `vietnam.json` says where each piece belongs.
* *The bicycles of the projects* begin with empty baskets. `SM` in `street.cjs` lists the ten bunches in the order in which they are loaded.
* *Glow.* Light on the water is a layer of its own, and the app shows as much of it as lanterns burn.
* *Dyed.* What takes the colour of a project is two files: the paint without a colour, and `-shape`, where the colour goes under it.
* The rings of lilies are cut by the app. `RINGS` in `src/lib/vietnam.ts` has the same numbers as `lilies.cjs`: change both together.
* A new picture has to be named in the "Skin: Vietnam" part of `src/index.css`, or `src/test/design.test.ts` fails.
