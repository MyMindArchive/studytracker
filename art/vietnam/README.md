# The embroidery of the Vietnam skin

The skin's pictures are drawn by code and then laid in thread, stitch by stitch. The app never runs any of this: it only loads
the finished files in `src/assets/vietnam`.

| File | What it does |
|---|---|
| `layers.py` | every picture, cut into the layers the app puts together. Start here |
| `thread.py` | turns a drawing into stitches, into the pencil lines under them, or into thread that waits for a colour. Also weaves the silk |
| `things.py` | what the scenes are drawn with: lotus, pagoda, palms, houses, lanterns, boats, people, carp and dragon |

The brush, the noise and the hills come from `../halong/kit.py`, so a change there can change these pictures too.

To change a picture, run this in this folder. A name can end in `*`; without a name all of them are drawn, in about a minute.

```bash
python3 layers.py 'lotus*' pagoda
```

It needs NumPy, Pillow and OpenCV (`opencv-python-headless`). The same drawing always gives the same file.

* `picture` is stitched whole on clear silk, `bed` fills its frame, `plan` is only the pencil lines. A plan is a shape: the app fills it with
  pencil by day and with chalk by night, and cuts the stitched picture over it at the percentage.
* `way` and `shape` are for whatever takes the colour of a project. The drawing is stitched once with black and once with white in
  the place of that colour, and the difference is how much of it comes through. The app lays the colour under the thread.
* A layer marked `BOTH` is written twice, as `-day` and `-night`; one marked `ONCE` is the same by day and by night.
* At night a scene goes through `moonlit`. What shines itself, the moon, the windows and the lamps, has its own inks: `MOON`, `PAGODA_LIT`, `LAMPLIT`.
* `src/lib/vietnam.ts` knows where the ground of the terraces is and where the silk of a lantern begins. After a change to those,
  `python3 layers.py numbers` prints them again.
* A new picture has to be named in the "Skin: Vietnam" part of `src/index.css`, or `src/test/design.test.ts` fails.
