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
   further along than it is. The water in an arch or in the timer's basin covers its share
   of the opening, not of its height, because an arch narrows towards the top. The Eiffel
   Tower is read against a level line, so there it is the height that counts. (Tufte)
5. **Always answer "compared to what".** Hours stand against a target, pace against the
   pace the deadline needs, hours spent against work done. (Tufte)
6. **Pick the mark by the kind of data.** Length and position for amounts, light to dark
   for order, hue for which project. A dot in a project's colour means that project and
   nothing else. (Bertin)
7. **Judge a colour by its neighbours.** Two colours of equal lightness melt together at
   the edge, so touching projects are parted by a line. The same effect is used on purpose
   for the glass of the pyramid and the ground of the disc: tones this close to each other
   read as one quiet surface. (Albers)
8. **Red is for trouble.** A colour means what people agreed it means, so red marks a
   missed or missing deadline, a high priority and deleting, and nothing neutral. New
   projects are never given red by the app. The Louvre skin's house red is darker and stays
   on surfaces and controls, never on a result that could then be read as bad news.
   (Pastoureau)
9. **The words beside a picture decide how it is read.** Every card's title is followed by
   what it found, not by how it was made. The wording lives in `src/lib/findings.ts`.
   (Berger)
10. **Let the value carry its label.** "2.3h of 6h", "68h studied in total", not a label
    in one corner and a number in another. Make something stand out by quieting what is
    around it. (Wathan and Schoger)
11. **One grid.** Cards sit on twelve columns, numbers align right, and projects keep the
    order of the opening card wherever deadlines are compared. The grid helps and does not
    guarantee anything. (Müller-Brockmann)
12. **Finished steps back, next steps forward.** A full bar would be the longest mark on the
    screen, so finished rows are faded. Every way in to the app offers the next task with a
    button that starts it, and that button looks the same everywhere. (Wathan and Schoger)
13. **Then look, and adjust until it is right.** Rules find faults. They do not finish a
    picture. (Gombrich)

France enters through type, colour and figures that carry data, never through a picture
that says nothing about the work.

* **Louvre**: Garamond, the red of the galleries, the pyramid.
  * *One size for what is compared.* The small pyramids are the projects and all have one size.
    The large one is all work together, lit in the gilt that no project uses. (Tufte)
  * *Priority in slate.* The house is red already, so an order drawn in reds would hide a missed
    deadline. It runs from light to dark in the grey of the roofs. (Bertin, Pastoureau)
* **Paris**: zinc grey, with the blue hour painted on it like a printed poster.
  * *A quiet ground, one painted picture.* The page is the grey of the roofs, with a little of
    the blue in it, because plain grey next to blue looks dead. Blue is kept for what is
    painted or pressed: the poster, the menu, the timer's dial, buttons. A colour
    looks strongest beside a neutral one, so it needs less room. (Albers, Wathan and Schoger)
  * *Red once.* The only red in this skin is a project past its deadline, on the dashboard.
    Late tasks, short projections and warnings are amber, and a late one is filled in so that it
    does not look like one due tomorrow. Deleting is plain ink, and priority
    runs from light to dark in one blue, because it is an order. A project can still be given
    red by hand. (Pastoureau, Bertin)
  * *One warm light.* The lamps: the lit part of the tower, today's arch in the menu and the
    water marks in the timer. (Müller-Brockmann)
  * *The picture is the chart.* The tower is all work together, lit from the ground up to the
    share that is done. Each arch of the bridge is one project and its water is what is done,
    paler up to where the pace lands it. The small bridge at the foot of the menu is the last seven days
    against the daily target, seven arches like the
    [Pont des Arts](https://www.napoleon.org/en/magazine/places/pont-des-arts-bridge/). The
    timer's basin is today, and a count-up lights a small second tower up
    to its goal. Parisians have read the Seine against a statue for a long time:
    [the Zouave of the Pont de l'Alma](https://www.paris.fr/pages/une-vie-en-seine-le-zouave-barometre-de-la-montee-des-eaux-34985).
    (Tufte, Berger)
  * *One piece of iron.* The menu has the blue of the bridge's deck and touches it, so the
    dashboard reads as one picture and not as a picture beside a menu. The open screen is an
    arch cut through to the page. (Müller-Brockmann)
  * *A French letter.* Headings are narrow and tall like poster lettering, set in
    [Bricolage Grotesque](https://ateliertriay.github.io/bricolage/), drawn in France with
    Roger Excoffon's Antique Olive in mind. It has the Vietnamese letters. (Bringhurst)
  * *Space instead of boxes.* Cards have no frame, only a strip of metal on top. (Wathan and
    Schoger)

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
