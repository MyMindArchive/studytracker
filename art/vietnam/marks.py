"""The two marks of the flat brush: the end of a bar and the row one stands on. Writes brush-bar.svg and brush-row.svg."""
import os

OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), "../../src/assets/vietnam")
for name, w, h, m, fy, sc, seed in (("brush-bar", 300, 12, 1.4, 0.35, 4, 3), ("brush-row", 196, 38, 2.6, 0.14, 5, 7)):
    open(f"{OUT}/{name}.svg", "w").write(
        f'<svg xmlns="http://www.w3.org/2000/svg" width="{w}" height="{h}" viewBox="0 0 {w} {h}" preserveAspectRatio="none">'
        f'<filter id="e" x="0" y="0" width="1" height="1"><feTurbulence type="fractalNoise" baseFrequency=".03 {fy}" numOctaves="3" seed="{seed}"/>'
        f'<feDisplacementMap in="SourceGraphic" scale="{sc}" xChannelSelector="R" yChannelSelector="G"/></filter>'
        f'<g filter="url(#e)"><path d="M0 0H{w}V{h}H0Z" fill="none"/><rect x="{m}" y="{m}" width="{w - 2 * m}" height="{h - 2 * m}" rx="{m}" fill="#fff"/></g></svg>\n'
    )
