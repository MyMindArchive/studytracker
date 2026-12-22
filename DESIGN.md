# Design rules

How StudyTracker decides what a screen looks like. Each rule comes from one of nine
books. They were read through published summaries, notes and excerpts, not cover to
cover, so where the book itself says otherwise, the book wins.

## Rules

1. **Five text sizes: 12, 14, 18, 24, 36.** All are steps of the printers' scale, and
   nothing is smaller than 12px. Tailwind's own sizes are switched off in `src/index.css`,
   and `src/test/design.test.ts` fails if another size appears. Only the timer's digits
   stand outside the scale. (Bringhurst, Müller-Brockmann)
2. **Show the data first.** A number comes back on the same screen only where it answers
   another question. Decoration is allowed where there is no data, such as an empty screen, and
   never next to it in the same strength. (Tufte)
3. **Same scale, same meaning.** Bars in one card share one scale, so twice as long is
   twice as much. Charts of the same thing share their axes and stand side by side instead
   of on top of each other. (Tufte)
4. **The ink matches the number.** One lit pane of the pyramid is one percent. All rings
   of the disc have the same area, because rings of equal width make the outer one look
   further along than it is. (Tufte)
5. **Always answer "compared to what".** Hours stand against a target, pace against the
   pace the deadline needs, hours spent against work done. (Tufte)
6. **Pick the mark by the kind of data.** Length and position for amounts, light to dark
   for order, hue for which project. A dot in a project's colour means that project and
   nothing else. (Bertin)
7. **Judge a colour by its neighbours.** Two colours of equal lightness melt together at
   the edge, so touching projects are parted by a line. The same effect is used on purpose
   for the ground of the disc: four hues of one lightness read as one quiet surface.
   (Albers)
8. **Red is for trouble.** A colour means what people agreed it means, so red marks a
   missed or missing deadline, a high priority and deleting, and nothing neutral. The
   Louvre skin's house red is darker and stays on surfaces and controls, never on a result
   that could then be read as bad news. The Press skin breaks this on purpose: it prints in
   one red. (Pastoureau)
9. **The words beside a picture decide how it is read.** Every card's title is followed by
   what it found, not by how it was made. The wording lives in `src/lib/findings.ts`.
   (Berger)
10. **Let the value carry its label.** "2.3h of 6h", "68h studied in total", not a label
    in one corner and a number in another. Make something stand out by quieting what is
    around it. (Wathan and Schoger)
11. **One grid.** Cards sit on twelve columns, numbers align right, and projects keep the
    order of the opening card wherever deadlines are compared. The grid helps and does not
    guarantee anything. (Müller-Brockmann)
12. **Then look, and adjust until it is right.** Rules find faults. They do not finish a
    picture. (Gombrich)

France enters through type, colour and one figure that carries data: Garamond, the red of
the galleries, the discs painted in Paris in the 1910s, the pyramid. Not through pictures
of French things.

## Books and what was read about them

| Book | Read |
|---|---|
| Robert Bringhurst, *The Elements of Typographic Style* | [Web Typography on the measure](https://webtypography.net/2.1.2), [The typographic scale](https://spencermortensen.com/articles/typographic-scale) |
| Josef Müller-Brockmann, *Grid Systems in Graphic Design* | [excerpt on the grid as an aid](https://openlab.citytech.cuny.edu/langecomd3504fa2019/files/2018/10/MullerBrockmann_Grid_Des-Phil.pdf), [Grid (graphic design)](https://en.wikipedia.org/wiki/Grid_(graphic_design)) |
| Edward Tufte, *The Visual Display of Quantitative Information* | [course notes](https://faculty.cc.gatech.edu/~stasko/7450/16/Notes/tufte.pdf), [Pew on small multiples](https://www.pewresearch.org/decoded/2018/12/20/how-pew-research-center-uses-small-multiple-charts/) |
| Jacques Bertin, *Semiology of Graphics* | [guide to the visual variables](https://axismaps.com/guide/visual-variables), [sample chapter](https://www.esri.com/content/dam/esrisites/en-us/esri-press/pdfs/semiology-graphics-diagrams-networks-maps-sample-chapter.pdf) |
| Josef Albers, *Interaction of Color* | [The Marginalian](https://www.themarginalian.org/2013/08/16/interaction-of-color-josef-albers-50th-anniversary/), [paper on equal light intensity](https://freight.cargo.site/m/J1982316801388576109994382215020/Nader-Sadoughi-AIC2024-Paper.pdf) |
| Michel Pastoureau, *Blue: The History of a Color* | [publisher's page](https://press.princeton.edu/isbn/9780691251356), [review excerpt](https://muse.jhu.edu/article/46397) |
| John Berger, *Ways of Seeing* | [study notes](https://pzwiki.wdka.nl/mediadesign/John_Berger_-_Ways_of_Seeing), [overview](https://www.ebsco.com/research-starters/literature-and-writing/ways-seeing-john-berger) |
| Adam Wathan and Steve Schoger, *Refactoring UI* | [the authors' chapter on labels](https://www.refactoringui.com/previews/labels-are-a-last-resort), [book summary](https://sglavoie-github-io.pages.dev/posts/2023/09/09/book-summary-refactoring-ui/) |
| E. H. Gombrich, *The Story of Art* | [introduction, edited by the publisher](https://www.phaidon.com/blogs/phaidon-archive/phaidon-s-15-minute-art-lesson-the-point-and-pitfalls-of-art-by-e-h-gombrich) |

On rings of equal width: [why the outer bar misleads](https://www.domo.com/learn/charts/radial-bar-chart).
