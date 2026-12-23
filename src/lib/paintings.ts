import { dice } from "./dice";
import { PANES, PYRAMID_H, PYRAMID_LEAD, PYRAMID_W } from "./pyramid";

/**
 * One touch of a picture: a shape filled with `ink`, or a line `line` wide. With `to` the ink runs from the
 * top of the shape to its foot. A picture is a list of them from the back to the front, and all three states
 * of a canvas (chalk, underpaint, paint) are drawn from the same list, so they fit onto each other.
 */
export interface Touch {
  ink: string;
  d: string;
  to?: string;
  line?: number;
  /** leaves, flowers, clouds: in chalk they are scribbled, not outlined one by one */
  loose?: boolean;
  /** shadows and glints that come with the colour: a drawing would only get crowded */
  late?: boolean;
}
export interface Painting {
  /** what it is painted after; all of these hang in the Louvre */
  after: string;
  touches: Touch[];
}

/** The size of a project's canvas, and of the large one. */
export const CANVAS = { w: 160, h: 120 };
export const LARGE = { w: 330, h: 206 };

const fill = (ink: string, d: string, to?: string): Touch => ({ ink, d, to });
const loose = (ink: string, d: string): Touch => ({ ink, d, loose: true });
const late = (ink: string, d: string): Touch => ({ ink, d, late: true });
const line = (ink: string, width: number, d: string): Touch => ({ ink, d, line: width });
const n = (v: number) => Math.round(v * 10) / 10;
const box = (x: number, y: number, w: number, h: number) => `M${n(x)} ${n(y)}h${n(w)}v${n(h)}h${n(-w)}z`;
const oval = (x: number, y: number, rx: number, ry = rx) => `M${n(x - rx)} ${n(y)}a${n(rx)} ${n(ry)} 0 1 0 ${n(2 * rx)} 0a${n(rx)} ${n(ry)} 0 1 0 ${n(-2 * rx)} 0z`;
/** A flat stroke of the brush, pointed at both ends. */
const stroke = (x: number, y: number, w: number, h: number) => `M${n(x)} ${n(y)}q${n(w / 2)} ${n(-h)} ${n(w)} 0q${n(-w / 2)} ${n(h)} ${n(-w)} 0z`;
/** Leaves, stones, light on water: `count` ovals scattered over an ellipse. */
const scatter = (seed: number, count: number, x: number, y: number, rx: number, ry: number, size: [number, number], flat = 0.75) => {
  const roll = dice(seed);
  return Array.from({ length: count }, () => {
    const [turn, far, r] = [roll(0, Math.PI * 2), Math.sqrt(roll(0, 1)), roll(...size)];
    return oval(x + Math.cos(turn) * far * rx, y + Math.sin(turn) * far * ry, r, r * flat);
  }).join("");
};

/** After Claude Lorrain, Port de mer au soleil couchant. */
const seaport = (): Painting => ({
  after: "Claude Lorrain, Port de mer au soleil couchant",
  touches: [
    fill("#6f94ad", box(0, 0, 160, 76), "#f6cf86"),
    fill("#f3dcae", stroke(48, 20, 74, 7) + stroke(92, 32, 64, 6) + stroke(40, 40, 46, 4)),
    fill("#f9dc97", oval(92, 60, 15)),
    fill("#fff2c4", oval(92, 60, 6.5)),
    fill("#a99a83", "M58 75V58h3v-6h4v6h3v17zM68 75l10-3 14 1 20-1v3z"),
    fill("#d8ab5e", box(0, 74, 160, 46), "#2f5560"),
    fill("#fbe3a4", stroke(78, 78, 28, 2.4) + stroke(82, 83, 22, 2.2) + stroke(75, 88, 30, 2.4) + stroke(84, 93, 19, 2) + stroke(78, 98, 24, 2) + stroke(86, 103, 14, 1.8)),
    fill("#7c98a0", stroke(48, 86, 22, 1.6) + stroke(110, 90, 26, 1.8) + stroke(54, 96, 18, 1.6) + stroke(112, 100, 22, 1.6)),
    // the palace on the left and its steps
    fill("#8a6a46", "M0 12L40 24V84L0 92Z"),
    fill("#c99c62", "M0 9L43 21V27L0 16ZM0 46L41 48V52L0 51Z"),
    fill("#dcb478", "M5 19L9 20V46L5 45.500ZM14 21.5L18 22.500V46.500L14 46ZM23 24L27 25V47L23 47ZM32 26L36 27V47.500L32 47.500Z"),
    fill("#4d3a2c", "M4 58q3-6 6 0V90L4 91ZM15 58q3-6 6 0V88L15 89ZM26 58q3-6 6 0V86L26 87Z"),
    fill("#b08a5b", "M0 90L46 82V87L54 88V92L0 101Z"),
    // ships at anchor on the right
    fill("#4a3728", "M112 80q2 8 10 9h30q6-2 8-6V76l-12 3z"),
    fill("#8d6b45", "M114 82l44-2v2.500l-43 2z"),
    line("#4a3728", 1.5, "M126 80V18M144 79V28M110 82L126 24M160 60L144 32"),
    line("#4a3728", 1, "M114 34L138 30M116 50L137 47M134 42L156 39M126 20L144 30M126 80L112 48"),
    fill("#d9bd8d", "M115 35l22-3.500q-2 5-10 5.500t-12-2zM135 43l20-3q-2 5-9 5t-11-2z"),
    // the shore and a few people
    fill("#54402c", "M0 101Q30 96 62 104T118 108T160 104V120H0Z", "#2f241b"),
    fill("#b8452e", "M30 101l3-7 3 7z"),
    fill("#f0dcb4", "M38 102l2.500-8 3 8zM70 108l2-6 3 6z"),
    fill("#3f6a86", "M44 103l3-8 2 8zM76 108l2.500-7 2 7z"),
    fill("#d9a985", oval(33, 92.5, 1.6) + oval(40.5, 92.5, 1.6) + oval(47, 93.5, 1.6) + oval(72, 100.5, 1.4) + oval(78.5, 99.5, 1.4)),
  ],
});

/** After Chardin, Le Gobelet d'argent: the goblet on the left, the bowl on the right, three red apples between them. */
const stillLife = (): Painting => ({
  after: "Chardin, Le Gobelet d'argent",
  touches: [
    fill("#5b4a39", box(0, 0, 160, 92), "#8f7657"),
    fill("#a88c66", "M70 0H160V64Q120 50 92 30T70 0Z"),
    fill("#b1905f", box(0, 86, 160, 18), "#8d6d45"),
    fill("#5d452e", box(0, 104, 160, 16), "#3d2d20"),
    // the bowl and its spoon
    fill("#47301f", stroke(88, 91, 68, 6)),
    fill("#8a4f2b", "M94 60Q95 89 112 91H130Q147 89 148 60Z", "#54301c"),
    fill("#b57742", oval(121, 60, 27, 6.5)),
    fill("#402618", oval(121, 61, 23, 4.6)),
    line("#c9a56a", 2.6, "M118 61L147 38"),
    fill("#d9b87c", oval(148, 37, 3.6, 2.6)),
    fill("#c98a52", "M138 70q-1 12-8 16l-2-1q6-6 7-15z"),
    // the goblet, which has the apples in its side
    fill("#4b3a2b", stroke(8, 93, 50, 5)),
    fill("#8f9490", "M17 32L21 88Q34 93 48 88L52 32Z", "#5f6563"),
    fill("#d8dcd2", "M22 37l3 48 5 1-2-49zM46 37l-1 20-2 .5 .5-20.500z"),
    fill("#a8452f", "M35 63q7 3 12-1l-1 21q-5 2.500-10 0z"),
    fill("#d98a4c", "M43 66l2-.5-.5 7-2 .5z"),
    fill("#c4c8be", oval(34.500, 32, 17.500, 4.400)),
    fill("#4f5654", oval(34.500, 32.600, 14.200, 3)),
    // three red apples, two chestnuts at the edge of the table
    fill("#47361f", stroke(50, 97, 56, 5)),
    fill("#b0392b", oval(78, 74, 11.500, 10.500), "#7c2720"),
    fill("#c2452f", oval(65, 86, 12, 11), "#8c2c21"),
    fill("#b83d2c", oval(90, 88, 12, 11), "#7a261f"),
    fill("#e39a52", "M57 82q3-6 9-6-5 4-5 11zM83 84q3-6 9-6-5 4-5 11zM71 70q3-5 8-5-4 3-4 9z"),
    line("#3d2c1c", 1.4, "M78 65q1-3 4-4M65 76q0-3 3-5M91 78q1-2 4-3"),
    fill("#53301d", oval(121, 99, 6, 4.5) + oval(134, 101, 5.5, 4)),
    fill("#a8754a", stroke(117, 98, 7, 1.8) + stroke(131, 100, 6, 1.6)),
  ],
});

/** After Corot, Souvenir de Mortefontaine. */
const lake = (): Painting => ({
  after: "Corot, Souvenir de Mortefontaine",
  touches: [
    fill("#b9c9ca", box(0, 0, 160, 70), "#efe8d2"),
    fill("#a9bab0", "M0 62Q14 53 30 57T62 58T96 55T130 59T160 53V74H0Z"),
    fill("#c4d2cd", box(0, 70, 160, 26), "#93a79c"),
    // the trees on the far shore, and the same trees in the water
    loose("#8fa494", scatter(24, 30, 66, 56, 24, 12, [4, 8]) + scatter(25, 16, 26, 62, 20, 6, [3, 6])),
    fill("#8a9f8f", stroke(36, 75, 62, 6) + stroke(44, 80, 46, 4) + stroke(2, 74, 46, 3) + stroke(104, 74, 50, 3)),
    fill("#e9ead9", stroke(88, 80, 40, 1.800) + stroke(44, 86, 56, 1.800) + stroke(8, 82, 26, 1.600)),
    fill("#77824f", "M0 92Q36 84 74 92T160 86V120H0Z", "#3f4a2c"),
    // the great tree stands on the right and leans over to the middle
    fill("#443a2c", "M124 114Q132 92 124 72Q116 56 96 42L78 34L80 31L98 37Q112 44 120 54Q122 36 116 20L120 19Q128 36 127 58Q134 48 146 40L149 43Q134 54 132 72Q138 92 142 114Z"),
    line("#443a2c", 1.6, "M100 40Q90 26 76 22M118 30Q108 18 100 6M128 54Q142 40 156 34M96 42Q84 44 74 42"),
    loose("#4f5f3c", scatter(21, 44, 122, 16, 40, 18, [4, 8]) + scatter(26, 18, 84, 28, 20, 11, [3, 6]) + scatter(27, 12, 150, 38, 12, 9, [3, 6])),
    loose("#6c7c4c", scatter(22, 44, 116, 12, 42, 15, [2.5, 5]) + scatter(28, 16, 80, 25, 19, 9, [2, 4])),
    loose("#98a56e", scatter(23, 40, 108, 8, 42, 12, [1.4, 3]) + scatter(29, 12, 78, 21, 17, 7, [1.2, 2.600])),
    // the thin one on the left, bent, with its last leaves
    line("#54462f", 2.2, "M30 106Q36 82 30 62Q26 46 38 28"),
    line("#54462f", 1.2, "M32 80Q24 72 15 70M32 68Q42 60 49 60M29 56Q22 48 20 38M31 46Q40 40 46 40"),
    loose("#76865a", scatter(31, 38, 32, 44, 20, 22, [1.2, 2.8])),
    // a woman reaches up to it, two children with her
    fill("#a4553c", "M47 108Q49 98 51 93H57Q60 100 61 108Z"),
    fill("#e6d3b0", "M50.500 94L51 84Q54 82 57 84L57.500 94Z"),
    line("#d9ab86", 1.6, "M52 85L46 73M56 85L49 72"),
    fill("#5a3a26", oval(54.500, 80, 2.500)),
    fill("#d9ab86", "M52 80.500q1.500 2.500 3.500 1.500l-1 1.500h-1.500z"),
    fill("#38506a", "M67 111l2-10h4.500l2.500 10z"),
    fill("#ead9b8", "M19 112l2.500-10h4l2.500 10z"),
    fill("#7a5230", oval(71.300, 98.500, 2.100) + oval(23.500, 99.500, 2.100)),
    loose("#e8d28c", scatter(41, 22, 84, 112, 74, 6, [0.6, 1.2])),
  ],
});

/** After Caspar David Friedrich, L'Arbre aux corbeaux: an oak on a barrow, and behind it the chalk cliffs of Arkona. */
const crows = (): Painting => ({
  after: "Caspar David Friedrich, L'Arbre aux corbeaux",
  touches: [
    fill("#56668f", box(0, 0, 160, 88), "#f4b060"),
    late("#a98299", stroke(0, 34, 90, 7) + stroke(74, 26, 86, 7) + stroke(20, 48, 80, 5)),
    late("#f0a765", stroke(6, 60, 70, 5) + stroke(84, 54, 76, 5) + stroke(50, 68, 80, 4)),
    fill("#fbdc8e", stroke(0, 76, 100, 7) + stroke(80, 72, 80, 6)),
    // the sea, and the cliffs that run out into it
    fill("#6f7fa0", box(0, 80, 160, 24)),
    fill("#efe6d6", "M0 82V75l8-1 10 1.500 7-1 9 3 3 4.500z"),
    fill("#67704f", "M0 76v-3l8-1 10 1.500 7-1 9 3-9-.5-7 1-10-1.500z"),
    // the barrow under the oak, and two stumps in the shade before it
    fill("#4f3b38", "M0 96Q30 92 48 86Q76 74 104 86Q128 94 160 90V120H0Z", "#1f1717"),
    late("#7a5240", stroke(30, 98, 44, 3) + stroke(96, 100, 48, 3) + stroke(54, 110, 60, 3)),
    fill("#2a1d1b", "M14 112L17 97l-2-5 4 3 2-6 2 6 4-2-2 5 3 14z"),
    fill("#a8714c", "M20 97l2 .5 1 13-2 .5z"),
    fill("#2a1d1b", "M108 110q14-8 34-8l4-4 1 4 5 1-2 6q-20 4-40 6z"),
    fill("#8a5c42", "M112 109q14-6 30-6l-1 1.500q-16 1-28 6z"),
    // the oak, all elbows
    line("#2b2022", 7, "M79 92Q83 80 76 68"),
    line("#2b2022", 4.6, "M76 70Q66 60 71 47Q77 37 69 26M77 69Q90 58 102 56"),
    line("#2b2022", 2.6, "M71 49Q56 43 45 47Q36 49 31 41M102 56Q116 56 120 45Q124 37 135 39M73 40Q87 34 89 22Q91 14 99 12M69 26Q61 18 63 8M92 59Q100 46 113 37M74 60Q60 62 48 60"),
    line("#2b2022", 1.3, "M45 47Q35 55 24 53M50 45Q47 35 38 31M57 44Q59 33 52 25M31 41L20 38M120 45Q113 37 117 27M135 39L148 33M129 38L133 28M89 22L80 13M99 12L111 16M95 13L97 3M63 8L54 4M65 16L73 7M113 37L111 26M113 37L125 32M106 56Q115 64 128 62M81 37L96 38M67 30L56 32M48 60L38 66M118 50L132 52M54 60L46 54M140 36L144 26M24 53L16 58"),
    // the last leaves it kept
    loose("#a4552c", scatter(45, 9, 40, 40, 20, 14, [0.9, 1.7]) + scatter(46, 9, 120, 36, 22, 14, [0.9, 1.7]) + scatter(47, 5, 84, 16, 16, 8, [0.8, 1.500])),
    // two crows sit in it, the others come home
    fill("#1d1719", "M114 24q3-3 6-1l4-3-2 5q-3 4-7 2zM35 28q3-3 6-1l4-2-2 4q-3 4-7 2z"),
    line("#1d1719", 1.3, "M12 20q4-4 7 0q4-4 7 0M28 10q3-3 5 0q3-3 5 0M134 16q4-4 7 0q4-4 7 0M146 25q3-3 5 0q3-3 5 0M122 7q3-3 5 0q3-3 5 0"),
    line("#1d1719", 1, "M6 34q2-2 4 0q2-2 4 0M16 29q2-2 3.500 0q2-2 3.500 0M4 9q2-2 4 0q2-2 4 0M40 17q2-2 3.500 0q2-2 3.500 0M145 6q2-2 4 0q2-2 4 0M106 6q2-2 3.500 0q2-2 3.500 0M22 40q1.500-1.500 3 0q1.500-1.500 3 0"),
  ],
});

/** After Hubert Robert, Vue imaginaire de la Grande Galerie du Louvre en ruines (1796). */
const ruins = (): Painting => ({
  after: "Hubert Robert, Vue imaginaire de la Grande Galerie du Louvre en ruines",
  touches: [
    fill("#6d9abf", box(0, 0, 160, 80), "#eadfc4"),
    loose("#f3ecdc", scatter(51, 13, 84, 26, 24, 11, [4, 8], 0.6)),
    loose("#c3cdd0", scatter(54, 7, 76, 40, 16, 6, [3, 6], 0.5)),
    // the second arch and the bays that go on behind it
    fill("#b99a68", "M56 48L88 52Q96 44 112 47L126 52V102H56Z", "#8f7349"),
    fill("#e8e6d4", "M94 102V74a13 13 0 0 1 26 0V102Z", "#d9c79c"),
    fill("#8a6f49", "M90 74a17 17 0 0 1 34 0h-4a13 13 0 0 0-26 0z"),
    fill("#a88c5e", "M112 76h2v26h-2zM117 74h2.500v28h-2.500zM106 80h1.5v22h-1.5zM101 82h1.200v20h-1.200z"),
    // the left side, its columns, and the vault that came down
    fill("#d2b27c", "M50 50L92 64V100L50 106Z", "#a98957"),
    fill("#7a5f3d", "M54 58h3.500v46h-3.500zM63 61h3v42h-3zM71 63h2.600v39h-2.600zM78 65h2.200v36h-2.200zM84 67h1.800v34h-1.800z"),
    fill("#6e5535", "M50 30L62 27L66 34L74 31L78 40L88 44L92 64L50 52Z", "#927448"),
    line("#54402a", 1, "M56 30Q68 38 72 56M66 34Q76 42 80 60"),
    loose("#5d7440", scatter(52, 16, 80, 39, 9, 5, [1.6, 3.4]) + scatter(53, 13, 114, 44, 9, 5, [1.5, 3.2]) + scatter(55, 8, 62, 27, 6, 3, [1.4, 2.6])),
    // the great arch you stand under
    fill("#6b5336", "M0 0H70Q58 9 57 20L62 27H0ZM100 0H160V28H113Q118 12 100 0Z", "#8c6e47"),
    line("#4a3824", 1, "M0 8L56 10M0 16L57 18M116 8L160 5M115 16L160 14M20 0L18 16M40 0L36 17M130 0L132 15M146 0L148 14"),
    fill("#c09a62", "M0 32H22V98L0 102Z", "#967446"),
    line("#7d6039", 0.8, "M0 46H22M0 58H22M0 70H22M0 82H22M11 32V46M6 46V58M15 58V70M8 70V82"),
    fill("#2e251c", box(22, 32, 34, 66) + box(119, 30, 34, 72)),
    fill("#6d5638", box(24, 34, 9, 64) + box(144, 32, 9, 70)),
    fill("#b0905f", box(44, 34, 9, 64) + box(121, 32, 10, 70), "#80653f"),
    fill("#dcbf88", box(45, 34, 2.4, 64) + box(122, 32, 2.6, 70)),
    fill("#a78353", "M0 24L62 20L65 28L58 34H0ZM112 20L160 16V32H114Z", "#6b5233"),
    fill("#dabb82", "M0 22L63 18V21L0 25.500ZM111 18L160 14V17L111 21Z"),
    fill("#8f7148", box(153, 32, 7, 70)),
    // the ground, and what lies on it
    fill("#7a6242", "M0 100L56 97H122L160 102V120H0Z", "#2f261c"),
    fill("#c39a60", "M4 90L25 87L29 105L10 109Z", "#8f6d42"),
    line("#6d5232", 0.9, "M9 93L24 91M10 98L26 95M11 103L27 100"),
    fill("#8d7350", "M100 104l10-6 9 4-3 8h-12zM70 112l12-3 6 4-8 5zM134 106l12-4 8 5-8 6z"),
    fill("#5d4a33", "M104 110h12l3-8 2 9-6 5h-10z"),
    // Apollo still stands, and somebody sits down to draw him
    fill("#4a3b29", box(52, 93, 13, 8)),
    fill("#4f6658", "M54 93L55 78Q53 71 57 68L62 68L70 71V73L63 73.500L62 80L63 93Z" + oval(58.5, 65, 2.4)),
    fill("#b8352a", "M45 112L46 95Q49 92 52 95L53 112Z"),
    fill("#ece0c4", "M32 99q6-5 12-2l1 6-5 9h-6z"),
    fill("#c98f6a", oval(49, 91.5, 2) + oval(33, 97, 2) + oval(90, 92, 2)),
    fill("#8f3d30", "M84 104q1-9 5-10 5 1 7 10z"),
    fill("#f4ead0", "M77 97l9-3 2 6-9 3z"),
  ],
});

/** After Jacob van Ruisdael, Le Coup de soleil. */
const sunbeam = (): Painting => ({
  after: "Jacob van Ruisdael, Le Coup de soleil",
  touches: [
    fill("#5f87aa", box(0, 0, 160, 72), "#d9d8c4"),
    // two thirds of it are clouds, dark underneath and bright where the sun gets through
    loose("#8d97a0", scatter(61, 22, 40, 20, 48, 12, [6, 12], 0.62) + scatter(62, 18, 130, 32, 40, 11, [6, 11], 0.6)),
    loose("#f2ead6", scatter(63, 18, 46, 11, 44, 8, [4, 9], 0.62) + scatter(64, 15, 128, 23, 34, 8, [4, 8], 0.6)),
    loose("#6f7b86", scatter(65, 12, 52, 32, 46, 5, [5, 9], 0.45) + scatter(66, 9, 126, 44, 34, 4, [4, 8], 0.45)),
    // the plain, the hills beyond the river, and half-way up them a ruined castle
    fill("#7d93a2", "M60 74Q90 62 116 66T160 62V84H60Z"),
    fill("#76855c", "M0 58Q22 46 44 50Q70 56 96 74V88H0Z", "#5c6a3f"),
    fill("#a8906a", "M36 62V50l3-2v4h3v-7h6v5l3 1v-3l4 2v12z", "#84704f"),
    fill("#5b4a35", box(41, 54, 2, 3.500) + box(48, 53, 2, 3.500)),
    fill("#56643a", "M0 78Q40 70 84 78T160 76V120H0Z", "#46502c"),
    // the ray of sun on the field
    fill("#f0d97f", "M4 80Q34 71 72 77Q82 80 62 84Q28 89 4 80Z"),
    fill("#c9b35f", stroke(16, 81, 42, 1.8) + stroke(30, 78, 32, 1.4)),
    // a mill on the right, and the church of a village behind it
    fill("#6b7a86", "M152 74V64l1.500-5 1.500 5v10zM144 74v-4h8v4z"),
    fill("#5c4630", "M131 78l2-16h6l2 16z"),
    line("#4a3726", 1.2, "M136 62L125 53M136 62L146 51M136 62L127 72M136 62L146 71"),
    fill("#c9b48a", "M125 53l3-1 7 8-1 1.500zM146 51l1 3-9 8-1-1z"),
    fill("#5d6a3c", "M104 86Q126 76 160 78V100Q128 100 104 92Z", "#46512d"),
    // the river comes out from under the bridge and spreads to the right
    fill("#8fa9b2", "M58 92H112Q128 98 160 97V120H96Q92 108 58 99Z", "#5f7a86"),
    fill("#dfe5dc", stroke(84, 100, 34, 1.500) + stroke(108, 107, 40, 1.600) + stroke(104, 115, 44, 1.600)),
    // four arches, and the tower they lead to
    fill("#b39b74", "M50 90Q80 79 114 84V97H109a4.500 5 0 0 0-9 0H96a4.500 5 0 0 0-9 0H83a4.500 5 0 0 0-9 0H70a4.500 5 0 0 0-9 0H50Z", "#7c6a4c"),
    line("#dcc699", 1.1, "M50 90Q80 79 114 84"),
    fill("#a38b66", "M106 88V66l3-2 2 2 3-3 3 2 2-1 2 3v21z", "#7a6648"),
    fill("#3f3423", "M110 88v-7a3.500 3.500 0 0 1 7 0v7z"),
    // the near bank with its road
    fill("#3c3b22", "M0 96Q26 88 54 94T98 120H0Z", "#24240f"),
    fill("#a98d5c", "M8 120Q22 104 52 92L57 94Q36 106 34 120Z", "#6d5836"),
    loose("#5f6b38", scatter(67, 18, 8, 100, 12, 9, [2.500, 5.500]) + scatter(68, 12, 72, 112, 14, 5, [2, 4])),
    // a horseman in a red cloak, a beggar, a dog that runs ahead
    line("#2b2018", 1.4, "M33 111V104M36 111V104M43 111V104M46 111V104"),
    fill("#e3d8c4", "M31 105Q30 99 35 99H44L47 94L51 95L52 98L49 99L47 105Q40 107 31 105Z"),
    fill("#b8352a", "M36 103Q35 93 39 90Q43 89 44 93L45 102Z"),
    fill("#2b2018", oval(41, 87.500, 2.100) + stroke(37.500, 86.500, 7, 2)),
    fill("#8a6f4c", "M57 110l1-8q2-2 4 0l1 8z" + oval(60, 99.500, 1.700)),
    fill("#e3d8c4", "M66 110l1-3 5-1 2-1.500 1.500 1-1.500 1.500 .5 3h-1l-1-2h-3.500l-1 2z"),
    // three who bathe
    fill("#e2b48c", "M122 111l1-6h3l1 6zM131 113l1-5h2.600l1 5zM141 110l1-5h2.600l1 5z" + oval(124.500, 103.500, 1.500) + oval(133.300, 106.600, 1.300) + oval(143.300, 103.600, 1.300)),
    fill("#6f6a58", "M112 113q3-5 8-3l4 3zM146 114q4-5 10-2l2 3z"),
  ],
});

/** After Vermeer, L'Astronome (1668). */
const astronomer = (): Painting => ({
  after: "Vermeer, L'Astronome",
  touches: [
    fill("#5a5138", box(0, 0, 160, 120), "#2c2619"),
    fill("#9c9066", "M110 0H160V84H140Q134 56 112 38Z", "#6b6243"),
    // the window and its sill
    fill("#6b4f2f", "M0 0H28V62L0 66Z"),
    fill("#eef0d2", "M4 0H17V55L4 57Z", "#cfd3ab"),
    line("#8d8a62", 0.7, "M8.500 0V56.500M13 0V55.500M4 8L17 9M4 18L17 19M4 28L17 28.500M4 38L17 38M4 48L17 47.500"),
    fill("#c99a45", "M4 22l3-3 3 5-3 8-3 1z"),
    fill("#a98654", "M0 62L28 58V62L0 67Z"),
    // the cupboard with books on it and a chart
    fill("#6f5532", box(44, 10, 52, 72), "#3f301c"),
    fill("#94744a", box(42, 7, 56, 4)),
    fill("#4b3921", "M46 7V0h4v7zM51 7V-1h5v8zM57 7V1h4v6zM62 7V0h5v7z"),
    fill("#8f7f56", box(45, 16, 38, 28), "#6d6040"),
    line("#5d5031", 0.8, `${oval(64, 30, 11)}M53 30H75M64 19V41M56 22L72 38`),
    // the globe
    fill("#221c12", stroke(24, 86, 48, 6)),
    line("#7a5a2c", 2, "M30 64V84M66 64V84"),
    fill("#dccd98", oval(48, 60, 16), "#83713f"),
    line("#6f5c30", 0.9, "M37 51q5 4 3 11M46 46q8 5 5 14M56 50q3 5-1 10M36 66q8 5 22 3"),
    fill("#a98a4a", "M40 57q5-4 9 0-2 5-7 5zM52 52q5 0 5 5-4 2-6-1z"),
    fill("#8f6a34", stroke(26, 63, 44, 4.5)),
    line("#8f6a34", 1.4, "M48 43Q58 60 50 76"),
    // the tapestry thrown over the table
    fill("#25323a", "M10 120L15 94Q22 82 36 80L94 84L102 120Z", "#141b1f"),
    fill("#5f86a6", "M20 88Q30 76 46 80L62 84Q58 94 46 96Q30 98 18 104Z"),
    fill("#dfe0cc", "M24 86Q34 78 52 80L58 83Q44 86 36 92L28 90Z"),
    loose("#a3722f", scatter(71, 15, 56, 108, 38, 9, [1.6, 3.6], 0.6)),
    loose("#4a6b46", scatter(72, 11, 58, 107, 36, 9, [1.4, 3], 0.6)),
    fill("#f1ead0", "M64 86L74 82L88 84L87 90L68 90Z"),
    line("#a39468", 0.7, "M70 86L84 87M71 88L83 88.500"),
    // a chair, a picture on the wall
    fill("#231a11", box(126, 14, 34, 38)),
    fill("#5d4a2e", box(130, 18, 30, 30), "#3a2f1f"),
    fill("#1b150f", "M144 68h16v5h-11v24h11v5h-11v18h-5z"),
    // he leans over and turns the globe
    fill("#41606c", "M100 56Q106 49 114 50Q126 54 132 64Q142 78 147 120H92Q89 104 92 90Q90 80 84 73L70 61L73 54Q88 57 100 56Z", "#1c2a31"),
    fill("#7fa3ae", "M73 54Q88 57 101 56L108 62Q94 66 84 66L72 60ZM92 90Q98 78 112 74Q106 88 98 98L90 97Z"),
    fill("#e8b98c", "M73 54.500L64 50.500Q59 51 61 54L66 58L71 61.5ZM91 92L80 90Q72 92 74 95L82 98L91 97Z"),
    fill("#e8b98c", "M93 40Q90 45 89.500 49L91 51L91 56L98 60L104 46Z"),
    fill("#7d5630", "M93 41Q94 32 103 32Q112 34 112 45Q113 58 108 66Q102 68 99 62Q102 54 99 47Q96 42 93 41Z", "#4a311b"),
    fill("#f3ecd6", "M97 62L103 66L100 73L97 70Z"),
  ],
});

/** After Joseph Vernet, La Nuit, un port de mer au clair de lune. */
const night = (): Painting => ({
  after: "Joseph Vernet, La Nuit, un port de mer au clair de lune",
  touches: [
    fill("#142b4c", box(0, 0, 160, 72), "#7f9fb4"),
    loose("#3f5f82", scatter(81, 13, 46, 26, 44, 12, [7, 13], 0.6) + scatter(82, 12, 124, 22, 40, 11, [7, 13], 0.6)),
    loose("#8fb0c4", scatter(83, 12, 82, 30, 26, 9, [4, 8], 0.55)),
    fill("#fdf6d8", oval(84, 26, 7)),
    fill("#24405a", box(0, 70, 160, 50), "#0f2134"),
    fill("#e4ecd8", stroke(68, 73, 32, 2.400) + stroke(73, 78, 24, 2.200) + stroke(66, 83, 34, 2.400) + stroke(76, 88, 18, 2) + stroke(69, 93, 28, 2.200) + stroke(78, 98, 14, 1.800)),
    fill("#587c92", stroke(34, 80, 26, 1.800) + stroke(108, 82, 28, 1.800) + stroke(102, 92, 22, 1.600) + stroke(40, 91, 20, 1.600)),
    // a tower on the rock, a ship lies under it
    fill("#1d2c3a", "M0 82V50l8-3V24l3-2V16h14v6l3 2v24l10 6 8 14 6 12z"),
    fill("#38506a", "M20 18h4v6l3 2v22l-5-2zM30 52l7 5 7 12-8-5z"),
    fill("#f5bd58", box(13, 28, 3, 5) + box(16, 40, 3, 4)),
    fill("#152434", "M100 80q2 7 9 8h32q7-1 10-7l-10-1-8 2z"),
    line("#152434", 1.5, "M116 82V28M134 82V34M100 80L116 34M151 80L134 40"),
    line("#152434", 0.9, "M104 42H128M106 56H127M124 48H146M116 30L134 38"),
    fill("#47647c", "M105 43h22q-2 6-11 6t-11-6zM125 49h20q-2 5-10 5t-10-5z"),
    // the fire on the shore
    fill("#101a24", "M0 104Q40 94 78 104T160 100V120H0Z"),
    fill("#6b3a26", oval(36, 108, 20, 5)),
    fill("#b85a2a", oval(36, 108, 12, 3)),
    fill("#f7a63c", "M28 107q-1-8 4-12 0 4 2 5 1-7 5-10 0 6 3 8 3 3 2 9z"),
    fill("#ffe48e", "M32 107q0-5 3-7 1 2 2 2 1-3 2-4 2 5 1 9z"),
    // two sit, one kneels, one stands and looks out
    fill("#2a3442", "M8 114Q9 104 15 102Q20 102 21 107L27 109L27 112L19 114ZM47 114L46 110L52 107Q53 102 58 102Q63 105 63 114ZM70 114L71 100Q73 96 77 97L79 114Z" + oval(16.500, 99.500, 2.600) + oval(56.500, 99.500, 2.600) + oval(75, 94, 2.300)),
    fill("#d9853c", "M19 102.500q3 1.500 2.500 4.500l5.500 2-.5 2-7.500-2zM54 102.500q-3 1.500-2.500 4.500l-5.500 3 .5 2 7.500-3.500zM17.500 97.200q2.500 .8 1.800 3.600l-2 .6zM55.500 97.200q-2.500 .8-1.800 3.600l2 .6zM71.500 101q-1 6-.5 12.500l1.800 .5 .7-13z"),
  ],
});

/** Sets a shape down somewhere else, in another size. It has to be written in absolute pairs. */
const put = (d: string, x: number, y: number, size: number) => d.replace(/(-?[\d.]+) (-?[\d.]+)/g, (_, a: string, b: string) => `${n(x + Number(a) * size)} ${n(y + Number(b) * size)}`);

/** A horse in the flying gallop of the English prints, no leg on the ground, and the one who rides it. */
const rider = (x: number, y: number, size: number, [coat, shade, mane]: [string, string, string], shirt: string, cap: string, whip: boolean): Touch[] => {
  const at = (d: string) => put(d, x, y, size);
  return [
    fill(shade, at("M10 -2Q26 4 36 11L48 15L47 19L34 16Q20 9 6 5ZM-22 -2Q-33 6 -41 10L-53 12L-57 17L-52 17L-39 15Q-27 11 -14 5Z")),
    fill(mane, at("M-29 -12Q-42 -18 -54 -12Q-42 -11 -31 -4Z")),
    fill(coat, at("M-31 -4Q-33 -15 -20 -16Q-6 -13 6 -15L13 -18Q22 -27 31 -30L32 -35L36 -30Q43 -26 49 -19Q50 -15 45 -15Q38 -17 34 -18Q29 -11 23 -4Q18 4 8 5Q-8 2 -16 5Q-29 6 -31 -4Z"), shade),
    fill(coat, at("M14 -7Q30 -3 41 4L54 5L55 9L41 9Q26 6 11 3ZM-25 -9Q-38 -3 -47 1L-59 0L-64 4L-59 6L-46 7Q-34 6 -20 3Z")),
    line(mane, 2.2 * size, at("M13 -19Q21 -28 30 -31")),
    fill("#efe7d6", at("M-7 -18Q0 -21 9 -18L12 -8L7 -7L4 -13L-5 -13Z")),
    fill("#1e1a1a", at("M6 -9L12 -9L10 0L15 2L14 5L5 4Z")),
    fill(shirt, at("M-6 -16L-1 -28Q4 -35 13 -33L18 -29L15 -25L9 -17Z")),
    line(shirt, 4 * size, at(whip ? "M8 -29L-2 -39L-10 -36" : "M12 -28L17 -22L25 -21")),
    fill("#dba57f", at("M14 -33Q15 -39 20 -38Q24 -36 22 -32Q19 -29 15 -31Z")),
    fill(cap, at("M13 -35Q13 -42 19 -42Q24 -41 24 -37L28 -36L27 -35L13 -34Z")),
    ...(whip ? [line("#2a1d15", 1.2 * size, at("M-10 -36L-22 -42"))] : []),
  ];
};

/** After Géricault, Le Derby de 1821 à Epsom. */
const race = (): Painting => ({
  after: "Théodore Géricault, Le Derby de 1821 à Epsom",
  touches: [
    fill("#4a5560", box(0, 0, 160, 64), "#c3c0a4"),
    // a storm, and one clear strip under it
    loose("#39424d", scatter(91, 20, 46, 10, 56, 9, [8, 15], 0.5) + scatter(92, 14, 130, 16, 36, 9, [7, 13], 0.5)),
    loose("#6d7780", scatter(93, 14, 70, 26, 66, 6, [6, 11], 0.42)),
    fill("#e6ddb8", stroke(4, 48, 92, 5) + stroke(82, 52, 78, 4)),
    // hills, a hedge, the winning post
    fill("#55694f", "M0 60Q28 50 58 56T112 54T160 58V70H0Z", "#41553c"),
    loose("#33452f", scatter(94, 16, 24, 61, 26, 2.500, [2, 4]) + scatter(95, 14, 134, 61, 26, 2.500, [2, 4])),
    fill("#8f9a55", box(0, 63, 160, 57), "#35412a"),
    late("#98a05a", stroke(0, 70, 90, 2.400) + stroke(70, 74, 90, 2.400) + stroke(20, 80, 80, 2)),
    fill("#efe7d6", box(148, 36, 2.600, 34)),
    fill("#8f3a2c", box(146.500, 34, 5.600, 5)),
    // the shadows run along under them
    late("#26301b", stroke(4, 88, 64, 5) + stroke(26, 106, 74, 6) + stroke(68, 85, 64, 4.500) + stroke(82, 112, 74, 6)),
    ...rider(36, 70, 0.55, ["#5a3521", "#38211a", "#1f1512"], "#e8dcc0", "#2d4a6b", true),
    ...rider(101, 67, 0.55, ["#9aa0a2", "#6d7376", "#d9dad4"], "#c2453a", "#1f1b1c", false),
    ...rider(64, 86, 0.63, ["#8a4d26", "#5c3119", "#2a1a12"], "#d9a43c", "#d9a43c", false),
    ...rider(119, 92, 0.63, ["#a8652f", "#74421f", "#3a2415"], "#3f6b8f", "#efe7d6", true),
    // turf that flies up
    loose("#4b5a2c", scatter(96, 22, 80, 112, 76, 4, [0.8, 1.800])),
  ],
});

/** After Ambrosius Bosschaert, Bouquet de fleurs dans une arcature de pierre s'ouvrant sur un paysage. */
const bouquet = (): Painting => {
  const petals = (x: number, y: number, r: number, count: number, turn = 0) =>
    Array.from({ length: count }, (_, i) => { const a = turn + (i * 2 * Math.PI) / count; return oval(x + Math.cos(a) * r * 0.62, y + Math.sin(a) * r * 0.62, r * 0.55); }).join("");
  /** a rose of a hundred leaves: a ball with its rims lit */
  const rose = (x: number, y: number, r: number, dark: string, mid: string, pale: string): Touch[] => [
    fill(dark, petals(x, y, r, 7) + oval(x, y, r * 0.8)),
    fill(mid, petals(x, y - r * 0.08, r * 0.74, 6, 0.4) + oval(x, y, r * 0.55)),
    fill(pale, `M${n(x - r * 0.6)} ${n(y - r * 0.1)}Q${n(x - r * 0.2)} ${n(y - r * 0.8)} ${n(x + r * 0.4)} ${n(y - r * 0.4)}Q${n(x - r * 0.1)} ${n(y - r * 0.4)} ${n(x - r * 0.6)} ${n(y - r * 0.1)}Z`),
    fill(dark, oval(x + r * 0.08, y + r * 0.06, r * 0.16)),
  ];
  /** a tulip, with the flames that made it dear */
  const tulip = (x: number, y: number, size: number, ground: string, flame: string): Touch[] => [
    fill(ground, put("M-8 -6Q-9 -18 -5 -22Q-3 -18 -2 -15Q0 -22 2 -24Q3 -19 3 -15Q5 -19 8 -20Q10 -14 8 -5Q5 4 0 4Q-6 3 -8 -6Z", x, y, size)),
    fill(flame, put("M-5 -4Q-7 -12 -5 -18Q-3 -10 -3 2ZM0 3Q-2 -8 1 -20Q3 -8 1 3ZM5 -2Q5 -10 7 -16Q8 -8 6 -1Z", x, y, size)),
  ];
  return {
    after: "Ambrosius Bosschaert, Bouquet de fleurs dans une arcature de pierre",
    touches: [
      // what lies behind the arch: a bay, a river, blue hills
      fill("#8fb6cf", box(0, 0, 160, 80), "#f1e6c8"),
      loose("#f6f0de", scatter(101, 8, 48, 22, 14, 6, [3, 6], 0.5) + scatter(102, 7, 116, 30, 12, 5, [3, 6], 0.5)),
      fill("#86a5b0", "M20 72Q34 62 50 66T84 68T112 62T142 68V84H20Z"),
      fill("#8aa07a", "M20 80Q44 72 70 76T142 74V104H20Z", "#667d56"),
      fill("#cfe0de", "M96 78Q120 78 138 82Q112 84 104 88Q98 94 122 100H92Q84 90 96 78Z"),
      fill("#c9b38c", "M40 78v-5l3-4 3 4v5zM47 78v-3h6v3z"),
      loose("#5a7350", scatter(103, 12, 34, 84, 12, 4, [2, 4]) + scatter(104, 8, 130, 92, 9, 4, [2, 4])),
      // the arch
      fill("#a3957c", "M0 0H160V120H0ZM28 104H132V52A52 46 0 0 0 28 52Z", "#7c705b"),
      fill("#d6c9ad", "M28 104V52A52 46 0 0 1 80 6V10A47 42 0 0 0 33 52V104Z"),
      fill("#5e5443", "M132 104V52A52 46 0 0 0 80 6V10A47 42 0 0 1 127 52V104Z"),
      line("#6b604d", 0.8, "M0 34H28M0 70H27M132 34H160M133 70H160M40 25L22 6M120 25L138 6M80 6V0M14 34V70M147 0V34M146 70V104"),
      fill("#cbbd9f", box(0, 102, 160, 7)),
      fill("#897c65", box(0, 109, 160, 11), "#5f5545"),
      // leaves
      fill("#33482f", "M80 88Q56 84 44 66Q62 66 78 80ZM80 88Q104 84 118 64Q98 64 82 78ZM78 80Q60 60 58 40Q74 52 82 74ZM82 80Q100 60 104 38Q88 50 80 72Z"),
      fill("#55703f", "M80 84Q62 78 50 74Q66 86 80 88ZM82 84Q98 78 112 76Q98 86 82 88Z"),
      line("#4c6640", 1.4, "M80 84V20M78 80Q66 50 62 24M82 80Q96 50 101 26M76 78Q56 62 46 50M84 78Q104 62 115 48"),
      // blue ones first, they sit at the back
      loose("#5a6fb0", scatter(105, 16, 113, 44, 5, 11, [1.6, 2.6]) + scatter(106, 14, 47, 46, 5, 9, [1.6, 2.600])),
      loose("#a9b8e0", scatter(107, 9, 112, 41, 4, 9, [0.8, 1.400]) + scatter(108, 8, 46, 44, 4, 7, [0.8, 1.400])),
      ...tulip(61, 30, 0.82, "#f0e4cc", "#b8342f"),
      ...tulip(101, 31, 0.82, "#eebf4a", "#c2502c"),
      ...tulip(81, 25, 0.95, "#c23a34", "#f4e6cc"),
      ...rose(64, 48, 10, "#c46a78", "#e59aa2", "#f8d3d0"),
      ...rose(97, 50, 9.500, "#d6c39a", "#f3e8cc", "#fffaf0"),
      fill("#b3302c", petals(80, 41, 7.500, 6, 0.2)),
      fill("#2a1c2a", oval(80, 41, 2.400)),
      ...rose(80, 62, 11, "#b84d62", "#dc8391", "#f6c4c4"),
      fill("#e9b93f", petals(58, 65, 5.500, 5)),
      fill("#a8642a", oval(58, 65, 1.600)),
      fill("#4f62a8", petals(102, 67, 5.800, 5, 0.5)),
      fill("#f4e6b8", oval(102, 67, 1.700)),
      // the glass, green and studded
      fill("#7f9a6a", "M67 78Q64 90 72 95L73 102H70V105H91V102H88L89 95Q97 90 94 78Z", "#4f6b48"),
      fill("#c9d8b0", "M69 80Q67 89 73 93L74 91Q70 87 71.500 80Z"),
      fill("#3e5638", oval(76, 97, 1.300) + oval(80.500, 97.500, 1.300) + oval(85, 97, 1.300) + oval(78, 100.500, 1.200) + oval(83, 100.500, 1.200)),
      // a fallen flower on the sill, a dragonfly beside it
      fill("#e59aa2", petals(112, 104, 4.600, 5, 0.3)),
      fill("#b84d62", oval(112, 104, 1.300)),
      line("#33463f", 1.4, "M40 106L52 103"),
      line("#e8efe6", 1.5, "M44 105L40 98M46 104.500L46 97M44 105L42 112M47 104.500L49 111"),
    ],
  };
};

/** The museum itself: the court with the pyramid, in the last sun. */
const court = (): Touch[] => {
  const { w } = LARGE;
  const mid = w / 2;
  const both = (draw: (x: (v: number) => number) => string) => draw((v) => v) + draw((v) => w - v);
  const bays = (from: number, to: number, step: number, draw: (x: number) => string) => {
    let d = "";
    for (let x = from; x <= to; x += step) d += draw(x);
    return d;
  };
  const arch = (y: number, h: number, half: number) => (x: number) => `M${n(x - half)} ${y}v${-h}a${half} ${half} 0 0 1 ${2 * half} 0v${h}z`;
  const window_ = (y: number, h: number, half: number) => (x: number) => box(x - half, y - h, 2 * half, h);
  const wings = (draw: (x: number) => string) => bays(4, 122, 9.1, draw) + bays(w - 122 + 4, w, 9.1, draw);
  const [px, py, scale] = [mid - 63, 178, 126 / PYRAMID_W];
  /** the panes of lib/pyramid, set down on the ground of the court */
  const glass = (d: string) => d.replace(/(-?[\d.]+) (-?[\d.]+)/g, (_, x: string, y: string) => `${n(px + Number(x) * scale)} ${n(py - (PYRAMID_H - Number(y)) * scale)}`);
  const panes = (tone: number) => glass(PANES.filter((p) => p.tone === tone).map((p) => p.d).join(""));
  const small = (x: number, half: number) => `M${x - half} 172L${x} ${172 - half * 1.24}L${x + half} 172Z`;
  const person = (x: number, y: number, h: number) => `M${n(x - h * 0.16)} ${y}l${n(h * 0.03)} ${n(-h * 0.72)}q${n(h * 0.13)} ${n(-h * 0.12)} ${n(h * 0.26)} 0l${n(h * 0.03)} ${n(h * 0.72)}z${oval(x, y - h * 0.9, h * 0.1)}`;
  return [
      fill("#5d86b0", box(0, 0, w, 150), "#f8cf94"),
      fill("#f3d9b6", stroke(18, 30, 120, 13) + stroke(196, 22, 130, 12) + stroke(60, 52, 80, 7) + stroke(214, 48, 110, 8)),
      fill("#dba588", stroke(28, 34, 96, 6) + stroke(210, 27, 104, 6) + stroke(0, 66, 100, 6) + stroke(230, 64, 100, 6)),
      // the roofs
      fill("#5f6f85", "M0 104V90H116L124 104ZM206 104L214 90H330V104Z", "#4a586d"),
      fill("#56657b", both((x) => `M${x(10)} 98L${x(17)} 68H${x(47)}L${x(54)} 98Z`)),
      fill("#8b98a8", both((x) => `M${x(16)} 69V65H${x(48)}V69Z`)),
      fill("#56657b", `M133 82Q140 74 142 50H188Q190 74 197 82Z`, "#43506a"),
      fill("#8b98a8", "M141 51V46H189V51ZM158 46V40H172V46Z"),
      fill("#b98a5e", bays(26, 118, 30, (x) => box(x, 82, 5, 10)) + bays(218, 320, 30, (x) => box(x, 82, 5, 10))),
      // the walls, warm from the low sun, and the shade between them
      fill("#e6c48e", box(0, 104, w, 46), "#cfa06a"),
      fill("#efd3a0", both((x) => `M${x(10)} 98H${x(54)}V150H${x(10)}Z`), "#d7ab74"),
      fill("#f3daa9", box(131, 82, 68, 68), "#d9ae78"),
      fill("#fbe9c3", `M0 103H330V106H0ZM0 127H330V129.500H0ZM129 81H201V85H129ZM131 104H199V107H131Z` + both((x) => `M${x(8)} 96.500H${x(56)}V100H${x(8)}Z`)),
      fill("#a97c55", `M0 106H330V107.200H0ZM0 129.500H330V130.700H0ZM129 85H201V86.200H129Z`),
      fill("#6e5550", wings(arch(150, 12, 2.6)) + bays(140, 192, 10, arch(150, 12, 3))),
      fill("#7b6059", wings(window_(124, 12, 1.8)) + bays(140, 192, 10, window_(123, 12, 2.1)) + bays(140, 192, 10, window_(101, 10, 2))),
      fill("#f8c968", [22.2, 58.6, 94.9, 229.4, 265.700, 302].map(window_(124, 12, 1.8)).join("") + [150, 180].map(window_(123, 12, 2.1)).join("")),
      fill("#f6e2b8", bays(8, 118, 18.2, (x) => `M${n(x)} 97v-5l3-3 3 3v5z`) + bays(216, 326, 18.2, (x) => `M${n(x)} 97v-5l3-3 3 3v5z`) + bays(152, 172, 11, (x) => `M${x} 74v-8a3 3 0 0 1 6 0v8z`)),
      // the ground, its joints, the basins
      fill("#dab588", box(0, 150, w, 56), "#957762"),
      line("#a98865", 0.7, [-260, -170, -100, -46, 40, 104, 226, 290, 376, 430, 500, 590].map((x) => `M${n(mid + (x - mid) * 0.18)} 151L${x} 206`).join("") + "M0 157H330M0 166H330M0 179H330M0 194H330"),
      fill("#7f97b8", "M0 184L82 180L96 192L52 202L0 200ZM330 184L248 180L234 192L278 202L330 200Z", "#5b7394"),
      fill("#f3cf93", stroke(8, 188, 40, 2) + stroke(34, 194, 38, 2) + stroke(262, 188, 44, 2) + stroke(256, 194, 36, 2)),
      // the pyramids
      fill("#6d7f92", small(52, 13) + small(278, 13)),
      fill("#f6c765", `M52 ${n(172 - 13 * 1.24)}L65 172H48ZM278 ${n(172 - 13 * 1.24)}L291 172H274Z`),
      fill("#f1b950", panes(0)),
      fill("#fbd37c", panes(1)),
      fill("#ffe6a8", panes(2)),
      line("#7d5d3a", 0.7, glass(PYRAMID_LEAD)),
      line("#5b4531", 1.3, `M${px} ${py}L${mid} ${n(py - PYRAMID_H * scale)}L${px + 126} ${py}Z`),
      fill("#f7d089", stroke(112, 182, 106, 3) + stroke(126, 187, 76, 2.6) + stroke(118, 193, 92, 2.4) + stroke(142, 199, 48, 2)),
      // the people of the court
      fill("#3b3a4a", person(88, 190, 14) + person(94, 190, 13) + person(240, 176, 9) + person(246, 176, 9.5) + person(300, 178, 10)),
      fill("#a5493a", person(100, 191, 12) + person(234, 176, 9)),
      fill("#f4ead6", person(222, 196, 15) + person(76, 176, 9)),
      fill("#4d6d86", person(229, 196, 14) + person(30, 177, 10) + person(36, 177, 9)),
  ];
};

/** The ten canvases a project can get, and the large one for all work together. */
export const PAINTINGS: Painting[] = [seaport(), crows(), stillLife(), lake(), ruins(), astronomer(), night(), sunbeam(), race(), bouquet()];
export const COURT: Touch[] = court();

/**
 * Which project gets which painting, from the ids in the order the projects were made. Any ten that follow each
 * other have ten different ones. A project keeps its painting for as long as it lives: on the easel, on the red
 * wall and at last in the green room, whatever is added or finished after it.
 */
export function hang(ids: string[]): Map<string, number> {
  const first: number[] = [];
  const wall = new Map<string, number>();
  for (const id of ids) {
    if (first.length < PAINTINGS.length) {
      let at = [...id].reduce((a, c) => (a * 31 + c.charCodeAt(0)) % 9973, 7) % PAINTINGS.length;
      while (first.includes(at)) at = (at + 1) % PAINTINGS.length;
      first.push(at);
    }
    wall.set(id, first[wall.size % first.length]);
  }
  return wall;
}

/** The same for all projects there are. */
export function wallOf(nodes: { id: string; parent_id: string | null; created_at: string }[]): Map<string, number> {
  const made = nodes.filter((n) => n.parent_id === null).sort((a, b) => a.created_at.localeCompare(b.created_at) || a.id.localeCompare(b.id));
  return hang(made.map((n) => n.id));
}

/** How light an ink is to the eye, 0 to 1. */
export function lightness(hex: string): number {
  const [r, g, b] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255);
  return Math.sqrt(0.299 * r * r + 0.587 * g * g + 0.114 * b * b);
}

/**
 * The upper edge of what is painted, `share` of the way up a canvas: strokes of a flat brush that end a
 * little above and a little below the line, and on average exactly on it.
 */
export function brushEdge(share: number, w: number, h: number, seed: number): string {
  if (share >= 1) return box(-9, -9, w + 18, h + 18);
  if (share <= 0) return "M0 0Z";
  const roll = dice(seed);
  const level = h * (1 - share);
  const rough = Math.min(3.2, h * share * 0.5, h * (1 - share) * 0.5);
  const strokes: [number, number][] = [];
  for (let x = 0; x < w; x += strokes.at(-1)![0]) strokes.push([Math.min(roll(2.5, 11), w - x), roll(-rough, rough)]);
  const mean = strokes.reduce((a, [wide, off]) => a + wide * off, 0) / w;
  let d = `M-9 ${h + 9}V${n(level)}H0`;
  let x = 0;
  for (const [wide, off] of strokes) {
    const y = level + off - mean;
    d += `L${n(x + 0.5)} ${n(y)}Q${n(x + wide / 2)} ${n(y - 0.7)} ${n(x + wide - 0.4)} ${n(y + 0.5)}`;
    x += wide;
  }
  return `${d}H${w + 9}V${h + 9}Z`;
}
