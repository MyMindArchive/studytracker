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

/** After Chardin, Le Gobelet d'argent. */
const stillLife = (): Painting => ({
  after: "Chardin, Le Gobelet d'argent",
  touches: [
    fill("#5b4a39", box(0, 0, 160, 92), "#8f7657"),
    fill("#a88c66", "M70 0H160V64Q120 50 92 30T70 0Z"),
    fill("#b1905f", box(0, 86, 160, 18), "#8d6d45"),
    fill("#5d452e", box(0, 104, 160, 16), "#3d2d20"),
    // the bowl and its spoon
    fill("#47301f", stroke(88, 92, 66, 6)),
    fill("#8a4f2b", "M94 62Q95 90 112 92H130Q147 90 148 62Z", "#54301c"),
    fill("#b57742", oval(121, 62, 27, 6.5)),
    fill("#402618", oval(121, 63, 23, 4.6)),
    line("#c9a56a", 2.6, "M118 63L146 42"),
    fill("#c98a52", "M100 70q1 12 8 17l3-1q-7-7-7-16z"),
    // the goblet
    fill("#4b3a2b", stroke(52, 92, 44, 5)),
    fill("#8f9490", "M60 38L63 89Q74 93 86 89L89 38Z", "#646a68"),
    fill("#d8dcd2", "M64 42l2 44 5 1-2-45zM84 42l-2 44-2 .5 1.5-44z"),
    fill("#a8583c", "M71 66q5 4 9 0l-.5 18q-4 2-8 0z"),
    fill("#c4c8be", oval(74.5, 38, 14.5, 4)),
    fill("#4f5654", oval(74.5, 38.5, 11.5, 2.6)),
    // apples and chestnuts
    fill("#47361f", stroke(8, 95, 50, 5)),
    fill("#c9a13e", oval(39, 70, 11.5, 11)),
    fill("#a8372a", oval(22, 82, 12.5, 12)),
    fill("#bf5a30", oval(46, 86, 11.5, 10.5)),
    fill("#dc8a48", "M14 78q3-6 9-6-4 4-5 11zM38 83q3-5 8-5-4 3-4 9zM33 66q2-4 6-5-3 4-2 8z"),
    line("#3d2c1c", 1.4, "M39 61q1-3 4-4M22 71q0-3 2-5M47 77q1-2 3-3"),
    fill("#53301d", oval(68, 98, 6, 4.5) + oval(82, 100, 5.5, 4)),
    fill("#a8754a", stroke(64, 97, 7, 1.8) + stroke(79, 99, 6, 1.6)),
  ],
});

/** After Corot, Souvenir de Mortefontaine. */
const lake = (): Painting => ({
  after: "Corot, Souvenir de Mortefontaine",
  touches: [
    fill("#bccac9", box(0, 0, 160, 70), "#ece6d0"),
    fill("#9db0a3", "M0 60Q14 50 30 54T62 56T96 52T130 57T160 50V74H0Z"),
    fill("#c4d2cd", box(0, 70, 160, 26), "#93a79c"),
    fill("#8a9f8f", stroke(4, 74, 46, 3) + stroke(58, 77, 40, 2.400) + stroke(104, 74, 50, 3)),
    fill("#e9ead9", stroke(34, 82, 50, 2) + stroke(70, 87, 40, 1.800)),
    fill("#77824f", "M0 92Q36 84 74 92T160 88V120H0Z", "#3f4a2c"),
    // the great tree leans in from the right
    fill("#4a4030", "M112 112Q118 84 108 62Q100 44 84 34L87 31Q104 40 112 56Q116 40 128 26L131 28Q120 46 119 64Q124 88 128 112Z"),
    loose("#4f5f3c", scatter(21, 60, 116, 22, 50, 26, [4, 8])),
    loose("#6c7c4c", scatter(22, 64, 110, 18, 50, 21, [2.5, 5])),
    loose("#98a56e", scatter(23, 54, 102, 14, 48, 17, [1.4, 3])),
    // the thin one on the left
    line("#54462f", 2.2, "M34 104Q38 80 32 60Q28 46 34 30"),
    line("#54462f", 1.2, "M34 78Q26 70 18 68M35 70Q44 60 50 58M32 56Q24 48 22 40M33 50Q42 42 44 36"),
    loose("#76865a", scatter(31, 34, 33, 44, 20, 23, [1.2, 2.8])),
    // a woman reaches up, two children with her
    fill("#a4553c", "M44 106l3-14h5l4 14z"),
    fill("#e6d3b0", "M46 93l1-8h5l1 8z"),
    line("#d9ab86", 1.5, "M48 86L42 76M51 86L46 75"),
    fill("#c98f6c", oval(49.5, 82, 2.4)),
    fill("#38506a", "M62 108l2-9h4l2.500 9z"),
    fill("#ead9b8", "M22 110l2-8h4l2 8z"),
    fill("#c98f6c", oval(66, 97, 2) + oval(26, 100, 2)),
    loose("#e8d28c", scatter(41, 22, 84, 110, 74, 7, [0.6, 1.2])),
  ],
});

/** After Caspar David Friedrich, L'Arbre aux corbeaux. */
const crows = (): Painting => ({
  after: "Caspar David Friedrich, L'Arbre aux corbeaux",
  touches: [
    fill("#5c6791", box(0, 0, 160, 88), "#f4b060"),
    fill("#b58a98", stroke(0, 34, 90, 7) + stroke(74, 26, 86, 7) + stroke(20, 48, 80, 5)),
    fill("#f0a765", stroke(6, 60, 70, 5) + stroke(84, 54, 76, 5) + stroke(50, 68, 80, 4)),
    fill("#fbdc8e", stroke(0, 78, 100, 7) + stroke(80, 74, 80, 6)),
    fill("#7d6d86", "M0 88V80l14-4 10 5 16 1 12 5zM120 88l18-6 22-2v8z"),
    fill("#4f3b38", "M0 92Q32 78 66 84T122 88T160 84V120H0Z", "#231a1a"),
    fill("#7a5240", stroke(18, 96, 50, 3) + stroke(92, 98, 48, 3) + stroke(50, 108, 60, 3)),
    // the oak, all elbows
    line("#2b2022", 7, "M76 102Q80 86 74 74"),
    line("#2b2022", 4.6, "M74 76Q64 64 70 50Q76 40 68 28M75 74Q88 62 100 60"),
    line("#2b2022", 2.6, "M70 52Q56 46 46 50Q38 52 34 44M100 60Q114 60 118 48Q122 40 132 42M72 42Q86 36 88 24Q90 16 98 14M68 28Q60 20 62 10M90 62Q98 48 110 40"),
    line("#2b2022", 1.3, "M46 50Q36 58 28 56M50 48Q48 38 40 34M56 47Q58 36 52 28M34 44L26 42M118 48Q112 40 116 30M132 42L142 36M126 41L130 32M88 24L80 16M98 14L108 18M94 15L96 6M62 10L54 6M64 18L72 10M110 40L108 30M110 40L120 36M104 60Q112 68 122 66M80 40L94 40M66 32L56 34"),
    // the crows
    fill("#1d1719", "M112 27q3-3 6-1l4-3-2 5q-3 4-7 2zM36 31q3-3 6-1l4-2-2 4q-3 4-7 2z"),
    line("#1d1719", 1.3, "M16 22q4-4 7 0q4-4 7 0M30 12q3-3 5 0q3-3 5 0M130 18q4-4 7 0q4-4 7 0M144 28q3-3 5 0q3-3 5 0M122 8q3-3 5 0q3-3 5 0"),
    fill("#6d4a3a", "M104 104q10-8 26-6l12 6-6 5h-28z"),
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
    loose("#8d97a0", scatter(61, 22, 40, 22, 48, 13, [6, 12], 0.62) + scatter(62, 18, 130, 34, 40, 11, [6, 11], 0.6)),
    loose("#f2ead6", scatter(63, 18, 46, 13, 44, 9, [4, 9], 0.62) + scatter(64, 15, 128, 25, 34, 8, [4, 8], 0.6)),
    loose("#6f7b86", scatter(65, 12, 52, 34, 46, 5, [5, 9], 0.45) + scatter(66, 9, 126, 46, 34, 4, [4, 8], 0.45)),
    fill("#7d93a2", "M0 72Q20 60 44 66T84 64T122 58T160 66V80H0Z"),
    fill("#6d7a4a", "M0 78Q40 68 80 72T160 70V120H0Z", "#4d5630"),
    // the ray of sun on the field
    fill("#eed67f", "M46 81Q74 73 112 77Q126 80 108 84Q76 90 46 81Z"),
    fill("#c9b35f", stroke(56, 82, 48, 1.8) + stroke(70, 79, 36, 1.4)),
    fill("#46522e", stroke(0, 80, 50, 4) + stroke(104, 88, 60, 5)),
    // a mill beside it, a castle on the hill
    fill("#5c4630", "M71 78l1.5-11h5l1.5 11z"),
    line("#4a3726", 1.1, "M75 66L66 58M75 66L84 57M75 66L68 75M75 66L83 74"),
    fill("#5d6a3c", "M112 82Q126 62 146 62T160 68V92Q136 92 112 82Z", "#46512d"),
    fill("#a8906a", "M126 66V52h4v-4h5v6h5V44h7v8h4v14z", "#84704f"),
    fill("#5b4a35", box(129, 56, 2, 4) + box(142, 49, 2.4, 4) + box(136, 59, 2, 4)),
    // the river, its bridge, and people who bathe
    fill("#8fa9b2", "M64 88Q84 92 74 98Q56 104 66 110T84 120H142Q118 108 112 102T96 90Q82 86 64 88Z", "#5f7a86"),
    fill("#dfe5dc", stroke(74, 95, 26, 1.5) + stroke(72, 104, 34, 1.600) + stroke(88, 112, 34, 1.600)),
    fill("#a18a66", "M18 98V90Q42 80 68 88V98h-6a7 7 0 0 0-14 0h-6a7 7 0 0 0-14 0z", "#7c6a4c"),
    fill("#3c3b22", "M0 96Q26 96 48 104T72 120H0ZM160 98Q134 100 122 110T112 120H160Z", "#24240f"),
    loose("#5f6b38", scatter(67, 20, 16, 94, 18, 9, [2.500, 5.500]) + scatter(68, 14, 150, 100, 12, 7, [2, 4.500])),
    fill("#e2b48c", "M94 106l1-6h3l1 6zM102 108l1-5h2.600l1 5z" + oval(96.5, 98.5, 1.5) + oval(104.3, 101.6, 1.3)),
    fill("#a5432f", "M52 108l2-8h4l2 8z"),
    fill("#e2b48c", oval(56, 98.5, 1.7)),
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
    fill("#c9622c", oval(36, 105, 14, 6)),
    fill("#f7a63c", "M28 107q-1-8 4-12 0 4 2 5 1-7 5-10 0 6 3 8 3 3 2 9z"),
    fill("#ffe48e", "M32 107q0-5 3-7 1 2 2 2 1-3 2-4 2 5 1 9z"),
    fill("#0c141c", "M12 112q0-11 5-12t5 12zM50 112q-1-11 5-12t6 12zM62 113q0-9 4-10t5 10z" + oval(17, 98, 2.6) + oval(55, 98, 2.6) + oval(66, 101, 2.4)),
    fill("#d9853c", "M21 101q2 2 1.5 9l-1.5 1zM50.500 102q-1 3-.5 9l1.5 1 .5-9z"),
  ],
});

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

/** The eight canvases a project can get, and the large one for all work together. */
export const PAINTINGS: Painting[] = [seaport(), crows(), stillLife(), lake(), ruins(), astronomer(), night(), sunbeam()];
export const COURT: Touch[] = court();

/**
 * Which project gets which painting, from the ids in the order the projects were made. Any eight that follow each
 * other have eight different ones. A project keeps its painting for as long as it lives: on the easel, on the red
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
