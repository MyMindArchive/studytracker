import { blades, box, cast, cloud, each, fill, glaze, glitter, hair, inside, late, leaves, line, loose, n, oval, person, area, put, ripples, scatter, steps, stroke, tree, type Person, type Touch } from "./brush";
import { PANES, PYRAMID_H, PYRAMID_LEAD, PYRAMID_W } from "./pyramid";

/**
 * The pictures of the Louvre skin. Every one keeps one light: the sun, the moon, a window or a fire stands somewhere,
 * and what it lights, what throws a shadow and what shines on the water follows from there.
 */
export interface Painting {
  /** what it is painted after; all of these hang in the Louvre */
  after: string;
  touches: Touch[];
}

/** The size of a project's canvas, and of the large one. */
export const CANVAS = { w: 160, h: 120 };
export const LARGE = { w: 330, h: 206 };

/** A three-master from the side, her bow to the left, the waterline on 0. `lit` is where the light catches her. */
const ship = (x: number, y: number, size: number, way: 1 | -1, [hull, deck, rope, sail, lit]: [string, string, string, string, string]): Touch[] => {
  const at = (d: string) => put(d, x, y, size, way);
  const masts: [number, number][] = [[-13, -50], [2, -60], [16, -42]];
  const yards: [number, number, number][] = [[-13, -20, 11], [-13, -33, 8.5], [-13, -43, 5.5], [2, -22, 12.5], [2, -38, 9.5], [2, -51, 6.5], [16, -20, 8], [16, -32, 6]];
  return [
    // the ropes first: they run behind the yards
    hair(rope, 0.35 * size, at(`${each(masts, ([m, top]) => `M${m} ${top}L${m - 7} -6M${m} ${top}L${m + 7} -6M${m} ${top * 0.72}L${m + 5} -6M${m} ${top * 0.72}L${m - 5} -6`)}M-38 -15L-13 -50M-31 -12L-13 -33M-13 -50L2 -60M2 -60L16 -42M16 -42L26 -13`)),
    line(rope, 1.15 * size, at(`${each(masts, ([m, top]) => `M${m} -5L${m} ${top}`)}M-23 -8L-39 -15.5`)),
    line(rope, 0.75 * size, at(each(yards, ([m, h, half]) => `M${m - half} ${h + 0.8}L${m + half} ${h - 0.8}`))),
    // the sails are furled, a roll under every yard
    fill(sail, at(each(yards, ([m, h, half]) => `M${m - half * 0.9} ${h + 1}Q${m - half * 0.45} ${h + 4.2} ${m} ${h + 1.8}Q${m + half * 0.45} ${h + 3.6} ${m + half * 0.9} ${h - 0.3}L${m} ${h + 0.2}Z`))),
    fill(hull, at("M-27 -8Q-20 -5.5 -8 -5.2L12 -5.6L14 -9.5L25 -12.5L27 -12L26 -3Q24 1.5 19 1.8L-17 1.8Q-24 0 -27 -8Z")),
    fill(deck, at("M-26 -7Q-18 -4.2 -6 -4L13 -4.4L15 -8L26 -10.8L25.8 -8.8L15.5 -6L13.5 -2.6L-6 -2.3Q-18 -2.6 -25 -5.2Z")),
    late(hull, at(each(steps(-17, 4.4, 8), (g) => `M${g} -3.9L${g + 1.6} -3.9L${g + 1.6} -2.7L${g} -2.7Z`))),
    late(lit, at("M18 -9.8L20 -10.4L20 -8.6L18 -8ZM21.5 -10.7L23.5 -11.2L23.5 -9.4L21.5 -8.9Z")),
    hair(lit, 0.5 * size, at("M-26.5 -7.8Q-19 -5.3 -8 -5L12 -5.4L14 -9.3L25 -12.3")),
    late(lit, at("M2 -60L10 -61.5L6 -60L10 -58.5L2 -58ZM-13 -50L-7 -51L-10 -50L-7 -48.8L-13 -48.5Z")),
  ];
};

/** After Claude Lorrain, Port de mer au soleil couchant. The sun is low over the sea, so everybody's shadow comes towards you. */
const seaport = (): Touch[] => {
  const [sx, sy] = [92, 60];
  /** the palace runs towards the sun: a height at the near end, and where it is `x` further on */
  const at = (x: number, h: number) => sy + 14 + ((h - 74) * (sx - x)) / sx;
  const xs = steps(0, 1, 7).map((k) => sx - sx / (1 + k * 0.125));
  const band = (from: number, to: number, a: number, b: number) => area(from, at(from, a), to, at(to, a), to, at(to, b), from, at(from, b));
  const end = xs[6];
  return [
    fill("#5d8bb0", box(0, 0, 160, 75), "#fbc26a", "#ecd6a4"),
    loose("#f4dfb6", stroke(34, 15, 70, 4) + stroke(60, 20, 58, 3) + stroke(96, 11, 62, 4) + stroke(44, 30, 40, 2.6) + stroke(104, 33, 50, 3)),
    late("#f1b98a", stroke(44, 16.5, 50, 2) + stroke(104, 13, 44, 2) + stroke(110, 34.5, 36, 1.5) + stroke(52, 41, 34, 1.8) + stroke(100, 45, 46, 2)),
    ...[30, 24, 18, 12.5, 9].map((a) => glaze("#ffedb2", 0.24, oval(sx, sy, a, a * 0.9))),
    fill("#fff6d2", oval(sx, sy, 6)),
    // far coast, and the lighthouse on the end of the mole
    fill("#c0a98a", "M48 75Q56 70 66 72.5T84 73.5L84 75.5H48ZM104 75.5Q122 70 138 72T160 70V75.5Z"),
    fill("#a8917a", "M62 75.5L62.8 56L61.8 56L61.8 54.5L63 54.5L63 50.5Q65.5 47.5 68 50.5L68 54.5L69.2 54.5L69.2 56L68.2 56L69 75.5ZM56 75.5L56 73L78 72.5L78 75.5Z"),
    late("#f7cf8a", "M67 56L68.2 56L69 73L67.6 73ZM64.5 51h2v2.5h-2z"),
    // the sea
    fill("#e9bd70", box(0, 74.5, 160, 46), "#27525f", "#8d9a80"),
    late("#6b8f93", ripples(5, 46, [2, 158], [78, 104], [5, 20], 0.05)),
    late("#c99f62", ripples(6, 26, [30, 150], [77, 96], [5, 16], 0.05)),
    late("#fff0bd", glitter(7, sx, [76, 104], [15, 24], 17)),
    // the palace on the left: two orders of columns under a balustrade
    fill("#b98d5a", band(0, end, 6, 97), "#7d5c3e"),
    fill("#dcb072", band(0, end + 1.5, 4, 8) + band(0, end + 1.2, 48, 52)),
    late("#8b6743", band(0, end + 1, 8, 9.5) + band(0, end + 1, 52, 53.5)),
    hair("#dcb072", 0.7, each(steps(0, 1, 22), (k) => { const x = sx - sx / (1 + k * 0.0345); return `M${n(x)} ${n(at(x, 4))}V${n(at(x, 0.5))}`; }) + `M0 0.5L${n(end)} ${n(at(end, 0.5))}`),
    fill("#5a4230", each(xs.slice(0, 6), (x, k) => { const [a, b] = [x + (xs[k + 1] - x) * 0.4, x + (xs[k + 1] - x) * 0.82]; return area(a, at(a, 18), b, at(b, 18), b, at(b, 41), a, at(a, 41)); })),
    fill("#3b2a20", each(xs.slice(0, 6), (x, k) => { const w = xs[k + 1] - x; const [a, b] = [x + w * 0.34, x + w * 0.88]; return `M${n(a)} ${n(at(a, 97))}V${n(at(a, 66))}Q${n((a + b) / 2)} ${n(at((a + b) / 2, 56))} ${n(b)} ${n(at(b, 66))}V${n(at(b, 97))}Z`; })),
    fill("#e6bd80", each(xs, (x, k) => { const w = (k < 6 ? xs[k + 1] - x : 3) * 0.26; return area(x, at(x, 11), x + w, at(x + w, 11), x + w, at(x + w, 48), x, at(x, 48)) + area(x, at(x, 55), x + w, at(x + w, 55), x + w, at(x + w, 97), x, at(x, 97)); })),
    late("#fbdc9c", each(xs, (x, k) => { const w = (k < 6 ? xs[k + 1] - x : 3) * 0.26; return area(x + w * 0.6, at(x, 11), x + w, at(x + w, 11), x + w, at(x + w, 48), x + w * 0.6, at(x, 48)) + area(x + w * 0.6, at(x, 55), x + w, at(x + w, 55), x + w, at(x + w, 97), x + w * 0.6, at(x, 97)); })),
    // its steps go down to the water
    fill("#c79d68", area(0, 97, end + 1, at(end, 97), 50, 84, 50, 86, 0, 101)),
    fill("#9c7850", area(0, 101, 50, 86, 53, 86.5, 53, 88.5, 0, 105.5)),
    fill("#745638", area(0, 105.5, 53, 88.5, 56, 89, 56, 91, 0, 111)),
    hair("#eccb92", 0.5, "M0 97L50 84M0 101L53 86.5M0 105.5L56 89"),
    // the ship lies at anchor and looks down into the water
    glaze("#1e3038", 0.5, "M108 87Q132 92 156 87L150 97Q134 103 114 96Z"),
    hair("#2c3f42", 0.7, "M121 90l-1 5 2 5-1 5M134 91l2 5-2 6 1 5M146 90l-1 5 1 4"),
    ...ship(133, 87, 0.98, 1, ["#3f2d20", "#7c5a38", "#4a3525", "#e2c591", "#ffd98a"]),
    // a boat is rowed ashore
    late("#d39c58", stroke(64, 97.5, 24, 1.5)),
    fill("#41301f", "M66 93.5Q75 96.5 85 93L82.5 97.5H69Z"),
    line("#41301f", 0.7, "M72 94L64 99M79 94L87 99.5"),
    ...person(71.5, 95, 7, "#7c3f33", { hair: "#2d2018" }),
    ...person(79, 94.8, 6.5, "#46606f", { hair: "#c8a86c" }),
    // the shore, and who is on it
    fill("#6d5238", "M0 109Q26 101 58 107T116 111T160 106V120H0Z", "#2b2118"),
    late("#a37d50", stroke(18, 108, 34, 1.2) + stroke(64, 109.5, 40, 1.1) + stroke(118, 111, 38, 1.1)),
    glaze("#1d140e", 0.45, cast(17, 113, 15, -9, 6) + cast(24, 113, 15, -8, 6) + cast(33, 114, 15, -7, 5) + cast(60, 113.5, 13, -4, 6) + cast(66, 114, 13, -3, 6) + cast(126, 114.5, 12, 5, 5)),
    ...person(17, 113, 15, "#9c4636", { hair: "#30221a" }),
    ...person(24, 113, 14.5, "#d9bd8b", { hair: "#5a3a26", below: "#6b7f86", arms: [[0.26, 0.12]] }),
    ...person(33, 114, 15, "#3f637c", { hair: "#30221a", arms: [[-0.24, 0.02]] }),
    ...person(60, 113.5, 13, "#e8d3a6", { hair: "#4a2f20" }),
    ...person(66, 114, 12.5, "#6f6a42", { hair: "#30221a", arms: [[0.42, 0.2]] }),
    ...person(126, 114.5, 12, "#8c5a35", { hair: "#30221a" }),
    // bales, a barrel, an anchor
    fill("#8a6539", "M100 115V109.5L109 108.5V114.5ZM109 114.5V110.5L116 110V114.2Z" + oval(120.5, 112, 2.3, 3)),
    line("#3a2a1c", 0.8, "M100 112.2L109 111.3M104.5 115V109M120.5 109V115M118.3 112H122.7M44 110V118M40 114.5Q44 120 48 114.5M41.5 111.5H46.5"),
    
  ];
};

/** After Chardin, Le Gobelet d'argent: the goblet on the left, the bowl on the right, three red apples between them. Light from the upper left. */
const stillLife = (): Touch[] => {
  const apple = (x: number, y: number, r: number, skin: string, dark: string): Touch[] => [
    fill(skin, `M${n(x)} ${n(y - r * 0.8)}Q${n(x + r * 0.5)} ${n(y - r * 1.12)} ${n(x + r * 0.95)} ${n(y - r * 0.45)}Q${n(x + r * 1.2)} ${n(y + r * 0.35)} ${n(x + r * 0.5)} ${n(y + r * 0.88)}Q${n(x)} ${n(y + r * 1.02)} ${n(x - r * 0.5)} ${n(y + r * 0.88)}Q${n(x - r * 1.2)} ${n(y + r * 0.35)} ${n(x - r * 0.95)} ${n(y - r * 0.45)}Q${n(x - r * 0.5)} ${n(y - r * 1.12)} ${n(x)} ${n(y - r * 0.8)}Z`, dark),
    glaze("#4a1512", 0.38, `M${n(x + r * 0.95)} ${n(y - r * 0.4)}Q${n(x + r * 1.2)} ${n(y + r * 0.35)} ${n(x + r * 0.5)} ${n(y + r * 0.88)}Q${n(x)} ${n(y + r)} ${n(x - r * 0.5)} ${n(y + r * 0.86)}Q${n(x + r * 0.6)} ${n(y + r * 0.6)} ${n(x + r * 0.95)} ${n(y - r * 0.4)}Z`),
    hair("#d9693c", 0.5, `M${n(x - r * 0.3)} ${n(y - r * 0.72)}Q${n(x - r * 0.85)} ${n(y - r * 0.1)} ${n(x - r * 0.62)} ${n(y + r * 0.5)}M${n(x - r * 0.1)} ${n(y - r * 0.7)}Q${n(x - r * 0.4)} ${n(y)} ${n(x - r * 0.2)} ${n(y + r * 0.6)}M${n(x + r * 0.15)} ${n(y - r * 0.7)}Q${n(x + r * 0.3)} ${n(y - r * 0.2)} ${n(x + r * 0.25)} ${n(y + r * 0.35)}`),
    glaze("#5d1f17", 0.7, oval(x + r * 0.04, y - r * 0.78, r * 0.2, r * 0.07)),
    glaze("#f2a878", 0.55, oval(x - r * 0.42, y - r * 0.34, r * 0.32, r * 0.34)),
    late("#fbe9c8", oval(x - r * 0.5, y - r * 0.42, r * 0.1, r * 0.14)),
    line("#3a2817", 0.8, `M${n(x + r * 0.05)} ${n(y - r * 0.76)}Q${n(x + r * 0.02)} ${n(y - r * 1)} ${n(x + r * 0.2)} ${n(y - r * 1.1)}`),
  ];
  return [
    fill("#8a7354", box(0, 0, 160, 92), "#7d664a", "#9a8260"),
    // the wall is only paint: thin, uneven, lighter where the light falls on it
    ...[[70, 40], [58, 33], [46, 27], [34, 20]].map(([a, b]) => glaze("#c9ae84", 0.12, oval(88, 38, a, b))),
    glaze("#2f2418", 0.32, "M0 0H160V14Q110 6 60 12T0 30Z"),
    late("#a08a66", ripples(12, 34, [4, 156], [4, 80], [10, 24], 0.05)),
    late("#74603f", ripples(13, 26, [4, 156], [4, 84], [9, 20], 0.05)),
    // the stone shelf, worn along its edge
    fill("#b99a6c", box(0, 86, 160, 18), "#9c7c52"),
    fill("#6c5236", "M0 104H34L38 105.5L46 104H112L117 105.8L124 104H160V120H0Z", "#3d2d20"),
    late("#d6ba8a", stroke(0, 103.5, 60, 0.9) + stroke(58, 103.5, 70, 0.9) + stroke(118, 103.5, 42, 0.8)),
    late("#8b6d47", ripples(14, 18, [6, 154], [89, 101], [8, 20], 0.05)),
    hair("#4b3825", 0.5, "M20 108l7 3 4 6M96 108l-5 4 2 7M140 107l6 5"),
    // shadows on the shelf, all to the right
    glaze("#2c1d12", 0.5, "M30 92Q52 88 62 93Q52 98 28 95ZM62 97Q86 91 112 97Q92 103 62 100ZM108 92Q140 86 160 92V97Q134 101 106 95ZM118 103Q130 99 142 102Q134 106 118 105Z"),
    glaze("#2c1d12", 0.22, "M138 58Q152 52 156 68Q157 78 155 86H140Q146 72 138 58Z"),
    // the bowl, brown glaze over clay, and its spoon
    fill("#a5622f", "M94 60Q95 88 111 91.5H131Q147 88 148 60Z", "#4d2c18", "#7d4524"),
    glaze("#2b160b", 0.42, "M148 60Q147 88 131 91.5H118Q138 84 140 60Z"),
    glaze("#e5a865", 0.55, "M98 66Q99 80 107 87L110 87Q103 78 103 66Z"),
    late("#ffe2b0", "M100.5 69Q101 75 103.5 79L104.8 78.5Q102.5 74 102.5 68.8Z"),
    hair("#5d331a", 0.6, "M95.5 68Q121 76 146.5 68M97 74Q121 82 145 74"),
    fill("#c4874b", oval(121, 60, 27, 6.8)),
    fill("#3a2114", oval(121, 61, 23.5, 4.9)),
    late("#6b3f22", "M98 62Q104 66.5 121 66Q138 66.5 144.5 61.5Q138 64.5 121 64.5Q104 64.5 98 62Z"),
    line("#8b6a38", 3.2, "M116 63L150 36"),
    line("#dcbb80", 1.7, "M115.5 62.5L149.5 35.5"),
    fill("#e3c48b", put("M-4 1Q-3 -3 1 -3.2Q4 -2.5 3 0.5Q1 3 -4 1Z", 151, 35, 1)),
    // the goblet: silver has no colour of its own, it takes the shelf, the wall and the apples into its side
    fill("#9aa09b", "M17 33Q18.5 62 21.5 88Q34.5 93.5 47.5 88Q50.5 62 52 33Z", "#5c605c", "#868c87"),
    late("#50534e", "M41 40Q45 62 42 90L47.5 88Q50.5 62 52 33L46 36Q46 38 41 40Z"),
    late("#767b75", "M29 38Q30 64 30 91L34.5 91.5L34 38Z"),
    late("#eef0e6", "M21.5 39Q22.5 64 25.5 88L28 89Q26 64 25.5 39.5Z"),
    late("#ffffff", "M22.5 44Q23.2 58 24.5 68L25.7 68Q24.8 56 24.6 44Z"),
    late("#d5d6c9", "M48 40Q47.5 60 45 84L46 84Q49 60 50 40Z"),
    glaze("#b8402c", 0.55, "M36.5 66Q42 61 47.5 64.5Q47.5 74 45.8 83Q41 86 37 83Q35 74 36.5 66Z"),
    glaze("#e58b4a", 0.5, "M40 68Q42.5 66 44 68L43 75Q41 76 40 74Z"),
    glaze("#c09f6d", 0.32, "M21 84Q34.5 89.5 47.9 84L47.5 88Q34.5 93.5 21.5 88Z"),
    hair("#5e635e", 0.6, "M18 44Q34.5 49 51 44"),
    fill("#cdd1c7", oval(34.5, 33, 17.5, 4.7)),
    fill("#4a4f4b", oval(34.5, 33.7, 15, 3.4)),
    late("#8d938c", "M20 34.5Q26 37.5 34.5 37.2Q43 37.5 49 34.5Q43 36 34.5 36Q26 36 20 34.5Z"),
    late("#ffffff", "M18.5 31.5Q23 28.6 30 28.4L30 29.1Q23.5 29.5 19.5 32Z"),
    // three red apples, two chestnuts at the edge of the shelf
    ...apple(79, 74, 11, "#b93a2b", "#742219"),
    ...apple(65.5, 87, 11.5, "#c9492f", "#842a1e"),
    glaze("#30100c", 0.4, "M76 80Q80 86 79 96Q84 96 87 92Q80 88 80 79Z"),
    ...apple(91, 88.5, 11.5, "#bf3f2d", "#7a261c"),
    fill("#6b3a1e", "M115 100.5Q116 95.5 121 95Q127 95.5 127 99.5Q126 103.5 120.5 103.5Q116 103.5 115 100.5ZM129 102.5Q129.5 98.5 134.5 98Q140 98.5 139.5 102Q138 105.5 134 105.5Q130 105.5 129 102.5Z", "#3f2112"),
    late("#d6b487", "M115.5 101Q118 103 120.5 103.5Q117 103.8 115.5 101ZM129.5 103Q131.5 105 134 105.5Q130.5 105.5 129.5 103Z"),
    late("#eec795", oval(119, 97.3, 1.5, 0.7) + oval(132.5, 100, 1.3, 0.6)),
  ];
};

/** After Corot, Souvenir de Mortefontaine. Mist over the pond, the light behind it. */
const lake = (): Touch[] => {
  const great = tree(9, 134, 112, { up: -1.78, long: 40, wide: 10.5, depth: 3, crook: 0.2, fork: 0.72, sag: -0.1 });
  const thin = tree(23, 30, 108, { up: -1.5, long: 33, wide: 2.4, depth: 2, crook: 0.2, fork: 0.8, sag: 0.05 });
  const crown = great.tips.filter(([, y]) => y < 62);
  return [
    fill("#aebfc4", box(0, 0, 160, 70), "#f3ead0", "#d7dcd2"),
    glaze("#fff6dc", 0.4, oval(66, 50, 60, 20)),
    loose("#e6e6da", stroke(6, 20, 70, 5) + stroke(40, 32, 60, 4) + stroke(0, 42, 50, 3.5)),
    // hills, then the far shore with its soft trees
    fill("#b1c0b8", "M0 63Q16 54 32 58T64 58T98 56T132 60T160 55V72H0Z"),
    loose("#a2b3a3", scatter(24, 34, 58, 60, 30, 9, [3, 6]) + scatter(25, 22, 20, 64, 20, 5, [2.5, 5]) + scatter(124, 14, 112, 66, 16, 3.5, [2, 4])),
    loose("#8ea290", scatter(125, 30, 62, 64, 26, 6, [2, 4.5]) + scatter(126, 16, 22, 67, 18, 3, [2, 3.6])),
    late("#c8d0bd", scatter(127, 22, 54, 56, 26, 6, [1, 2.2])),
    // the water holds them upside down
    fill("#c9d5cd", box(0, 70, 160, 28), "#8ea399"),
    late("#a3b5a8", ripples(128, 42, [2, 100], [71, 82], [8, 24], 0.07)),
    late("#8a9e92", ripples(129, 24, [30, 92], [72, 79], [7, 18], 0.07)),
    late("#eff0e0", ripples(130, 26, [6, 150], [74, 92], [8, 30], 0.035)),
    late("#74897c", ripples(131, 18, [0, 158], [84, 96], [10, 28], 0.04)),
    glaze("#f6f1dc", 0.5, stroke(-10, 70, 130, 3.5) + stroke(60, 68, 110, 3)),
    // reeds, the near bank
    hair("#6b7a52", 0.6, blades(132, 34, [96, 122], [92, 95], [4, 9], 1) + blades(133, 24, [0, 18], [93, 95], [4, 8], -0.6)),
    fill("#87904f", "M0 93Q36 86 74 93T160 87V120H0Z", "#3d4728", "#626d3a"),
    late("#a3a865", ripples(134, 30, [2, 130], [94, 104], [6, 18], 0.07)),
    glaze("#25301a", 0.42, "M160 94Q126 94 96 102Q88 108 112 111T160 118Z"),
    // the great tree stands on the right and leans over to the middle
    loose("#52634a", leaves(21, crown, 4, 7, [2.4, 4.6])),
    fill("#473b2d", great.wood + "M126 113Q129 108 129 100L139 100Q140 108 146 112Q136 110 126 113Z"),
    line("#473b2d", 0.8, great.twigs),
    hair("#94805d", 1.1, great.light),
    loose("#556642", leaves(22, crown, 5, 9, [1.6, 3.4])),
    late("#75864f", leaves(27, crown, 7, 9, [0.9, 2.2], -1.5, -1.5)),
    late("#a5ae74", leaves(28, crown, 5, 9.5, [0.6, 1.4], -3, -3)),
    // the thin one on the left, bent, with its last leaves
    fill("#5a4b34", thin.wood),
    line("#5a4b34", 0.7, thin.twigs),
    loose("#7f8e5f", leaves(31, thin.tips, 5, 5, [0.8, 1.9])),
    late("#a9ad78", leaves(32, thin.tips, 3, 5.5, [0.5, 1.1], -1, -1)),
    // a woman reaches up to it, two children with her: one points, one bends down for flowers
    glaze("#25301a", 0.4, stroke(44, 109.5, 24, 2.2) + stroke(16, 112, 14, 1.5) + stroke(66, 112, 18, 1.6)),
    ...person(52, 109, 27, "#e2cfae", { away: true, hair: "#5a3a26", below: "#a6563d", arms: [[-0.2, 0.42], [0.02, 0.44]] }),
    ...person(20, 112, 15, "#ead9b8", { hair: "#7a5230", below: "#c9b48c", arms: [[0.34, 0.2]] }),
    fill("#3b556f", "M67 112L69 103Q72 99 77 100.5L79 105L76 112Z"),
    line("#3b556f", 1.4, "M77 102L81 108"),
    fill("#d9a985", oval(79.5, 100.5, 1.8, 1.9) + oval(81.3, 108.7, 0.8)),
    late("#7a5230", "M77.7 100.5Q77.5 98 79.8 98Q81.5 98.3 81.2 99.5Q79 99 77.7 100.5Z"),
    hair("#6f7a44", 0.5, blades(41, 60, [2, 158], [104, 119], [2, 5], 0.6)),
    late("#f0dd9a", scatter(42, 30, 80, 113, 78, 6, [0.5, 1.1])),
    late("#e9c4b4", scatter(43, 14, 60, 114, 54, 5, [0.5, 1])),
  ];
};

/** The chance that grew the best oak out of sixty. */
const OAK = 304;

/** After Caspar David Friedrich, L'Arbre aux corbeaux: an oak on a barrow, and behind it the chalk cliffs of Arkona. The sun has just set. */
const crows = (): Touch[] => {
  const oak = tree(OAK, 79, 92, { up: -1.6, long: 36, wide: 9.5, depth: 4, crook: 0.36, fork: 0.95, lit: 1 });
  const [left, right] = [oak.tips.filter(([x, y]) => x < 70 && y > 4), oak.tips.filter(([x, y]) => x >= 70 && y > 4)];
  /** a crow in the air: two wings with a bend, a wedge for a tail */
  const flying = (x: number, y: number, s: number, tilt: number) => put(`M-5 ${-2 + tilt}Q-3 -2.6 -1 -0.4L0 -1L1 -0.4Q3 -3 5 ${-2.4 - tilt}Q3.2 -1 1.2 0.9L0.4 2.4L-0.4 2.4L-1.2 0.9Q-3 -0.8 -5 ${-2 + tilt}Z`, x, y, s);
  const sitting = (x: number, y: number, way: 1 | -1) => put("M-4.5 1.5Q-1.5 -0.5 0 -3.4Q1 -5.4 2.9 -4.9L5 -4.2L3.2 -3.5Q3 -0.5 0.5 1.2L0.2 2.6L-0.4 2.6L-0.6 1.5Q-2.5 2 -4.5 1.5Z", x, y, 1, way);
  const air: [number, number, number, number][] = [[12, 20, 1, 0.5], [27, 11, 0.8, -0.4], [136, 17, 1.05, 0.3], [149, 27, 0.8, -0.5], [122, 7, 0.7, 0.4], [7, 36, 0.6, 0], [18, 30, 0.55, 0.4], [5, 8, 0.6, -0.3], [148, 8, 0.6, 0.4], [106, 5, 0.5, 0], [24, 42, 0.45, 0.3], [140, 40, 0.5, -0.3], [152, 46, 0.4, 0.2], [32, 24, 0.5, -0.2]];
  const perch = (tips: [number, number][], k: number) => tips[Math.min(tips.length - 1, k)] ?? [40, 30];
  const [a, b] = [perch(left, 3), perch(right, 9)];
  return [
    fill("#4d5f90", box(0, 0, 160, 86), "#fbb958", "#b88f9c"),
    late("#a07d9c", stroke(-6, 30, 84, 5) + stroke(80, 24, 90, 5) + stroke(24, 40, 70, 4) + stroke(96, 38, 70, 4)),
    late("#d99a8d", stroke(0, 33, 60, 2.2) + stroke(92, 27, 60, 2.4) + stroke(30, 48, 84, 3) + stroke(108, 47, 56, 3)),
    late("#f3a45c", stroke(-4, 57, 74, 4) + stroke(78, 54, 90, 4) + stroke(40, 63, 90, 3.5) + stroke(-8, 66, 52, 3)),
    late("#ffdf8e", stroke(0, 73, 104, 5) + stroke(74, 71, 90, 5) + stroke(20, 67, 56, 1.8) + stroke(96, 65, 54, 1.8)),
    glaze("#fff0b4", 0.5, oval(48, 80, 30, 9)),
    // the sea, and the cliffs that run out into it
    fill("#8d90a8", box(0, 80, 160, 24), "#5d6a8c"),
    late("#e5b98c", ripples(48, 26, [4, 104], [81.5, 90], [6, 18], 0.05)),
    late("#4c5a80", ripples(49, 22, [0, 160], [84, 94], [8, 20], 0.05)),
    fill("#e9ddcb", "M0 83V75l7-1.5 9 1.5 8-1 8 3 5 5-1 1z"),
    late("#b9a9a4", "M6 83l1-7.5 1.5 7.5zM15 83l1.5-7 1.5 7zM25 83l0-6.5 3 6.5z"),
    fill("#66704f", "M0 77v-4.5l8-1.3 9 1.3 8-1 8 3.5-8-.6-8 1.2-9-1.5z"),
    // the barrow under the oak; the after-glow catches its edge
    fill("#5d443a", "M0 97Q28 95 48 88Q76 77 106 87Q130 95 160 92V120H0Z", "#1c1514", "#3a2a26"),
    late("#c07f4d", "M0 97Q28 95 48 88Q76 77 106 87Q130 95 160 92V93Q130 96.5 106 88.3Q76 78.5 48 89.3Q28 96.5 0 98.3Z"),
    hair("#7b563f", 0.5, blades(50, 90, [2, 158], [98, 116], [1.5, 4], 0.8)),
    hair("#2a1d19", 0.6, blades(51, 70, [2, 158], [104, 119], [2, 5], -0.6)),
    loose("#241918", scatter(52, 12, 132, 114, 22, 4, [2.5, 5], 0.6) + scatter(53, 9, 38, 115, 14, 3, [2, 4], 0.6)),
    // a broken stump, and a bough that came down long ago
    fill("#241a19", "M12 114Q15 108 15 101L13.5 96L16.5 98.5L18 91.5L20 97.5L23 94L22 101Q22.5 109 27 114Z"),
    late("#a5673f", "M20 98.5L22.5 95.5L21.5 101Q22 108 24.5 112.5L22.8 112.5Q20.2 106 20 98.5Z"),
    fill("#241a19", "M100 112Q116 104 138 104L143 99.5L143 103.5L150 104.5L143 107Q122 108 104 114Z"),
    late("#8a5c42", "M104 111Q118 105.5 138 105L139 105.7Q120 106.5 105 112Z"),
    // the oak, all elbows; its roots hold the hill
    fill("#231919", oak.wood + "M66 95Q73 92 73.5 82L83 82Q84 92 92 95Q86 94 83 97L79 94L74 97.5Q72 94 66 95Z"),
    line("#231919", 0.75, oak.twigs),
    hair("#8d5638", 0.6, oak.light),
    // the last leaves it kept
    loose("#a8542a", leaves(45, [...left, ...right].filter((_, i) => i % 3 === 0), 2, 3, [0.6, 1.3])),
    late("#d8823f", leaves(46, [...left, ...right].filter((_, i) => i % 4 === 1), 1, 3, [0.5, 1])),
    // two sit in it, the others come home
    fill("#171216", sitting(a[0], a[1] - 1.5, 1) + sitting(b[0], b[1] - 1.5, -1)),
    fill("#1b161c", each(air, ([x, y, s, t]) => flying(x, y, s, t))),
  ];
};

/** After Hubert Robert, Vue imaginaire de la Grande Galerie du Louvre en ruines (1796). The roof is gone, so the light comes from above. */
const ruins = (): Touch[] => {
  /** a fluted column with its base and its capital */
  const column = (x: number, top: number, w: number, foot: number, [stone, shade, edge]: [string, string, string]): Touch[] => [
    fill(stone, box(x, top, w, foot - top), shade),
    glaze("#2b1e12", 0.42, box(x + w * 0.62, top, w * 0.38, foot - top)),
    late(edge, box(x + w * 0.1, top, w * 0.14, foot - top)),
    hair(shade, 0.45, each([0.36, 0.52, 0.68, 0.84], (k) => `M${n(x + w * k)} ${top + 1}V${foot - 2}`)),
    fill(edge, box(x - w * 0.16, top - 2.8, w * 1.32, 3) + box(x - w * 0.14, foot - 3, w * 1.28, 3.6)),
  ];
  return [
    fill("#5b8dba", box(0, 0, 160, 80), "#efe2c2", "#a9c2cd"),
    ...cloud(51, 60, 34, 44, 15, ["#a9b6be", "#dcdcd2", "#fbf4e2"], 1),
    ...cloud(54, 84, 18, 28, 9, ["#b4c1c8", "#e4e3d8", "#fdf8ea"], 1),
    hair("#39424a", 0.5, "M76 14q1.5-1.5 2.5 0q1-1.5 2.5 0M84 9q1.2-1.2 2 0q.8-1.2 2 0M71 20q1-1 1.7 0q.7-1 1.7 0"),
    // the second arch and the bays that go on behind it
    fill("#c09e6a", "M56 48L70 50L75 46L82 51L88 52Q96 44 112 47L126 52V102H56Z", "#8f7349"),
    fill("#f0ecd8", "M94 102V74a13 13 0 0 1 26 0V102Z", "#dcc896"),
    fill("#b99d6b", "M98 102V80a9 9 0 0 1 18 0V102Z", "#a08553"),
    fill("#f7f2df", "M101 102V84a6 6 0 0 1 12 0V102Z", "#e2cfa0"),
    late("#9c8154", "M104 102V89a3 3 0 0 1 6 0V102h-1.5V89.5a1.5 1.5 0 0 0-3 0V102Z"),
    fill("#94784f", "M90 74a17 17 0 0 1 34 0h-4a13 13 0 0 0-26 0z"),
    hair("#6b5434", 0.5, "M91.5 66L95 68M96 60.5L98.5 64M103 57.5L104 61.5M111 57.5L110 61.5M118 60.5L115.5 64M122.5 66L119 68"),
    // the left side, its columns, and the vault that came down
    fill("#d9ba84", "M50 50L92 64V100L50 106Z", "#ab8a58"),
    fill("#5f4830", "M56 62Q58.5 58 61 62.8V104.5L56 105ZM66 65Q68 61.5 70 66V103.5L66 104ZM74.5 67.5Q76.2 64.5 78 68V102.5L74.5 103ZM82 69.5Q83.5 67 85 70V101.7L82 102Z"),
    late("#f0d6a2", "M52 52V105.5L54 105.3V52.7ZM62.5 56V104.3L64 104.1V56.5ZM71.5 59V103.3L72.8 103.1V59.4ZM79.5 61.5V102.3L80.6 102.2V61.9Z"),
    hair("#8a6c44", 0.5, "M50 57L92 68.5M50 60L92 70.5"),
    fill("#7a6040", "M50 30L62 27L66 34L74 31L78 40L88 44L92 64L50 52Z", "#a08150"),
    line("#5d482e", 0.8, "M56 30Q68 38 72 56M66 34Q76 42 80 60"),
    hair("#cbab75", 0.7, "M50 30.5L62 27.5L66 34.5L74 31.5L78 40.5L88 44.5"),
    late("#5d482e", "M54 38l4 2v5l-4-1.5zM61 41.5l4 2v5l-4-1.5zM69 46l3.5 2v5l-3.5-1.5zM54 47l4 1.5v3l-4-1.2z"),
    loose("#5d7440", scatter(52, 18, 80, 39, 9, 5, [1.2, 2.6]) + scatter(53, 15, 114, 45, 9, 4, [1.2, 2.5]) + scatter(55, 10, 62, 27, 6, 3, [1, 2.2])),
    late("#8b9d5c", scatter(56, 16, 79, 37, 9, 4, [0.6, 1.3]) + scatter(57, 12, 113, 43, 8, 3, [0.6, 1.2])),
    hair("#5d7440", 0.6, "M74 38q-1 6 1 9M84 44q2 5 0 9M112 47q-1 4 1 8M60 28q-2 4-1 8"),
    // the great arch you stand under
    fill("#735a3a", "M0 0H70Q58 9 57 20L62 27H0ZM100 0H160V28H113Q118 12 100 0Z", "#94764d"),
    late("#5b4529", each([4, 20, 36], (x) => `M${x} 3h11l-1 9h-11z`) + each([5, 21, 37], (x) => `M${x - 1} 14h11l-.6 5h-11z`) + "M121 3h11l1 9h-11zM137 2.5h11l1 9h-11zM153 2h7v9h-6zM122 14h11l.6 5h-11zM138 13.5h11l.6 5h-11z"),
    late("#a3855a", each([6.5, 22.5, 38.5], (x) => `M${x} 5h6.5l-.5 5h-6.5z`) + "M123.5 5h6.5l.6 5h-6.5zM139.5 4.5h6.5l.6 5h-6.5z"),
    fill("#c8a26a", "M0 32H22V98L0 102Z", "#9a7848"),
    line("#83653f", 0.6, "M0 46H22M0 58H22M0 70H22M0 82H22M11 32V46M6 46V58M15 58V70M8 70V82M14 82V98"),
    late("#ddbb85", "M1 47h4v10h-4zM12 33h9v12h-9zM1 71h6v10h-6z"),
    fill("#33281d", box(22, 32, 34, 67) + box(119, 30, 34, 73), "#4a3a28"),
    glaze("#c69f68", 0.25, "M34 98V60Q38 52 42 60V98ZM132 102V60Q137 52 142 60V102Z"),
    ...column(24, 34.5, 9, 98, ["#8d6f48", "#5e4830", "#a98a5b"]),
    ...column(44, 34.5, 9.5, 98, ["#d0ad75", "#97774a", "#ecd09a"]),
    ...column(121, 32.5, 10, 102, ["#d0ad75", "#97774a", "#ecd09a"]),
    ...column(143, 32.5, 9, 102, ["#8d6f48", "#5e4830", "#a98a5b"]),
    fill("#b28c5a", "M0 24L62 20L65 28L58 33H0ZM112 20L160 16V31H114Z", "#6b5233"),
    fill("#e3c58d", "M0 22L63 18V21L0 25.5ZM111 18L160 14V17L111 21Z"),
    late("#7e6240", each(steps(2, 5, 12), (x) => `M${n(x)} ${n(26.8 - x * 0.05)}h2.4v2.4h-2.4z`) + each(steps(116, 5, 9), (x) => `M${x} ${n(23.5 - (x - 116) * 0.08)}h2.4v2.4h-2.4z`)),
    fill("#8f7148", box(153, 32, 7, 70), "#6b5233"),
    hair("#3c2d1d", 0.6, "M8 34l3 7-2 6 4 8M156 40l-1 8 3 7-2 9M30 0l2 8-3 5M135 0l-2 7 3 6"),
    // the light that falls through the roof
    glaze("#fff1c8", 0.2, "M70 0H100L122 104H64Z"),
    // the ground, and what lies on it
    fill("#8a7049", "M0 100L56 97H122L160 102V120H0Z", "#2f261c", "#5d4932"),
    glaze("#ffe9b4", 0.38, "M64 99L120 99L112 108L70 109Z"),
    late("#6e5738", ripples(58, 24, [4, 156], [100, 116], [7, 20], 0.07)),
    fill("#cba268", "M4 90L25 87L29 105L10 109Z", "#8f6d42"),
    hair("#6d5232", 0.7, "M8 92.5L24 90M9.5 97L25.5 94.5M10.5 101.5L26.5 99"),
    late("#6d5232", "M10 109L29 105L30 108L13 112Z"),
    fill("#a48659", "M100 104l10-6 9 4-3 8h-12zM70 113l12-3 6 4-8 5zM134 106l12-4 8 5-8 6z", "#6d5637"),
    late("#d6b681", "M100 104l10-6 9 4-10 4zM70 113l12-3 6 4-10 2zM134 106l12-4 8 5-10 3z"),
    fill("#5d4a33", "M104 110h12l3-8 2 9-6 5h-10z"),
    hair("#687a43", 0.6, blades(59, 40, [2, 158], [103, 118], [1.5, 4], 0.4)),
    // Apollo still stands, and somebody sits down to draw him
    fill("#5c4931", "M51 93H66V96H51ZM52.5 96H64.5V102H52.5Z", "#3f3121"),
    fill("#557062", "M54.5 93L55.5 79Q53.5 71 57 68.5L61 68L70.5 70.8L70.5 72.6L63 73.2L62 80L63 93L60 93L59 83L57.5 93Z" + oval(58.7, 65.2, 2.2, 2.5)),
    late("#8fae9b", "M56 71Q55 75 56.5 79L56 91L57 91L57.5 79Q56.5 74 57.5 70.5ZM61 69L70 71.5L64 72Z" + oval(58, 64.5, 0.9, 1.2)),
    glaze("#1d140d", 0.45, cast(48, 112, 19, 10, 3) + stroke(30, 111, 22, 2) + stroke(82, 105, 18, 1.6)),
    ...person(48.5, 112, 19, "#b3392c", { away: true, hair: "#2d2018", arms: [[-0.26, 0.06]] }),
    fill("#e9dcc0", "M31 104Q30 97.5 35 96Q40 96 41 101L45 103L45 111L41.5 111L41 106L33 109Z"),
    fill("#d3a07b", oval(35.5, 93.7, 1.9, 2.1)),
    late("#4a2f20", "M33.5 93.5Q33.3 91 35.7 91Q38 91.2 37.5 93Q35 92 33.5 93.5Z"),
    fill("#8f3d30", "M84 105Q84.5 97 89 96Q94 96.5 95 105Z"),
    fill("#d3a07b", oval(89, 93.7, 1.8, 2)),
    late("#30221a", "M87 93.5Q87 91 89 91Q91.3 91.2 91 93.3Q88.5 92.3 87 93.5Z"),
    fill("#f6eed6", "M77 98.5l9-3 2 6-9 3z"),
    hair("#7a5a3a", 0.6, "M80 99.5l1.5 3M82 98.5q1.5 1 1 3.5"),
  ];
};

/** After Vermeer, L'Astronome (1668). All light comes from the window on the left. */
const astronomer = (): Touch[] => [
  fill("#6d6446", box(0, 0, 160, 120), "#2c2619", "#4d4630"),
  // the wall is lightest where the window reaches it
  glaze("#c9bd8c", 0.5, "M96 0H160V74H140Q132 50 104 36Z"),
  glaze("#d9cd9a", 0.3, "M104 0H134V60Q124 44 104 34Z"),
  glaze("#1c170e", 0.4, "M0 66H44V120H0Z"),
  // the window: small panes in lead, a coloured shield, its sill and the curtain rod
  fill("#5d4427", "M0 0H28V62L0 66Z", "#7a5b36"),
  fill("#f4f4d8", "M3.5 0H18V55L3.5 57.5Z", "#c9cfa8"),
  late("#dfe6cc", "M4 9h4v9h-4zM13.5 19h4v9h-4zM8.8 29h4.2v9h-4.2zM4 39h4v8h-4z"),
  line("#8d8a62", 0.6, "M8.5 0V56.7M13.2 0V56M3.5 9L18 9.5M3.5 19L18 19.3M3.5 29H18M3.5 38.5L18 38.2M3.5 48L18 47.3"),
  fill("#c99a45", "M7 21L15 21.5L14.5 30Q11 34.5 7.5 29.5Z"),
  late("#7d3f2e", "M9 23.5h2v5h-2z"),
  late("#e8dfae", "M18 0h1.5V54.8L18 55Z"),
  hair("#4a351d", 0.8, "M22 0V62M25 0V61.6"),
  fill("#b18d58", "M0 60L29 56V60.5L0 65.5Z"),
  late("#8a6a3e", "M0 65.5L29 60.5V62.5L0 68Z"),
  // the cupboard with books on it and a chart of the sky
  fill("#7c6039", box(44, 10, 52, 72), "#3f301c"),
  glaze("#1c140a", 0.4, box(84, 11, 12, 71)),
  fill("#9b7a4c", "M41 6H99V9L97 11H43L41 9Z"),
  late("#c29d66", "M41 6H99V7H41Z"),
  fill("#55401f", "M45 6V-1h4.5v7zM50 6V-2h5v8zM61 6V0h4v6z"),
  fill("#6d3a28", "M55.5 6V0h5v6zM66 6V-1h5v7z"),
  fill("#8c8258", "M72 6L74-1l4 1-2 6zM79 6V3h12v3z"),
  late("#c8b27a", "M46 1h2.5v.8h-2.5zM51.5 1.5h2v.8h-2zM56.5 2h3v.7h-3zM67 1h3v.8h-3zM79 4.3h12v.6h-12z"),
  fill("#a5956a", box(46, 15, 36, 29), "#7a6c48"),
  late("#c4b58a", "M46 15H82V16H46ZM46 15H47V44H46Z"),
  line("#5a4c2e", 0.6, `${oval(64, 29.5, 11.5)}${oval(64, 29.5, 8)}M52.5 29.5H75.5M64 18V41`),
  hair("#5a4c2e", 0.45, `${oval(64, 29.5, 4)}M56 21.5L72 37.5M72 21.5L56 37.5${oval(51, 40, 2.2)}${oval(77.5, 40, 2.2)}M48 18h4M76 18h4`),
  hair("#5a4425", 0.7, "M45 48H95M45 80H95M69 48V80M47 51h20v26h-20zM71 51h20v26h-20z"),
  late("#c9a45a", oval(67.5, 64, 0.9) + oval(71.5, 64, 0.9)),
  // the picture on the wall, in the shade
  fill("#241a10", box(124, 13, 38, 41)),
  late("#8d6d3a", "M126.5 15.5H160V17H128V51.5H126.5Z"),
  fill("#6b5a3c", box(129, 18, 32, 32), "#3a2f1f"),
  late("#8b7a55", "M133 44Q137 34 142 36Q147 33 150 40L156 44ZM138 32a2.2 2.5 0 1 0 4.4 0a2.2 2.5 0 1 0-4.4 0z"),
  late("#4a5a5c", "M146 44Q147 36 152 35Q157 37 158 44Z"),
  // the globe with its figures, in its ring
  glaze("#120d07", 0.5, stroke(22, 85, 54, 6)),
  line("#6d4f26", 1.8, "M31 64L30 84M65 64L66 84M35 83H61"),
  fill("#ead9a2", oval(48, 60, 16), "#7c6a3a", "#b7a56c"),
  glaze("#3a2c12", 0.42, "M60 49.5Q68 60 60 71Q52 78 42 75Q56 72 60 49.5Z"),
  late("#a58546", "M39 56Q42 50 46 53Q49 51 51 54Q48 59 44 58L42 62ZM53 60Q56 57 59 61Q58 66 54 66Z"),
  hair("#6f5c30", 0.5, "M36.5 50Q48 57 61 51M32.5 60Q48 67 63.8 60M36 70Q48 75 60 70M48 44Q40 60 46 76M52 44.5Q60 58 54 75"),
  late("#fdf4cf", oval(41.5, 51.5, 2.6, 3.2)),
  fill("#8f6a34", "M25.5 62Q48 70 70.5 62L70.5 65Q48 73.5 25.5 65Z"),
  late("#c49c58", "M25.5 62Q48 70 70.5 62L70.5 62.9Q48 71 25.5 62.9Z"),
  line("#8f6a34", 1.3, "M46 43Q60 58 50 77"),
  // the tapestry thrown over the table, heavy and folded
  fill("#2b3a43", "M8 120L14 94Q21 82 36 80L94 84L103 120Z", "#12191d"),
  fill("#6b93b2", "M18 90Q28 76 46 80L63 84Q58 94 46 96Q30 98 16 106Z", "#3f627d"),
  late("#94b6cb", "M22 88Q31 79 45 81L40 84Q30 84 24 90ZM50 84L60 84.5Q56 91 48 93Q53 89 50 84Z"),
  fill("#e8e8d4", "M24 86Q34 78 52 80L58 83Q44 86 36 92L28 90Z", "#bfc2ae"),
  hair("#8f9683", 0.5, "M30 85.5Q38 82 48 82.5M33 89Q40 85 50 84"),
  glaze("#0a0e10", 0.4, "M30 98Q34 108 30 120H38Q40 108 36 97ZM56 95Q62 106 60 120H69Q69 106 62 94ZM84 92Q90 106 92 120H100L95 92Z"),
  loose("#a3722f", scatter(71, 16, 56, 108, 38, 9, [1.4, 3], 0.6)),
  loose("#4a6b46", scatter(72, 13, 58, 107, 36, 9, [1.2, 2.6], 0.6)),
  late("#c9a05a", scatter(73, 22, 56, 108, 38, 9, [0.5, 1.2], 0.7)),
  late("#8f4434", scatter(74, 12, 54, 108, 36, 9, [0.7, 1.5], 0.7)),
  // an open book, and the astrolabe beside it
  fill("#f5eed4", "M63 86L74 82L88.5 84L87 90.5L68 91Z", "#d8cda8"),
  late("#8b7c54", "M63 86L68 91L87 90.5L87 91.7L67.5 92.3L62.7 87Z"),
  hair("#8b7c54", 0.5, "M75.5 82.5L77.5 90.5M66.5 86.5L73.5 84.5M67.8 88L74.2 86.2M69 89.5L75 87.8M79 85L86.5 86M79.3 86.7L86.3 87.5M79.7 88.4L86 89"),
  line("#b98f45", 0.9, oval(53.5, 91.5, 4, 2.3)),
  hair("#b98f45", 0.6, "M49.5 91.5H57.5M53.5 89.2V93.8"),
  // the chair
  fill("#1f1810", "M144 68h16v5h-11v24h11v5h-11v18h-5z"),
  late("#5f4a2a", "M144 68h16v1h-15v51h-1zM147 69a1.5 1.5 0 1 0 3 0a1.5 1.5 0 1 0-3 0z"),
  // he leans over and turns the globe; his robe takes the light on the breast and the sleeve
  fill("#4a6e7b", "M100 56Q106 49 114 50Q126 54 132 64Q142 78 147 120H92Q89 104 92 90Q90 80 84 73L70 61L73 54Q88 57 100 56Z", "#17242a", "#31505c"),
  fill("#8db0b9", "M73 54Q88 57 101 56L108 62Q94 66 84 66L72 60ZM92 90Q98 78 112 74Q106 88 98 98L90 97Z", "#5d818d"),
  late("#c3d8d8", "M74 54.8Q88 57.8 100 56.8L103 58.5Q90 60 76 57.5ZM94 89Q99 81 107 77.5Q103 84 96 91Z"),
  hair("#132026", 0.8, "M80 63Q92 64 104 61M113 72Q120 84 118 118M124 66Q132 84 133 118M108 88Q106 102 108 118M86 71Q92 76 97 82"),
  hair("#6d929d", 0.6, "M116 62Q124 76 124 100M102 96Q100 106 101 118M130 74Q138 92 140 112"),
  // his hands: one on the globe, one on the edge of the table
  fill("#e6b688", "M73 54.3L67.5 51Q62 49.8 58.5 51.5L58.2 52.9L62 53L59.5 54.9L60.2 56L64.5 55.3L62.5 57.2L64 58.2L68 58.5L71.5 61.5ZM91 91.5L82 89.5Q75 90 72.5 92.5L73.5 94L78 93.5L74 95.5L75 97L82 97.7L90.5 97.3Z"),
  late("#b57f55", "M62 53L67 53.5L62 53.9ZM64.5 55.3L68 56L64 56.3ZM78 93.5L83 93.8L78 94.5Z"),
  // his face in profile, turned to the window
  fill("#e6b688", "M95.5 37Q92.5 39.5 92.8 43L90 47.8L91.8 48.8L91.3 50.8L92.2 51.8L91.8 54.3Q93.5 57.5 98 57L98 60L106 58L107 42Z"),
  late("#c28e63", "M98 57Q101 55 102 50L106 50L106 58L98 61ZM92 48.8L94.5 48.2L93.6 49.5Z"),
  late("#fbdcb4", "M95.3 38.5Q93.6 40.5 93.7 43L91.3 47.2L93.5 46.5Q96.5 42 95.3 38.5Z"),
  hair("#54341e", 0.7, "M93.8 42.8Q95.5 41.8 97 42.7M94.5 44.7L96.5 44.9M92.2 51.8L94.5 51.6"),
  fill("#8a5e35", "M94.5 38.5Q95 32 103 31.5Q112 33 113 44Q114.5 58 109 66.5Q103 69 99.5 63Q103 55 100.5 47.5Q98.5 41 94.5 38.5Z", "#452c17"),
  hair("#b58450", 0.6, "M98 36Q106 40 106 54Q106 60 103.5 65M102 33.5Q110 39 110 52M97 38Q102.5 44 103 53"),
  fill("#f5eed8", "M98 61L104.5 65.5L101 73L97 69.5Z"),
  late("#c6bea2", "M101 63.5L104.5 65.5L101 73L99.7 71.5Z"),
  glaze("#fff2c0", 0.08, "M18 2L18 54L64 100L104 74L88 30Z"),
];

/** After Joseph Vernet, La Nuit, un port de mer au clair de lune. Two lights: the moon on the water, the fire on the shore. */
const night = (): Touch[] => {
  const [mx, my] = [84, 26];
  return [
    fill("#10233f", box(0, 0, 160, 72), "#a3bcc4", "#3f6587"),
    late("#dfe9e4", scatter(80, 22, 84, 12, 82, 13, [0.25, 0.55], 1)),
    // the clouds open round the moon, and their edges towards it shine
    ...cloud(81, -8, 34, 62, 20, ["#22405f", "#345878", "#6d92aa"], 1),
    ...cloud(82, 104, 30, 64, 22, ["#22405f", "#345878", "#6d92aa"], -1),
    ...cloud(83, 22, 47, 56, 9, ["#4a6f8c", "#6a8fa6", "#a5c1cc"], 1),
    ...[27, 21, 15.5, 11].map((a) => glaze("#dcebdc", 0.15, oval(mx, my, a, a * 0.92))),
    fill("#fffbe2", oval(mx, my, 6.3, 6.2)),
    late("#e8e3c2", oval(mx + 1.5, my - 1.5, 1.5, 1.1) + oval(mx - 1.8, my + 1.7, 1.9, 1.2) + oval(mx + 2.2, my + 2.3, 0.9, 0.7)),
    late("#b9d0d4", stroke(70, 34, 40, 2) + stroke(58, 31.5, 26, 1.4)),
    fill("#5d7f96", "M60 72Q76 66 96 68.5T132 66T160 68.5V73H60Z"),
    // the harbour
    fill("#6d92a2", box(0, 71, 160, 50), "#0c1c2d", "#25455e"),
    late("#1c3a52", ripples(84, 46, [2, 158], [76, 104], [6, 24], 0.05)),
    late("#7fa2b0", ripples(85, 30, [36, 140], [73, 98], [5, 18], 0.04)),
    late("#f2f3da", glitter(86, mx, [73, 102], [16, 30], 18)),
    // a tower on the rock, with a lantern for the ships
    fill("#1f3040", "M0 82V52l6-1V24l2.5-1.5V15h16v7.5L27 24v27l8 5 9 14 7 12Z", "#142230"),
    late("#1f3040", "M8.5 15v-2.5h2.5V15h2v-2.5h2.6V15h2v-2.5h2.6V15h2v-2.5h2.3V15z"),
    late("#5b7f97", "M24.5 15v7.5L27 24v27l3 2V23L26 21V15zM35 56l9 14 7 12h-4l-8-11-6-13z"),
    hair("#33506a", 0.5, "M7 32H26M7 41H26M12 25v7M20 25v7M10 32v9M17 32v9M23 41v9M14 41v9M3 58l9 4 3 9M20 56l6 9-2 10M33 62l3 11"),
    late("#ffc766", "M13 27.5Q14.5 25.5 16 27.5V32H13ZM18 37Q19.2 35.2 20.5 37V41H18ZM10.5 45Q11.5 43.5 12.7 45V48.5H10.5Z"),
    glaze("#ffc766", 0.22, oval(14.5, 29.5, 6, 6)),
    late("#c98f45", glitter(87, 15, [84.5, 97], [5, 9], 6)),
    // the quay under it, and a boat made fast
    fill("#182633", "M0 80H54L52 86H0Z"),
    late("#41607a", "M0 80H54L53.7 80.9H0Z"),
    fill("#101b27", "M40 88Q48 91.5 58 87.5L56 92H43Z"),
    hair("#101b27", 0.8, "M48 89V76M48 77L54 87"),
    // a ship lies black against the light, and black in the water
    glaze("#0a1724", 0.55, "M104 86Q128 91 152 86L147 97Q128 103 110 96Z"),
    ...ship(128, 86, 0.98, 1, ["#0f1d2b", "#1b2f42", "#14243a", "#48687f", "#ffcf7a"]),
    late("#e0a24f", glitter(88, 148, [90, 99], [4, 7], 5)),
    // the shore, warm round the fire
    fill("#16212b", "M0 104Q40 95 78 104T160 100V120H0Z", "#080f16"),
    ...[[36, 9], [28, 7.2], [20, 5.2], [13, 3.5]].map(([a, b]) => glaze("#e8862f", 0.2, oval(36, 109, a, b))),
    late("#3b4d58", stroke(92, 104, 52, 0.9) + stroke(84, 108, 40, 0.8)),
    late("#d97b33", glitter(89, 38, [97, 101.5], [6, 12], 4)),
    late("#6b7378", scatter(90, 14, 36, 99, 3, 11, [0.8, 2], 0.8)),
    line("#4a2a18", 1.8, "M27 110.5L45 107.5M28 107.5L44 111"),
    fill("#f08a30", "M28 108.5Q26.5 101 31 97Q31 101 33 102Q33 95 37.5 91Q37.5 97 40.5 99.5Q41 96.5 42.5 95.5Q46.5 103 44 108.5Q36 111.5 28 108.5Z"),
    late("#ffc655", "M30.5 108.5Q29.5 103.5 32.5 101Q33 104 34.5 104.5Q35 99 37.8 96.5Q38 101 40.5 103Q41.8 101.5 42 100.5Q43.8 105 42 108.5Q36 110.5 30.5 108.5Z"),
    late("#fff2b8", "M33 108.5Q32.5 105.5 34.5 104.5Q36 105 36.5 102.5Q38 105 39.8 105.5Q40.3 107.5 39.5 108.5Q36 109.8 33 108.5Z"),
    late("#ffc766", scatter(91, 11, 38, 88, 5, 6, [0.25, 0.55], 1)),
    // their backs are dark, the side towards the fire is not
    glaze("#04080c", 0.5, cast(15, 114, 14, -15, 4) + cast(59, 114, 14, 14, 3) + cast(76, 115, 18, 20, 2) + cast(97, 113, 15, 18, 1)),
    fill("#26313e", "M7 114.5Q8 105 13 102.5Q19 102 21 107.5L27 109.5L27 112L19 114.5ZM68 114.5Q67 105 62 102.5Q56 102 54 107.5L48 109.5L48 112L56 114.5Z"),
    fill("#26313e", oval(15.7, 99.6, 2.3, 2.6) + oval(59.5, 99.6, 2.3, 2.6)),
    late("#e8944a", "M18.5 103.5Q20.5 105 21 107.5L27 109.5L26.8 110.3L20 108.5Q19.5 105.5 18.5 103.5ZM56.5 103.5Q54.5 105 54 107.5L48 109.5L48.2 110.3L55 108.5Q55.5 105.5 56.5 103.5ZM17 97.7Q18.5 99.5 17.3 101.8L16.3 101.5Q17.3 99.5 16.3 97.7ZM58.2 97.7Q56.7 99.5 57.9 101.8L58.9 101.5Q57.9 99.5 58.9 97.7Z"),
    ...person(76, 115, 19, "#2c3744", { hair: "#141b24", skin: "#c98853" }),
    late("#e8944a", "M73.9 100Q72.8 104 73.5 108L72.9 115L74.2 115L74.6 107Q74.2 103 74.7 100Z"),
    ...person(97, 113, 15, "#222d39", { hair: "#111820", skin: "#8a6a54", arms: [[0.42, 0.22]] }),
    line("#0f1822", 0.7, "M103 106.5L122 94"),
    hair("#93abb5", 0.3, "M122 94V101"),
  ];
};

/** After Jacob van Ruisdael, Le Coup de soleil. One gap in the clouds, and one field in the light that comes through it. */
const sunbeam = (): Touch[] => {
  /** four sails, all alike: a stock with a lattice on one side of it */
  const sails = [0.55, 2.12, 3.69, 5.26].map((a) => {
    const [c, s] = [Math.cos(a), Math.sin(a)];
    const at = (along: number, off: number) => [135.5 + c * along - s * off, 61 + s * along + c * off];
    const pts = (...p: [number, number][]) => p.map(([x, y]) => at(x, y));
    const path = (q: number[][]) => `M${q.map(([x, y]) => `${n(x)} ${n(y)}`).join("L")}`;
    return { cloth: `${path(pts([3.5, 0.3], [14, 0.3], [14, 3.4], [3.5, 3]))}Z`, stock: path(pts([0, 0], [15, 0])), lattice: [5.5, 8, 10.5].map((k) => path(pts([k, 0], [k, 3.2]))).join("") };
  });
  return [
    fill("#4f7fae", box(0, 0, 160, 72), "#e6e0c6", "#a5bdc8"),
    // two thirds of it are clouds, dark underneath and bright where the sun gets through
    ...cloud(61, -10, 27, 74, 24, ["#7f8a95", "#b7b8b4", "#fbf3df"], 1),
    ...cloud(64, 92, 31, 78, 24, ["#7f8a95", "#b9bab6", "#fbf3df"], -1),
    ...cloud(66, 40, 45, 62, 11, ["#929ca3", "#c0c3bf", "#eee9d8"], 1),
    ...cloud(63, 104, 51, 60, 8, ["#8e99a1", "#bcc0bd", "#e9e5d6"], -1),
    glaze("#fff4cc", 0.32, "M66 10L86 12L74 80L6 80Z"),
    glaze("#fff4cc", 0.28, "M72 10L81 11L58 80L28 80Z"),
    hair("#4d5660", 0.5, "M88 30q1.5-1.5 2.5 0q1-1.5 2.5 0M96 25q1.2-1.2 2 0q.8-1.2 2 0M84 24q1-1 1.7 0q.7-1 1.7 0"),
    // the plain, the hills beyond the river, and half-way up them a ruined castle
    fill("#8ba0ab", "M60 74Q90 62 116 66T160 62V84H60Z", "#7d9185"),
    late("#748b80", ripples(67, 18, [92, 158], [69, 77], [8, 20], 0.08)),
    fill("#7f8f5e", "M0 58Q22 46 44 50Q70 56 96 74V88H0Z", "#57663b"),
    loose("#5f7345", scatter(69, 26, 26, 66, 26, 6, [1.6, 3.4]) + scatter(70, 14, 66, 72, 18, 4, [1.4, 3])),
    late("#96a56c", scatter(71, 22, 26, 64, 26, 6, [0.8, 1.8]) + scatter(72, 12, 66, 71, 18, 4, [0.7, 1.6])),
    fill("#b89f77", "M35 63V51l2-1.5v2l2 .5V48h1.5v-1.5h2V48h2v5.5l3 .5v-4l2 1.5 1 11.5z", "#85704e"),
    late("#e3cda0", "M42.5 48h1.6v13.5h-1.6zM35 51.3l1.3-1v11.5h-1.3z"),
    fill("#57462f", "M37 55h1.5v3h-1.5zM40.8 51h1.2v2.8h-1.2zM46 57.5h1.5v3h-1.5zM39.5 63v-3.5q1.3-1.8 2.6 0V63z"),
    fill("#5d6b3e", "M0 78Q40 70 84 78T160 76V120H0Z", "#454f2b"),
    // the ray of sun on the field, its sheaves, and the wood behind it in the shade
    loose("#3f5130", scatter(73, 20, 78, 77, 18, 2.5, [1.6, 3]) + scatter(74, 12, 8, 77, 9, 2, [1.6, 3])),
    fill("#f6df84", "M2 81.5Q34 72 74 77.5Q82 80 62 85Q28 90 2 81.5Z", "#dcbf5c"),
    late("#fff3b4", stroke(18, 79.5, 44, 2) + stroke(12, 82.5, 36, 1.6)),
    late("#c4a44c", ripples(75, 16, [14, 62], [79, 86], [10, 24], 0.05)),
    fill("#b98f3c", "M22 84l1.5-4 1.5 4zM29 85.2l1.5-4 1.5 4zM36 85.4l1.5-4 1.5 4zM44 85l1.5-4 1.5 4zM51 83.8l1.5-4 1.5 4z"),
    glaze("#5a4a1e", 0.5, "M25 84l4 .8-4 .4zM32 85.2l4 .8-4 .4zM39 85.4l4 .8-4 .4zM47 85l4 .6-4 .4z"),
    // a mill on the right, and the church of a village behind it
    fill("#74858f", "M152 74V64l1.5-6 1.5 6v10zM142 74v-4l3-2h7v6zM156 74v-3l2-1.5 2 1.5v3z"),
    fill("#5d6a3c", "M104 86Q126 76 160 78V100Q128 100 104 92Z", "#434e2a"),
    loose("#4a5c34", scatter(76, 14, 150, 79, 10, 2, [1.6, 3]) + scatter(77, 8, 118, 82, 6, 2, [1.2, 2.6])),
    fill("#6b5236", "M130.5 78.5L132.7 62H138.3L140.5 78.5Z", "#463421"),
    fill("#8c6d49", "M131.5 62.5Q132 57.5 135.5 57Q139 57.5 139.5 62.5Z"),
    late("#a88a60", "M132.7 62.5L131 78.5L132.8 78.5L134 62.5ZM134.3 78.5v-4.5h2.4v4.5zM134.8 67h1.5v2.5h-1.5z"),
    fill("#e4d3a8", sails.map((s) => s.cloth).join("")),
    line("#46321f", 0.9, sails.map((s) => s.stock).join("")),
    hair("#7d6340", 0.4, sails.map((s) => s.lattice).join("")),
    // the river comes out from under the bridge and spreads to the right
    fill("#a9bfc4", "M56 91H112Q128 98 160 97V120H96Q92 108 56 99Z", "#587481"),
    late("#6f8b92", ripples(78, 24, [84, 156], [98, 118], [8, 22], 0.05)),
    late("#e6ebe0", ripples(79, 14, [86, 156], [97, 117], [10, 30], 0.035)),
    glaze("#6d5c40", 0.5, "M60 97H112L110 103Q90 104 64 101Z"),
    // four arches, and the tower they lead to
    fill("#c0a87e", "M50 90Q80 79 114 84V97H109a4.5 5 0 0 0-9 0H96a4.5 5 0 0 0-9 0H83a4.5 5 0 0 0-9 0H70a4.5 5 0 0 0-9 0H50Z", "#7f6e4d"),
    late("#4d402b", "M100 97a4.5 5 0 0 1 4.5-5v5zM87 97a4.5 5 0 0 1 4.5-5v5zM74 97a4.5 5 0 0 1 4.5-5v5zM61 97a4.5 5 0 0 1 4.5-5v5z"),
    line("#e6d2a6", 1, "M50 90Q80 79 114 84"),
    hair("#7f6e4d", 0.4, "M52 91.5Q80 81.5 114 86.3M58 90.5l1 3M66 88l.6 3M73 86.5l.4 3M80 85.8v3M88 85.5v3M96 85.7l-.4 3M104 86l-.4 3"),
    fill("#ab936c", "M106 88V66l3-2 2 2 3-3 3 2 2-1 2 3v21z", "#7a6648"),
    late("#d6bf92", "M106 66l2.2-1.5V88H106z"),
    fill("#3f3423", "M110 88v-7a3.5 3.5 0 0 1 7 0v7zM112.5 70h2v4h-2z"),
    hair("#6d5a3e", 0.4, "M108.5 72h3M115.5 76.5h4M108.5 80h2.5M117 69h3M118 83h2.5"),
    loose("#5d7440", scatter(178, 9, 119, 66, 3, 5, [0.7, 1.6])),
    // the near bank with its road, in the shade of the clouds
    fill("#45452a", "M0 96Q26 88 54 94T98 120H0Z", "#22230f"),
    fill("#b1966a", "M8 120Q22 104 52 92L57 94Q36 106 34 120Z", "#6d5836"),
    hair("#7c6643", 0.7, "M15 119Q26 105 52 93.5M27 119.5Q32 106 54 94"),
    fill("#33281b", "M3 104Q4 96 2 88L4.5 88Q6 95 8 90L9.5 91Q8 97 8 104Z"),
    loose("#4a5a30", scatter(68, 16, 6, 86, 10, 8, [2.2, 4.6]) + scatter(168, 14, 74, 113, 14, 4, [1.8, 3.8])),
    late("#74834a", scatter(169, 18, 5, 84, 10, 7, [0.8, 1.9]) + scatter(170, 14, 74, 112, 13, 4, [0.7, 1.7])),
    hair("#6b7540", 0.5, blades(171, 44, [50, 92], [97, 118], [1.5, 4], 0.5) + blades(172, 16, [0, 8], [108, 119], [2, 4.5], 0.5)),
    // a horseman in a red cloak, a beggar, a dog that runs ahead
    glaze("#14140a", 0.5, stroke(29, 111.5, 26, 1.8) + stroke(54, 110.5, 14, 1.3)),
    line("#cbbda4", 1.2, "M33 104L32 108L33 111.5M35.5 104.5L36.5 108L35.8 111.5M44 104.5L45.5 108L43.5 111M46.5 103.5L49 107L48 110"),
    fill("#ece2ce", "M31 104Q30 98.5 35 98.5H43.5L46.5 92.8L48 91.2L48.7 93L52 95.5L51.2 97.2L48.7 96.8L47.8 103Q45 106 38 105.5Q33 106 31 104Z"),
    late("#b3a588", "M31 99Q28.5 101 29 107Q31 105 31.5 101ZM46.5 92.8L44 97.5L45.3 98L48 93.5Z"),
    fill("#b8352a", "M36 104Q35 94 38.5 91Q43 89.5 44.5 93.5L45.5 101.5Q41 105 36 104Z"),
    late("#7f2219", "M36 104Q35 94 38.5 91Q38 97 39.5 104.3Z"),
    fill("#dba884", oval(41.5, 88.6, 1.8, 2)),
    fill("#2b2018", stroke(37, 87.3, 9, 2) + "M39.5 86.8Q40 84.5 41.8 84.5Q43.5 84.6 43.7 86.8Z"),
    line("#2b2018", 0.7, "M43 97L47.5 96M41.5 102L43.5 106.5"),
    ...person(58.5, 110, 11.5, "#8a6f4c", { hair: "#4a3525", arms: [[-0.4, 0.06]] }),
    line("#4a3a26", 0.7, "M62 110L61.5 101"),
    fill("#ece2ce", "M66 107.5Q67 106 71 106.3L72.5 105L74.7 106L73 107L72.5 108.2L74 110.3L73.3 110.6L71.3 108.6L68.3 108.5L66.5 110.6L65.9 110.2L66.9 108.3L64.5 106.2Z"),
    // three who bathe, and their clothes on the stones
    fill("#77705c", "M112 113q3-5 8-3l4 3zM146 114q4-5 10-2l2 3z", "#4b4a3e"),
    late("#e8dcc4", "M114 110.5l4-1 2 1.5-4 1z"),
    fill("#e2b48c", "M121.8 111.5l.8-6q1.9-1.3 3.8 0l.8 6zM131.2 113.5l.8-4.5q1.4-1 2.8 0l.8 4.5zM141.2 110.5l.8-4.5q1.4-1 2.8 0l.8 4.5z" + oval(124.5, 103.3, 1.4, 1.6) + oval(133.4, 107, 1.2, 1.4) + oval(143.4, 104, 1.2, 1.4)),
    line("#e2b48c", 0.9, "M126 106L130.5 103.5M135 109.5L138 108"),
    late("#5a3a26", "M123 103Q123 101.3 124.6 101.3Q126 101.4 126 102.6ZM132.1 106.8Q132.1 105.4 133.5 105.4Q134.8 105.5 134.7 106.5ZM142.1 103.8Q142.1 102.4 143.5 102.4Q144.8 102.5 144.7 103.5Z"),
    late("#f1f4ec", stroke(118.5, 111.7, 12, 0.7) + stroke(129, 113.7, 9, 0.6) + stroke(139, 110.7, 9, 0.6)),
  ];
};

/** A horse in the flying gallop of the English prints, no leg on the ground, and the one who rides it. */
const rider = (x: number, y: number, size: number, [coat, shade, mane, shine]: [string, string, string, string], shirt: string, cap: string, whip: boolean): Touch[] => {
  const at = (d: string) => put(d, x, y, size);
  return [
    fill(shade, at("M10 -2Q26 4 36 11L46 14.5L49 14L50 17L47 18.5L34 16Q20 9 6 5ZM-22 -2Q-33 6 -41 10L-53 12L-57 13.5L-58 17L-53 17L-39 15Q-27 11 -14 5Z")),
    fill(mane, at("M-29 -12Q-38 -19 -50 -16Q-58 -13 -62 -14Q-55 -9 -46 -10Q-38 -10 -31 -4Z")),
    // the barrel of the body, the neck, the head with its jaw and its muzzle
    fill(coat, at("M-31 -4Q-33 -15 -20 -16Q-6 -13 6 -15L13 -18Q21 -27 30 -31L31 -35.5L34 -32Q41 -28 48 -20.5Q50.5 -17.5 48 -15.5Q45 -14 42 -16Q38 -18 34.5 -19Q29 -11 23 -4Q18 4 8 5Q-8 2 -16 5Q-29 6 -31 -4Z"), shade),
    fill(coat, at("M14 -7Q30 -3 41 4L52 5L55.5 4L57 7.5L54 9L41 9Q26 6 11 3ZM-25 -9Q-38 -3 -47 1L-59 0L-63 1.5L-64 5L-59 6L-46 7Q-34 6 -20 3Z")),
    late(shine, at("M-28 -8Q-26 -14 -18 -14.5Q-10 -13 -4 -12.5Q-14 -11.5 -20 -9Q-25 -7 -28 -8ZM14 -16Q22 -24 29 -28.5Q26 -20 18 -12ZM37 -27.5Q42 -24 46 -19.5L43.5 -19Q39 -22.5 36 -24.5ZM22 -4Q32 -1 41 4.5L38 5Q29 1 20 -1Z")),
    hair(shade, 0.9 * size, at("M-19 -14Q-25 -8 -21 1M12 -14Q18 -8 13 2M-10 3Q0 0 8 3M42 -16Q43 -19 40 -21.5M31 -20Q28 -24 31 -29")),
    late("#130d0b", at("M36.5 -26.5L38.7 -26L37.5 -24.5ZM46.5 -18.8L48 -18.3L47 -17.3ZM54.5 4L57 7.5L54.5 8.5L53 5ZM-61.5 0.8L-64 5L-61.5 5.8L-60 1.5ZM48.5 14L50 17L47.8 18L46.8 14.8ZM-55.5 13L-58 17L-55 17L-54 13.5Z")),
    late(mane, at("M12 -18.5Q20 -28 30 -33Q26 -31 23.5 -31.5Q20 -29.5 19.5 -28Q16.5 -27 15.5 -24.5Q13 -23.5 12.5 -21Q10.5 -20.5 10 -17Z")),
    // reins, girth, the cloth under the saddle
    fill("#d8d0c0", at("M-9 -15.5L8 -16L10 -9.5L-7 -9Z")),
    hair("#2a1d15", 0.8 * size, at("M47 -17Q34 -16 24 -22M39.5 -22.5L43.5 -15.5M36 -29L34.5 -19.5M3 -9.5L5 4")),
    fill("#efe7d6", at("M-7 -18Q0 -21 9 -18L12 -8L7 -7L4 -13L-5 -13Z")),
    fill("#1e1a1a", at("M6 -9L12 -9L10 0L15 2L14 5L5 4Z")),
    late("#8a5a35", at("M6 -9L12 -9L11.7 -7L6 -7Z")),
    fill(shirt, at("M-6 -16L-1 -28Q4 -35 13 -33L18 -29L15 -25L9 -17Z")),
    glaze("#1a1010", 0.28, at("M-6 -16L-3.5 -22Q4 -18 11 -20L9 -17Z")),
    line(shirt, 4 * size, at(whip ? "M8 -29L-2 -39L-10 -36" : "M12 -28L17 -22L25 -21")),
    ...(whip ? [line(shirt, 3.6 * size, at("M13 -28L19 -23L24 -22"))] : []),
    fill("#dba57f", at("M14 -33Q15 -39 20 -38Q24 -36 22 -32Q19 -29 15 -31ZM23.5 -23.5L26.5 -22.5L26 -20L23 -20.5Z")),
    fill(cap, at("M13 -35Q13 -42 19 -42Q24 -41 24 -37L28 -36L27 -35L13 -34Z")),
    ...(whip ? [line("#2a1d15", 1.2 * size, at("M-10 -36L-22 -43"))] : []),
  ];
};

/** After Géricault, Le Derby de 1821 à Epsom. */
const race = (): Touch[] => [
  fill("#414c58", box(0, 0, 160, 64), "#d6cfab", "#7e8886"),
  // a storm, and one clear strip under it
  ...cloud(92, -12, 25, 96, 24, ["#2c3540", "#3d4853", "#5b6670"], 1),
  ...cloud(94, 74, 29, 98, 24, ["#2f3843", "#424d58", "#626d76"], -1),
  ...cloud(93, 30, 39, 74, 9, ["#5b666e", "#727c82", "#8d9594"], 1),
  glaze("#2c3540", 0.3, "M10 26L46 28L30 58L-6 58ZM118 30L150 30L138 56L108 56Z"),
  hair("#8a949a", 0.35, blades(95, 60, [2, 44], [34, 58], [6, 11], 4) + blades(96, 36, [108, 146], [36, 56], [6, 10], 4)),
  late("#f3e9c2", stroke(-6, 50, 98, 4) + stroke(70, 53, 100, 3.5) + stroke(30, 46.5, 60, 1.8)),
  // hills, a hedge, the winning post
  fill("#66795a", "M0 60Q28 50 58 56T112 54T160 58V70H0Z", "#4a5e42"),
  late("#7f9168", "M0 60Q28 50 58 56T112 54T160 58V59.5Q136 54.5 112 55.7T58 57.7Q28 52 0 62Z"),
  loose("#33452f", scatter(194, 26, 26, 61, 28, 2.2, [1.4, 3]) + scatter(195, 24, 132, 61, 28, 2.2, [1.4, 3])),
  late("#8f8b72", box(64, 55, 6, 4) + "M63 55l4-2.5 4 2.5zM96 56v-5l1-2.5 1 2.5v5z"),
  fill("#99a45c", box(0, 63, 160, 57), "#2f3a26", "#687542"),
  late("#aeb56c", ripples(97, 26, [0, 160], [65, 84], [16, 44], 0.05)),
  late("#4e5d33", ripples(98, 30, [0, 160], [72, 116], [14, 40], 0.05)),
  fill("#f1ead9", box(148, 35, 2.6, 35.5), "#b8b09a"),
  fill("#8f3a2c", box(146.5, 31, 5.6, 5)),
  late("#c9604c", box(146.5, 31, 5.6, 1.2)),
  glaze("#1c2414", 0.4, area(148, 70, 151, 70, 160, 73, 156, 73.5)),
  // the shadows run along under them
  glaze("#141c0e", 0.5, stroke(2, 85, 72, 5) + stroke(66, 82, 70, 4.5)),
  hair("#cfd18a", 0.35, blades(99, 80, [0, 160], [66, 90], [1, 2.6], 0.6)),
  ...rider(36, 70, 0.55, ["#5f3823", "#33201a", "#1f1512", "#94614a"], "#e8dcc0", "#2d4a6b", true),
  ...rider(101, 67, 0.55, ["#a2a8aa", "#6a7174", "#dcddd8", "#d3d7d7"], "#c2453a", "#1f1b1c", false),
  glaze("#10170b", 0.55, stroke(24, 105, 80, 6) + stroke(80, 111, 78, 6)),
  ...rider(64, 86, 0.63, ["#94532a", "#572f18", "#2a1a12", "#cf8750"], "#dba83f", "#dba83f", false),
  ...rider(119, 92, 0.63, ["#b06e34", "#6d3e1e", "#3a2415", "#e2a566"], "#3f6b8f", "#efe7d6", true),
  // turf that flies up
  late("#55633a", scatter(196, 26, 34, 101, 26, 7, [0.4, 1.1]) + scatter(197, 26, 86, 108, 24, 7, [0.4, 1.1])),
  hair("#8b9a52", 0.5, blades(198, 90, [0, 160], [104, 120], [2, 5], 1.4)),
  hair("#202a16", 0.6, blades(199, 50, [0, 160], [108, 121], [2, 5], 1.4)),
];

/** After Ambrosius Bosschaert, Bouquet de fleurs dans une arcature de pierre s'ouvrant sur un paysage. Light from the upper left. */
const bouquet = (): Touch[] => {
  const petals = (x: number, y: number, r: number, count: number, turn = 0, flat = 0.55) =>
    Array.from({ length: count }, (_, i) => { const a = turn + (i * 2 * Math.PI) / count; return oval(x + Math.cos(a) * r * 0.62, y + Math.sin(a) * r * 0.62, r * flat); }).join("");
  /** a rose of a hundred leaves: rings of petals, each lit on its rim */
  const rose = (x: number, y: number, r: number, [dark, mid, pale, rim]: [string, string, string, string]): Touch[] => [
    fill(dark, petals(x, y, r, 7) + oval(x, y, r * 0.8)),
    fill(mid, petals(x - r * 0.06, y - r * 0.08, r * 0.86, 7, 0.4) + oval(x, y, r * 0.55)),
    late(pale, petals(x - r * 0.1, y - r * 0.12, r * 0.58, 6, 0.9)),
    hair(dark, 0.45, [0, 1, 2, 3, 4, 5].map((k) => { const a = k * 1.05 + 0.3; const q = r * (0.3 + (k % 3) * 0.17); return `M${n(x + Math.cos(a) * q)} ${n(y + Math.sin(a) * q)}Q${n(x + Math.cos(a + 0.5) * q * 1.25)} ${n(y + Math.sin(a + 0.5) * q * 1.25)} ${n(x + Math.cos(a + 1) * q)} ${n(y + Math.sin(a + 1) * q)}`; }).join("")),
    late(rim, `M${n(x - r * 0.72)} ${n(y - r * 0.1)}Q${n(x - r * 0.5)} ${n(y - r * 0.72)} ${n(x + r * 0.1)} ${n(y - r * 0.74)}Q${n(x - r * 0.4)} ${n(y - r * 0.52)} ${n(x - r * 0.72)} ${n(y - r * 0.1)}Z`),
    late(dark, oval(x + r * 0.02, y + r * 0.02, r * 0.17, r * 0.13)),
  ];
  /** a tulip, with the flames that made it dear */
  const tulip = (x: number, y: number, size: number, ground: string, shade: string, flame: string): Touch[] => [
    fill(shade, put("M-3 -5Q-6 -16 -4 -21Q-1 -19 0 -22Q3 -19 5 -20.5Q7 -12 4 -4Z", x, y, size)),
    fill(ground, put("M-8 -6Q-9.5 -15 -6 -21.5Q-3.5 -18 -2.5 -13Q-1 -19 1 -23Q3.5 -18 3.2 -13Q5 -18 8.5 -20Q10 -13 8 -5Q5 4 0 4Q-6 3 -8 -6Z", x, y, size)),
    late(flame, put("M-6 -4Q-7.5 -12 -5.7 -19Q-4.2 -12 -4 -4Q-4.3 -8 -5.2 -9Q-4.7 -4 -3 1.5Q-5 0 -6 -4ZM-0.5 3Q-2 -5 -0.4 -12Q-0.3 -17 1 -21Q2 -15 1.6 -10Q3 -5 1 3ZM5.5 -1.5Q4.8 -8 6 -12Q6.5 -16 8 -18.5Q8.7 -11 7 -4Z", x, y, size)),
    hair(shade, 0.4, put("M-2.5 -13Q-3 -6 -1.5 3M3.2 -13Q4 -6 2.5 3", x, y, size)),
    glaze("#2a1410", 0.25, put("M8.5 -20Q10 -13 8 -5Q5 4 0 4Q6 -2 6.5 -12Z", x, y, size)),
  ];
  const leaf = (x0: number, y0: number, x1: number, y1: number, bow: number) => { const [mx, my] = [(x0 + x1) / 2, (y0 + y1) / 2]; const [dx, dy] = [(y1 - y0) * bow, -(x1 - x0) * bow]; return `M${n(x0)} ${n(y0)}Q${n(mx + dx)} ${n(my + dy)} ${n(x1)} ${n(y1)}Q${n(mx - dx * 0.7)} ${n(my - dy * 0.7)} ${n(x0)} ${n(y0)}Z`; };
  const greens: [number, number, number, number, number][] = [[78, 82, 42, 62, 0.22], [82, 82, 119, 61, -0.22], [76, 78, 53, 38, 0.18], [84, 78, 109, 38, -0.18], [77, 84, 46, 78, 0.25], [83, 84, 115, 79, -0.25], [79, 76, 70, 22, 0.1], [81, 76, 92, 24, -0.1]];
  return [
    // what lies behind the arch: a bay, a river, blue hills
    fill("#7fabcc", box(0, 0, 160, 80), "#f6e9c9", "#c3d6d6"),
    ...cloud(101, 32, 32, 34, 9, ["#b9cad0", "#e4e6dc", "#fbf7ea"], -1),
    ...cloud(102, 98, 26, 34, 8, ["#b9cad0", "#e4e6dc", "#fbf7ea"], -1),
    fill("#9db6bd", "M20 72Q34 62 50 66T84 68T112 62T142 68V84H20Z", "#8aa59f"),
    late("#7f9da6", "M26 72Q38 65 50 68.5T74 71V73H26ZM108 70Q118 64 130 68V73H104Z"),
    fill("#93a97f", "M20 80Q44 72 70 76T142 74V104H20Z", "#667d56"),
    fill("#d7e6e2", "M96 78Q120 78 138 82Q112 84 104 88Q98 94 122 100H92Q84 90 96 78Z"),
    late("#a9c3c4", stroke(100, 80, 22, 1) + stroke(98, 86, 9, 0.9) + stroke(96, 95, 16, 1.2)),
    fill("#cfba92", "M40 79v-6l3-4 3 4v6zM47 79v-3.5h7v3.5z"),
    late("#8d5a45", "M39.5 73l3.5-5 3.5 5zM46.5 75.5l1.2-2h5.6l1.2 2z"),
    loose("#5a7350", scatter(103, 14, 36, 85, 9, 4, [1.6, 3.4]) + scatter(104, 12, 124, 92, 7, 4, [1.6, 3.4])),
    late("#86996a", scatter(203, 14, 35, 84, 9, 4, [0.7, 1.6]) + scatter(204, 12, 123, 91, 7, 4, [0.7, 1.6])),
    // the arch
    fill("#b0a288", "M0 0H160V120H0ZM28 104H132V52A52 46 0 0 0 28 52Z", "#7c705b"),
    late("#a08f74", ripples(205, 24, [2, 24], [4, 100], [6, 14], 0.1) + ripples(206, 24, [136, 158], [4, 100], [6, 14], 0.1)),
    fill("#e0d3b6", "M28 104V52A52 46 0 0 1 80 6V10A47 42 0 0 0 33 52V104Z"),
    fill("#574d3c", "M132 104V52A52 46 0 0 0 80 6V10A47 42 0 0 1 127 52V104Z"),
    late("#7d705a", "M127 104V52A47 42 0 0 0 112 21L110 24A43 39 0 0 1 124 52V104Z"),
    line("#6b604d", 0.7, "M0 34H28M0 70H27M132 34H160M133 70H160M40 25L22 6M120 25L138 6M14 34V70M147 0V34M146 70V104"),
    hair("#c9bb9c", 0.5, "M0 34.8H28M0 70.8H27M133 34.8H160M134 70.8H160"),
    fill("#c3b598", "M75 0H85L84 11H76Z", "#8f836b"),
    fill("#cfc2a5", "M22 49H35V52.5H22ZM125 49H138V52.5H125Z"),
    late("#6b604d", "M22 52.5H35V53.5H22ZM125 52.5H138V53.5H125Z"),
    fill("#d2c5a7", box(0, 102, 160, 7)),
    late("#ece1c6", box(0, 102, 160, 1.2)),
    fill("#8f826a", box(0, 109, 160, 11), "#5f5545"),
    hair("#5f5545", 0.6, "M40 109V120M118 109V120M12 106l6 2 4-1M146 104l-4 2 1 3M136 114l7 2"),
    glaze("#2b2418", 0.42, "M72 105.5Q90 101.5 108 103Q124 104 126 105Q108 109 72 105.5Z"),
    // stems and leaves
    line("#4c6640", 1.3, "M80 86Q79 50 80 26M78 84Q66 56 61 33M82 84Q95 58 101 34M76 80Q56 66 47 52M84 80Q104 66 113 50M79 84Q66 72 58 66M82 84Q96 74 102 68"),
    fill("#33482f", greens.map((g) => leaf(...g)).join("")),
    late("#5d7a45", greens.map(([x0, y0, x1, y1, bow]) => leaf(x0, y0, x1, y1, bow * 0.42)).join("")),
    hair("#a5b884", 0.35, greens.slice(0, 6).map(([x0, y0, x1, y1]) => `M${x0} ${y0}L${n(x0 + (x1 - x0) * 0.9)} ${n(y0 + (y1 - y0) * 0.9)}`).join("")),
    // blue ones first, they sit at the back
    loose("#4f64a8", scatter(105, 20, 113, 44, 4, 11, [1.3, 2.2]) + scatter(106, 18, 47, 46, 4, 9, [1.3, 2.2])),
    late("#a9b8e0", scatter(107, 16, 112.3, 42, 4, 10, [0.6, 1.1]) + scatter(108, 14, 46.3, 44, 4, 8, [0.6, 1.1])),
    // lilies of the valley between them
    hair("#5d7a45", 0.7, "M70 66Q54 56 52 58M90 64Q106 58 110 60"),
    late("#fdfaf0", each([[66, 63], [62.5, 61], [59, 59.5], [55.5, 58.5], [94, 62.5], [98, 60.5], [102, 59.5], [106, 59.5]] as const, ([x, y]) => `M${x - 1.2} ${y + 2.4}Q${x - 1.3} ${y} ${x} ${y}Q${x + 1.3} ${y} ${x + 1.2} ${y + 2.4}Z`)),
    ...tulip(61, 31, 0.82, "#f3e8d2", "#cdbb9c", "#b8342f"),
    ...tulip(101, 32, 0.82, "#eec04c", "#b98a2c", "#c2502c"),
    ...tulip(81, 26, 0.95, "#c43c35", "#87241f", "#f6e9d2"),
    ...rose(64, 48, 10, ["#b85a6a", "#dd8f99", "#efb3b5", "#fbdeda"]),
    ...rose(97, 50, 9.5, ["#c9b388", "#eedfbd", "#f8efd8", "#ffffff"]),
    // an anemone
    fill("#9c2622", petals(80, 41, 7.8, 6, 0.2)),
    late("#cf4438", petals(79.5, 40.5, 7, 6, 0.2, 0.4)),
    fill("#f0e6d8", oval(80, 41, 3)),
    fill("#241824", oval(80, 41, 2.1)),
    late("#4a3a4c", scatter(207, 16, 80, 41, 3.4, 3.4, [0.25, 0.4], 1)),
    ...rose(80, 62, 11, ["#a5405a", "#d4748a", "#eba0aa", "#fad3d0"]),
    fill("#c8922c", petals(58, 65.5, 5.8, 6)),
    late("#f3cb52", petals(57.7, 65, 5, 6, 0, 0.42)),
    fill("#8f4f22", oval(58, 65.3, 1.7)),
    fill("#3f529a", petals(102, 67, 6, 5, 0.5)),
    late("#7587cc", petals(101.7, 66.6, 5, 5, 0.5, 0.36)),
    fill("#f4e6b8", oval(102, 67, 1.6)),
    late("#d9a13c", oval(102.2, 67.2, 0.8)),
    late("#ffffff", oval(68, 73, 0.6, 0.8) + oval(106, 75, 0.6, 0.8) + oval(52, 72, 0.5, 0.7)),
    // the glass, green and studded; the stems go on in it, and the window of the room is on its belly
    fill("#93ab78", "M67 79Q64 90 72 95L73 102H70V105H91V102H88L89 95Q97 90 94 79Z", "#4f6b48"),
    late("#4c6640", "M75 80L79 93L80 93L77 80ZM80 80L80.5 93L81.5 93L82.5 80ZM86 80L82.5 93L83.5 93L88 80Z"),
    glaze("#25382a", 0.4, "M94 79Q97 90 89 95L88 102H84Q88 94 89 79Z"),
    late("#dfe9cd", "M69 81Q67 88 71.5 92L73 90.5Q70 87 71.3 81Z"),
    late("#f6faec", "M72.5 83h2v2.5h-2zM75 83h1.6v2.5h-1.6zM72.7 86h1.9v2h-1.9z"),
    fill("#c9d8b0", "M66.5 78.5Q80.5 82 94.5 78.5L94.3 80Q80.5 83.5 66.7 80Z"),
    fill("#3e5638", oval(76, 97, 1.2) + oval(80.5, 97.5, 1.2) + oval(85, 97, 1.2) + oval(78, 100.3, 1.1) + oval(83, 100.3, 1.1)),
    late("#c9d8b0", oval(75.6, 96.6, 0.4) + oval(80.1, 97.1, 0.4) + oval(84.6, 96.6, 0.4) + oval(77.6, 99.9, 0.4) + oval(82.6, 99.9, 0.4)),
    // on the sill: a fallen flower, a shell from far away, a fly
    glaze("#2b2418", 0.4, stroke(108, 106.8, 13, 1.4) + stroke(38, 107.5, 20, 1.6)),
    fill("#e08b98", petals(113, 104, 4.2, 5, 0.3)),
    late("#f6c4c4", petals(112.7, 103.7, 3.3, 5, 0.3, 0.38)),
    fill("#b84d62", oval(113, 104, 1.1)),
    fill("#ead9bd", "M36 107Q35 101 41 99.5Q48 98.5 51 102L59 105.5L51 107Z", "#b98f6d"),
    late("#a5623f", "M38 103Q41 100.5 44 101L42 102.5ZM39 106Q43 102.5 48 102.5L45 104.5ZM46 106.5Q49 104 53 104L50 106Z"),
    hair("#8f6a4c", 0.4, "M41 99.7Q38 103 40.5 106.8M46 99.5Q43.5 103 45.5 106.9M51 102Q49 104 50 106.9"),
    late("#1f1a18", oval(127, 104.5, 1.1, 0.8) + oval(128.3, 104.3, 0.6)),
    hair("#1f1a18", 0.3, "M126.5 105l-1 1M127.3 105.2l0 1.2M127.9 105l.8 1"),
    late("#d9dcd6", stroke(124, 103.7, 3.4, 0.9)),
  ];
};

/** The museum itself: the court with the pyramid. The sun sets behind whoever paints it, a little to the left, so walls and glass glow and shadows run to the right. */
const court = (): Touch[] => {
  const { w } = LARGE;
  const mid = w / 2;
  /** the palace is the same on both sides */
  const both = (draw: (x: (v: number) => number) => string) => draw((v) => v) + draw((v) => w - v);
  const wing = steps(60, 9, 8);
  const tower = [17, 27, 37, 47];
  const middle = steps(139, 10.4, 6);
  const bays = [4, ...tower, ...wing].flatMap((x) => [x, w - x]).concat(middle);
  const arch = (y: number, h: number, half: number) => (x: number) => `M${n(x - half)} ${y}v${-h}a${half} ${half} 0 0 1 ${2 * half} 0v${h}z`;
  const pane = (y: number, h: number, half: number) => (x: number) => box(x - half, y - h, 2 * half, h);
  const [px, py, scale] = [mid - 63, 178, 126 / PYRAMID_W];
  /** the panes of lib/pyramid, set down on the ground of the court */
  const glass = (d: string) => d.replace(/(-?[\d.]+) (-?[\d.]+)/g, (_, x: string, y: string) => { return `${n(px + Number(x) * scale)} ${n(py - (PYRAMID_H - Number(y)) * scale)}`; });
  const panes = (tone: number) => glass(PANES.filter((p) => p.tone === tone).map((p) => p.d).join(""));
  /** a small pyramid has two sides to show: one looks at the sun */
  const small = (x: number, half: number) => ({ lit: area(x - half, 172, x, 172 - half * 1.24, x + half * 0.3, 172), dark: area(x, 172 - half * 1.24, x + half, 172, x + half * 0.3, 172) });
  const [west, east] = [small(56, 13), small(w - 56, 13)];
  // the bars of the glass in the water: a little flatter than they stand, and only where the basins are
  const mirrored = both((x) => {
    const pool: [number, number][] = [[103.5, 184], [146.5, 184], [136.3, 206], [125.8, 206]].map(([a, b]) => [x(a), b]);
    const flat = PYRAMID_H * scale * 0.8;
    return steps(0, 1, 11).map((k) => {
      const foot = px + k * 12.6;
      return inside([foot, 184, (foot + px + 126) / 2, 184 + (flat * (px + 126 - foot)) / 126], pool) + inside([foot, 184, (foot + px) / 2, 184 + (flat * (foot - px)) / 126], pool);
    }).join("");
  });
  const lamp = (x: number, y: number, h: number) => `M${x} ${y}V${n(y - h)}`;
  const lamps: [number, number, number][] = [[18, 180, 22], [w - 18, 180, 22], [84, 168, 14], [w - 84, 168, 14]];
  /** who is on the ground of the court: nobody stands in a basin */
  const crowd: [number, number, number, string, Person?][] = [
    [30, 173, 9, "#4d6d86"], [35, 173.5, 8.5, "#c9b48c", { hair: "#5a3a26" }], [77, 172, 8, "#7d4a3a"], [96, 170, 7.5, "#3b3a4a"], [100, 170, 7, "#c98f4a"],
    [232, 170, 7.5, "#a5493a"], [236, 170.5, 7, "#3b3a4a"], [240, 170, 7.5, "#5c6b4c"], [256, 173, 8.5, "#e6d8bb", { hair: "#5a3a26", below: "#6b7f86" }], [298, 174, 9, "#4a4f63"], [304, 174.5, 8.5, "#b98a4a"],
    [161, 181, 9.5, "#33394a"], [168, 181.5, 9, "#a5493a", { hair: "#5a3a26" }],
    [12, 200, 17, "#3b4a63", { hair: "#2d2018" }], [20, 200.5, 16, "#d8c39a", { hair: "#5a3a26", below: "#7a5a48" }], [26, 201, 10, "#c98f4a", { hair: "#2d2018", arms: [[-0.36, -0.02]] }],
    [158, 201, 18, "#4a5a48", { away: true, hair: "#30221a" }], [167, 201.5, 17, "#efe3cb", { away: true, hair: "#7a4f2c", below: "#7f8fa0" }],
    [306, 201, 17, "#7d4a3a", { away: true, hair: "#30221a", arms: [[-0.36, 0.44]] }], [317, 202, 16.5, "#4d6d86", { hair: "#c8a86c", arms: [[-0.2, 0.1], [0.02, 0.12]] }],
  ];
  return [
    fill("#4f7fb2", box(0, 0, w, 104), "#fbd3a0", "#c3cbc8"),
    // evening clouds: heaped on the left, drawn out on the right, pink from below
    ...cloud(301, 6, 40, 104, 20, ["#d99c88", "#f0cbab", "#fdf0d8"], -1),
    ...cloud(302, 226, 34, 92, 17, ["#d99c88", "#f0cbab", "#fdf0d8"], -1),
    late("#f3cfae", stroke(96, 26, 66, 3.5) + stroke(120, 18, 60, 2.6) + stroke(186, 52, 74, 3) + stroke(252, 60, 90, 4) + stroke(-10, 60, 66, 4) + stroke(58, 56, 66, 3)),
    late("#e0a38c", stroke(104, 28, 50, 1.8) + stroke(196, 54, 60, 1.8) + stroke(262, 62.5, 70, 2.4) + stroke(-4, 62.5, 52, 2.4) + stroke(214, 74, 90, 2.4) + stroke(60, 74, 66, 2)),
    hair("#4a5163", 0.7, "M112 38q2-2 3.5 0q1.5-2 3.5 0M121 33q1.7-1.7 3 0q1.3-1.7 3 0M106 32q1.3-1.3 2.3 0q1-1.3 2.3 0M212 44q1.5-1.5 2.6 0q1.1-1.5 2.6 0"),
    // chimneys stand behind the ridge, each with its pots
    fill("#b98a5e", both((x) => each([66, 88, 110], (c) => area(x(c - 2.7), 76, x(c + 2.7), 76, x(c + 2.7), 92, x(c - 2.7), 92))) + "M146 40h5v10h-5zM179 40h5v10h-5z"),
    late("#8a6243", each([66, 88, 110].flatMap((c) => [c, w - c]), (c) => box(c + 1, 76, 1.7, 14) + box(c - 3.2, 75, 6.4, 1.4) + box(c - 2, 72.5, 1.2, 2.5) + box(c + 0.8, 72.5, 1.2, 2.5))),
    // the roofs, slate with a ridge of lead
    fill("#6b7c93", both((x) => area(x(54), 104, x(54), 90, x(118), 90, x(126), 104)) + both((x) => area(x(0), 104, x(0), 90, x(10), 90, x(10), 104)), "#46546a"),
    late("#a4b0bc", both((x) => area(x(54), 89, x(118.5), 89, x(118.5), 90.5, x(54), 90.5))),
    fill("#64758c", both((x) => area(x(10), 98, x(17), 68, x(47), 68, x(54), 98)), "#445268"),
    fill("#a4b0bc", both((x) => area(x(16), 69, x(16), 65.5, x(48), 65.5, x(48), 69))),
    fill("#64758c", "M133 82Q140 74 142 50H188Q190 74 197 82Z", "#3f4c62"),
    fill("#a4b0bc", "M141 51V46.5H189V51ZM157 46.5V41H173V46.5Z"),
    late("#c8d0d5", "M141 46.5H189V47.7H141ZM157 41H173V42H157Z" + both((x) => area(x(16), 65.5, x(48), 65.5, x(48), 66.5, x(16), 66.5))),
    hair("#8b9aac", 0.5, both((x) => each([24, 32, 40], (c) => `M${x(c)} 69V97`)) + "M150 52Q149 70 144 81M158 52V60M172 52V60M180 52Q181 70 186 81" + "M165 41V34M163.5 36H166.5"),
    glaze("#1d2536", 0.32, area(46, 68, 54, 98, 44, 98, 41, 68) + area(w - 17, 68, w - 10, 98, w - 20, 98, w - 23, 68) + "M188 50Q190 74 197 82H184Q181 70 180 50Z"),
    // dormers sit in the slate, over every second window
    fill("#f0dcb2", each([60, 78, 96, 114].flatMap((x) => [x, w - x]), (x) => `M${n(x - 2.8)} 102v-6.5l2.8-3 2.8 3v6.5z`) + each([22, 32, 42].flatMap((x) => [x, w - x]), (x) => `M${x - 2.6} 92v-7a2.6 2.6 0 0 1 5.2 0v7z`)),
    fill("#5b4a4c", each([60, 78, 96, 114].flatMap((x) => [x, w - x]), (x) => box(x - 1.3, 96.5, 2.6, 5.5)) + each([22, 32, 42].flatMap((x) => [x, w - x]), (x) => box(x - 1.3, 85.5, 2.6, 6.5))),
    // the clock of the pavilion in its round gable
    fill("#f0dcb2", "M155 80V68a10 10 0 0 1 20 0V80Z", "#dcb985"),
    fill("#4a3f4a", oval(165, 68.5, 6.2)),
    late("#fbf0d2", oval(165, 68.5, 5.2)),
    hair("#4a3f4a", 0.8, "M165 68.5V64.8M165 68.5L167.8 70.2"),
    // the walls, warm from the low sun
    fill("#ecca94", box(0, 104, w, 46), "#d0a06b"),
    fill("#f4d9a8", both((x) => area(x(10), 98, x(54), 98, x(54), 150, x(10), 150)), "#d9ac76"),
    fill("#f8e0b0", box(131, 82, 68, 68), "#dcb17c"),
    glaze("#8a5a3a", 0.3, box(54, 98, 3.5, 52) + box(199, 84, 4, 66) + area(w - 10, 98, w, 98, w, 150, w - 10, 150)),
    fill("#fbe9c3", `M0 103H330V106H0ZM0 127H330V129.5H0ZM129 81H201V85H129ZM131 104H199V107H131Z` + both((x) => area(x(8), 96.5, x(56), 96.5, x(56), 100, x(8), 100))),
    late("#a97c55", `M0 106H330V107.2H0ZM0 129.5H330V130.7H0ZM129 85H201V86.2H129Z` + both((x) => area(x(9), 100, x(55), 100, x(55), 101, x(9), 101))),
    // pilasters between the bays, and a figure on the balustrade over every one
    late("#fbe6bb", each([...wing.slice(0, 7).map((x) => x + 4.5), 12, 22, 32, 42, 52].flatMap((x) => [x, w - x]), (x) => box(x - 0.7, 107.2, 1.4, 20) + box(x - 0.9, 130.7, 1.8, 19.3)) + each(steps(133.8, 10.4, 7), (x) => box(x - 0.9, 86.2, 1.8, 18) + box(x - 0.9, 107, 1.8, 20) + box(x - 1, 130.7, 2, 19.3))),
    late("#f0dcb2", each(wing.slice(0, 7).map((x) => x + 4.5).flatMap((x) => [x, w - x]), (x) => `M${n(x - 0.9)} 103L${n(x - 0.7)} 99.5L${n(x + 0.7)} 99.5L${n(x + 0.9)} 103Z${oval(x, 98.8, 0.6, 0.8)}`)),
    // windows: every one in its frame, and behind some of them there is light already
    late("#fff0cc", each(bays, (x) => box(x - 2.5, 111, 5, 1) + box(x - 2.7, 124, 5.4, 0.9)) + each(middle, (x) => box(x - 2.7, 89.8, 5.4, 1))),
    fill("#6b5450", each(bays, pane(124, 12, 1.8)) + each(middle, pane(101, 10, 1.9)), "#8a6a5c"),
    fill("#ffd274", each([27, 69, 105, w - 17, w - 60, w - 87, w - 114], pane(124, 12, 1.8)) + each([middle[1], middle[4]], pane(101, 10, 1.9))),
    hair("#f1dcb0", 0.35, each(bays, (x) => `M${n(x)} 112V124M${n(x - 1.8)} 117H${n(x + 1.8)}`) + each(middle, (x) => `M${n(x)} 91V101M${n(x - 1.9)} 95.5H${n(x + 1.9)}`)),
    // the arcade; its lamps are lit
    late("#fbe6bb", each(bays, arch(150, 12.5, 3.3))),
    fill("#54403f", each(bays, arch(150, 12, 2.6)), "#a8693f"),
    glaze("#ffc766", 0.4, each(bays, (x) => box(x - 2.5, 144, 5, 6))),
    late("#a97c55", each(bays, (x) => box(x - 0.6, 134, 1.2, 1.8))),
    // the ground: stone laid towards the pavilion, with the long shadow of the painter's side over it
    fill("#e3c095", box(0, 150, w, 56), "#8f735c"),
    line("#b08f6c", 0.6, [-260, -170, -100, -46, 40, 104, 226, 290, 376, 430, 500, 590].map((x) => `M${n(mid + (x - mid) * 0.18)} 151L${x} 206`).join("")),
    hair("#b08f6c", 0.5, "M0 154H330M0 158.5H330M0 164.5H330M0 172H330M0 181.5H330M0 193H330"),
    late("#eacaa0", ripples(303, 26, [6, 324], [153, 176], [16, 40], 0.04)),
    late("#7f6752", box(0, 150, w, 1.2)),
    // the pyramids in the corners: one side to the sun, one in the shade
    glaze("#4a3448", 0.35, area(48, 172, 69, 172, 84, 175, 60, 175) + area(w - 64, 172, w - 43, 172, w - 28, 175, w - 52, 175)),
    fill("#ffd98a", west.lit + east.lit, "#eab456"),
    fill("#8d8f98", west.dark + east.dark, "#6b7486"),
    hair("#6d5238", 0.45, each([56, w - 56], (x) => `M${x} 155.9L${x - 13} 172H${x + 13}ZM${x} 155.9L${n(x + 3.9)} 172M${x - 6.5} 164L${x - 4.5} 172M${x - 6.5} 164L${x + 1.9} 164L${x + 6.5} 164M${x - 9.7} 168L${x + 9.7} 168M${x - 1} 172L${x + 1.9} 164L${x + 8} 172`)),
    // the great one
    glaze("#4a3448", 0.3, area(px + 90, py, px + 126, py, px + 158, py + 4, px + 100, py + 4)),
    fill("#eeb04a", panes(0)),
    fill("#fbd07a", panes(1)),
    fill("#ffe7ae", panes(2)),
    glaze("#8a4f2a", 0.2, area(mid, py - PYRAMID_H * scale, px + 126, py, mid + 26, py)),
    glaze("#fff6d6", 0.5, area(mid - 3, py - PYRAMID_H * scale + 6, mid - 36, py - 34, mid - 30, py - 30)),
    line("#7d5d3a", 0.6, glass(PYRAMID_LEAD)),
    line("#5b4531", 1.1, `M${px} ${py}L${mid} ${n(py - PYRAMID_H * scale)}L${px + 126} ${py}Z`),
    // the way in
    fill("#4a3530", "M157.5 178V170H172.5V178Z", "#8a5a34"),
    late("#ffe0a0", "M159 178V171.5H164.5V178ZM165.5 178V171.5H171V178Z"),
    // the basins on both sides of the path: they hold the pyramid upside down, and their rims are granite
    fill("#8d7f76", both((x) => area(x(90), 182.5, x(149), 182.5, x(138), 206, x(40), 206))),
    fill("#8fb0c8", both((x) => area(x(92), 184, x(146.5), 184, x(136), 206, x(45), 206)), "#44607f"),
    glaze("#f3bf62", 0.85, both((x) => area(x(103.5), 184, x(146.5), 184, x(136.3), 206, x(125.8), 206))),
    hair("#7d5d3a", 0.45, mirrored),
    late("#cfe0e6", both((x) => each([[96, 187, 14], [78, 191, 18], [104, 194, 12], [66, 197, 24], [98, 200, 16], [60, 203, 18]] as const, ([a, y, l]) => stroke(Math.min(x(a), x(a + l)), y, l, 0.9)))),
    late("#ffe9b8", both((x) => each([[126, 187, 14], [118, 191, 20], [128, 195.5, 12], [124, 200, 13]] as const, ([a, y, l]) => stroke(Math.min(x(a), x(a + l)), y, l, 0.9)))),
    // a fountain in each
    hair("#f4fafa", 0.7, each([84, w - 84], (x) => `M${x} 196V182M${x} 182Q${x - 3} 181 ${x - 4.5} 190M${x} 182Q${x + 3} 181 ${x + 4.5} 190M${x} 184Q${x - 1.5} 183.5 ${x - 2.3} 193M${x} 184Q${x + 1.5} 183.5 ${x + 2.3} 193`)),
    late("#e6f0f2", each([84, w - 84], (x) => stroke(x - 7, 196, 14, 1.6) + oval(x, 181.5, 0.9))),
    // lamps with the first light in them
    line("#4a4048", 0.9, each(lamps, ([x, y, h]) => lamp(x, y, h))),
    ...[5, 3.5].map((a) => glaze("#ffe39a", 0.22, each(lamps, ([x, y, h]) => oval(x, y - h - 1.5, a)))),
    late("#fff3c8", each(lamps, ([x, y, h]) => oval(x, y - h - 1.5, 1.7, 2))),
    // the people of the court; one of them stands so that the pyramid fits between two fingers
    glaze("#4a3448", 0.35, each(crowd, ([x, y, h]) => cast(x, y, h, h * 0.9, h * 0.12))),
    ...crowd.flatMap(([x, y, h, dress, look], i) => person(x, y, h, dress, { away: i % 3 > 0, ...look })),
  ];
};

/** A painting is made when it is first looked at. The app starts without any, and three of its skins never show one. */
const hung = (after: string, draw: () => Touch[]): Painting => {
  let made: Touch[] | undefined;
  return {
    after,
    get touches() {
      return (made ??= draw());
    },
  };
};

/** The ten canvases a project can get, and the large one for all work together. */
export const PAINTINGS: Painting[] = [
  hung("Claude Lorrain, Port de mer au soleil couchant", seaport),
  hung("Caspar David Friedrich, L'Arbre aux corbeaux", crows),
  hung("Chardin, Le Gobelet d'argent", stillLife),
  hung("Corot, Souvenir de Mortefontaine", lake),
  hung("Hubert Robert, Vue imaginaire de la Grande Galerie du Louvre en ruines", ruins),
  hung("Vermeer, L'Astronome", astronomer),
  hung("Joseph Vernet, La Nuit, un port de mer au clair de lune", night),
  hung("Jacob van Ruisdael, Le Coup de soleil", sunbeam),
  hung("Théodore Géricault, Le Derby de 1821 à Epsom", race),
  hung("Ambrosius Bosschaert, Bouquet de fleurs dans une arcature de pierre", bouquet),
];
export const COURT = hung("The court of the Louvre", court);
