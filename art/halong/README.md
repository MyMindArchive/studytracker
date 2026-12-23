# The lacquer pictures of the Ha Long Bay skin

The skin's pictures are drawn by code that imitates how a lacquer panel is made: gold leaf laid in sheets, eggshell
inlay, rings where layers are sanded down. The app never runs any of this: it only loads the finished files in
`src/assets/halong`.

| File | What it does |
|---|---|
| `layers.py` | every picture, cut into the layers the app puts together. Start here |
| `kit.py` | what they are drawn with: the ground, sky, sea, hills, eggshell, brush lines, and `NIGHT`, which turns the inks of the day into those of black lacquer |
| `rocks.py` | the outlines, cracks and scrub of the two Trong Mai rocks, traced from photographs |

To change a picture, run this in this folder. A name can end in `*`; without a name all of them are drawn, in about half a
minute.

```bash
python3 layers.py 'coast*' 'boat-2-*'
```

It needs NumPy and Pillow. The same drawing always gives the same file.

* A layer marked `BOTH` is written twice, as `-day` and `-night`; one marked `ONCE` is the same by day and by night.
* A boat is five files: `plain` (the boat with bare sails), `main` and `fore` (only the shapes of its sails), `dye` (what lacquer does to
  the colour: shades, gold veins, battens) and `water` (the reflection of the sails). The app fills the shapes with the colour of
  the project, up to the percentage.
* `src/lib/halong.ts` knows the same curves of the sails, to cut the colour at the right height. Redraw a sail and it has to follow;
  `src/test/figures.test.ts` checks the rest.
* A new picture has to be named in the "Skin: Ha Long Bay" part of `src/index.css`, or `src/test/design.test.ts` fails.
