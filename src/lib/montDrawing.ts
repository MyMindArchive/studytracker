/**
 * The drawing of Mont-Saint-Michel, seen from the south at high tide, as shapes in four
 * inks and gold. Nothing has an outline: only light and shadow are drawn, back to front,
 * the way a relief print is cut. The light comes from the left.
 *
 * Where things stand was measured off a photograph,
 * https://commons.wikimedia.org/wiki/File:Mont-Saint-Michel_vu_du_ciel.jpg
 */
export type Ink = "lit" | "shade" | "slate" | "dark" | "gold";
export interface Shape {
  ink: Ink;
  d: string;
}

/** The box the drawing fills, in its own units. */
export const BOX = { x: 232, y: 20, w: 900, h: 632 };

const n = (v: number) => +v.toFixed(1);
type Pt = [number, number];
/** "x,y x,y …" as a closed shape. */
const poly = (points: string) => `M${points.trim().split(/\s+/).join("L")}Z`;
const join = (pts: Pt[]) => `M${pts.map(([x, y]) => `${n(x)},${n(y)}`).join("L")}Z`;
const slits = (list: [number, number, number, number][]) => list.map(([x, y, w, h]) => join([[x, y + w * 0.6], [x + w / 2, y], [x + w, y + w * 0.6], [x + w, y + h], [x, y + h]])).join("");

const out: Shape[] = [];
const put = (ink: Ink, ...d: string[]) => out.push({ ink, d: d.join("") });

/** The same uneven numbers on every load, so it is always the same drawing. */
let seed = 11;
const random = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
/** Foliage as one clump with a lumpy edge, wider than it is tall. */
function tree(x: number, y: number, rx: number, ry: number): string {
  const count = 7 + Math.round((rx + ry) / 9);
  const at = Array.from({ length: count }, (_, i): Pt => {
    const a = ((i + random() * 0.5) / count) * Math.PI * 2;
    const r = 0.8 + random() * 0.26;
    return [x + Math.cos(a) * rx * r, y + Math.sin(a) * ry * r * (Math.sin(a) > 0 ? 0.7 : 1)];
  });
  return `M${n(at[0][0])},${n(at[0][1])}${at
    .map((_, i) => {
      const [[x0, y0], [x1, y1]] = [at[i], at[(i + 1) % count]];
      // each lump bulges away from the middle
      const [mx, my] = [(x0 + x1) / 2, (y0 + y1) / 2];
      return `Q${n(mx + (mx - x) * 0.42)},${n(my + (my - y) * 0.42)} ${n(x1)},${n(y1)}`;
    })
    .join("")}Z`;
}
/** Cracks in the rock: short cuts, all leaning one way. */
const strokes = (list: [number, number, number][], lean = 0.7) => list.map(([x, y, l]) => join([[x, y], [x + l * lean, y - l], [x + l * lean + 2.2, y - l * 0.8], [x + 1.6, y + 1]])).join("");

/** [left, foot, width, wall, roof, "side" to the bay or "gable", how far the ridge runs back] */
type House = [number, number, number, number, number, "side" | "gable", number?];
/** Seen from a little above, so the roofs take more room than the walls. No two are quite alike. */
function houses(list: House[]) {
  list.forEach(([x0, y, w0, wall0, roof0, kind, back0 = 14], i) => {
    const x = x0 - 3 - random() * 4;
    const w = w0 * (1.2 + random() * 0.22);
    const wall = wall0 * (0.82 + random() * 0.24);
    const roof = roof0 * (1.35 + random() * 0.35);
    const back = back0 * 1.7;
    const eave = y - wall;
    const ink: Ink = i % 5 === 3 ? "shade" : "slate";
    const lean = random() * 3 - 1.5;
    if (kind === "side") {
      put(ink, join([[x - 1, eave + 1], [x + 5 + lean, eave - roof], [x + w - 4, eave - roof + lean], [x + w + 1, eave + 1]]));
      put("lit", join([[x, eave], [x + w * 0.8, eave], [x + w * 0.8, y], [x, y]]));
      put("shade", join([[x + w * 0.8, eave], [x + w, eave], [x + w, y - 1], [x + w * 0.8, y]]));
    } else {
      put(ink, join([[x + w / 2, eave - roof], [x + w / 2 + back, eave - roof + 2], [x + w + back, eave + 1], [x + w, eave + 2]]));
      put("shade", join([[x + w, eave], [x + w + back - 1, eave], [x + w + back - 1, y - 2], [x + w, y]]));
      put("lit", join([[x, y], [x, eave], [x + w / 2, eave - roof], [x + w, eave], [x + w, y]]));
    }
    // a chimney on every other roof
    if (i % 2) {
      const cx = x + w * (kind === "side" ? 0.7 : 0.78);
      put("lit", join([[cx, eave - roof * 0.7], [cx, eave - roof - 5], [cx + 3.4, eave - roof - 5], [cx + 3.4, eave - roof * 0.6]]));
    }
    // only the larger fronts have windows, and never a full row of them
    if (wall < 13) return;
    const front = w * (kind === "side" ? 0.8 : 1);
    const count = Math.max(1, Math.round(front / 12));
    const floors = wall > 23 ? 2 : 1;
    put("dark", Array.from({ length: count * floors }, (_, k) => {
      if (random() < 0.3) return "";
      const [wx, wy] = [x + ((k % count) + 0.5) * (front / count) - 1.3, eave + 4 + Math.floor(k / count) * 11];
      return join([[wx, wy], [wx + 2.6, wy], [wx + 2.6, wy + 5.4], [wx, wy + 5.4]]);
    }).join(""));
  });
}

/* ------------------------------------------------ the church, highest and furthest back */
// the hall of the Merveille behind it, with its one sharp gable
put("slate", poly("727,236 776,233 777,268 727,268"));
put("shade", poly("727,262 777,262 777,300 727,300"));
put("lit", poly("775,240 779.5,217 787,250 787,336 775,336"));
put("shade", poly("779.5,217 789,250 796,286 796,336 786,336 786,250"));
// the choir: shadow, and in front of it the pinnacles that step down to the east
put("slate", poly("642,174 668,171 684,182 684,190 642,190"));
put("dark", poly("640,186 684,184 700,196 716,200 718,232 728,236 728,266 640,266"));
put("lit", ...([[645, 180, 5], [653, 176, 5], [661, 173, 4], [668, 162, 5], [677, 176, 4], [684, 176, 5], [692, 186, 4], [698, 187, 4], [704, 183, 4], [710, 182, 5], [717, 204, 4], [723, 218, 4]] as const).map(([x, top, w]) => join([[x, 264], [x, top + 12], [x + w / 2, top], [x + w * 0.62, top + 12], [x + w * 0.62, 264]])));
put("shade", ...([[645, 180, 5], [653, 176, 5], [668, 162, 5], [684, 176, 5], [698, 187, 4], [710, 182, 5], [723, 218, 4]] as const).map(([x, top, w]) => join([[x + w * 0.62, 264], [x + w * 0.62, top + 11], [x + w + 1, top + 16], [x + w + 1, 264]])));
put("shade", poly("641,232 727,236 727,239 641,235"));
// the nave
put("slate", poly("540,219 552,202 606,200 606,219"));
put("lit", poly("543,219 606,219 606,244 543,244"));
put("dark", slits([[551, 222, 3, 8], [563, 222, 3, 8], [575, 222, 3, 8]]));
put("slate", poly("544,232 592,232 592,239 542,239"));
// crossing tower, lantern, spire
put("lit", poly("606,160 641,160 641,238 606,238"));
put("shade", poly("641,160 653,164 653,196 641,206"));
put("dark", slits([[613, 169, 4.4, 15], [621, 169, 4.4, 15], [629, 169, 4.4, 15], [645, 172, 3, 13]]));
put("shade", poly("605,191 653,190 653,193 605,194"));
put("slate", poly("603,161 613,146 622,127 638,127 646,146 655,164 641,161"));
put("dark", poly("633,127 638,127 646,146 655,164 641,161 637,146"));
put("shade", poly("624,127 624,104 636,104 636,127"));
put("dark", poly("620,117 639,117 639,120.5 620,120.5"), slits([[626.5, 106, 2.6, 9], [631.5, 106, 2.6, 9]]));
put("slate", poly("623.5,104 625.5,94 627,92 628.8,40 631.4,40 633,92 634.5,94 636.5,104"));
// Saint Michael, a little larger than he is
put("gold", poly("627.6,42 628.2,34 622.5,27.5 628,30 629,25.6 631.4,25.6 632,29.5 638.6,21.5 634,31.4 632.2,34 632.6,42"));
// the south transept
put("shade", poly("604,206 613,204 637,221 637,244 626,244"));
put("lit", poly("584,244 584,228 592,214 604,206 627,224 627,244"));
put("dark", join(Array.from({ length: 9 }, (_, i): Pt => [604 + Math.cos(i * 0.7) * 4.4, 227 + Math.sin(i * 0.7) * 4.6])));

/* ------------------------------------------------ the abbey's south front */
put("shade", poly("418,342 432,312 437,292 447,270 452,266 486,264 486,254 498,238 533,237 538,231 544,240 544,342"));
put("lit", poly("437,292 447,270 452,266 474,265 470,300 462,330 440,330"), poly("488,254 498,241 516,240 514,262 500,264 500,300 488,300"));
put("dark", slits([[468, 306, 5, 11], [476, 306, 5, 11], [472, 280, 3, 7], [522, 270, 7, 34], [506, 246, 3, 6]]));
put("slate", poly("496,238 534,237 536,243 492,244"));
// lodgings of the abbots: tall, plain, with buttresses
put("slate", poly("539,254 549,241 672,240 680,254"));
put("lit", poly("571,236 577,236 577,247 571,247"), poly("592,237 596,237 596,246 592,246"), poly("634,236 638,236 638,246 634,246"));
put("lit", poly("540,254 566,254 564,338 530,342"), poly("572,254 625,254 623,340 570,338"), poly("630,254 672,254 672,342 628,342"));
put("shade", poly("564,247 572,247 571,340 562,338"), poly("624,254 631,254 629,342 621,340"), poly("671,254 679,254 679,342 671,342"));
put("shade", slits([[634, 264, 8, 50], [645, 264, 8, 50], [656, 264, 8, 50]]));
put("dark", slits([[548, 262, 3.4, 8], [556, 280, 3.4, 8], [581, 268, 3.4, 8], [597, 262, 3.4, 7], [611, 262, 3.4, 7], [600, 284, 3.4, 8], [616, 286, 3.4, 8], [586, 296, 3.4, 8], [636.5, 270, 3.4, 9], [647.5, 270, 3.4, 9], [658.5, 270, 3.4, 9], [647.5, 296, 3.4, 8]]));
put("slate", poly("679,264 722,263 727,274 679,275"));
put("lit", poly("679,275 712,275 712,322 679,322"));
put("shade", poly("712,275 732,272 732,330 712,326"), slits([[684, 282, 6, 24], [695, 282, 6, 24]]));
// the gatehouse
put("lit", poly("731,272 744,272 744,340 731,340"), poly("752,281 768,281 768,340 752,340"));
put("shade", poly("744,272 752,274 752,340 744,340"), poly("768,281 777,281 777,340 768,340"));
put("slate", poly("729,273 734,256 751,273"), poly("750,282 752,257 777,282"));
put("dark", slits([[755, 288, 2, 22], [760, 288, 2, 22], [765, 288, 2, 22], [735, 282, 3, 8]]));

/* ------------------------------------------------ rock and gardens */
put("shade", poly("284,524 298,494 318,462 334,432 342,410 372,396 382,372 404,358 418,346 424,330 448,322 474,328 500,334 534,330 560,340 624,336 690,340 798,334 842,340 860,356 930,384 996,424 1010,452 960,520 700,560 420,560"));
put("lit", poly("438,326 462,330 470,352 456,372 446,360 440,344"), poly("512,322 522,322 502,352 494,352"), poly("560,341 572,336 640,338 700,346 690,352 600,350"));
put("lit", poly("330,418 404,420 500,427 560,424 560,431 500,435 404,429 332,428"), poly("540,378 622,376 622,382 540,384"), poly("686,368 756,365 757,376 784,379 742,390 700,404 688,398"));
put("shade", poly("700,404 742,390 784,379 784,386 744,398 704,412"));
put("dark", tree(398, 388, 30, 27), tree(432, 376, 24, 30), tree(470, 372, 22, 14), tree(356, 410, 18, 10));
put("dark", tree(420, 440, 26, 14), tree(462, 440, 26, 14), tree(500, 440, 20, 15), tree(556, 462, 34, 28), tree(606, 462, 26, 32), tree(590, 438, 40, 13));
put("dark", tree(604, 322, 13, 13), tree(545, 344, 16, 9), tree(656, 388, 32, 36), tree(704, 328, 24, 20), tree(676, 344, 14, 10), tree(760, 348, 12, 10), tree(740, 358, 26, 8), tree(766, 392, 8, 14), tree(690, 432, 18, 10));
put("dark", tree(822, 332, 24, 13), tree(846, 344, 16, 12), tree(872, 376, 26, 26), tree(898, 378, 22, 18), tree(930, 408, 16, 16), tree(912, 400, 22, 22));
put("slate", tree(391, 382, 15, 12), tree(427, 366, 11, 13), tree(646, 374, 15, 17), tree(698, 321, 11, 9), tree(864, 367, 12, 12), tree(892, 371, 9, 8), tree(546, 452, 15, 12), tree(598, 448, 12, 14), tree(413, 436, 11, 5), tree(455, 436, 11, 5), tree(494, 436, 9, 6), tree(464, 368, 9, 6), tree(816, 328, 10, 5));
// the bare cliff to the west
put("lit", poly("290,520 300,496 320,466 340,440 356,434 366,440 372,430 392,440 398,470 406,500 408,532 380,528 340,530 300,532"));
put("shade", poly("304,530 322,500 340,474 346,478 330,504 318,532"), poly("352,528 356,496 372,462 380,466 368,500 364,530"), poly("384,526 384,492 392,470 399,476 404,520 400,530"));
put("dark", strokes([[312, 512, 20], [326, 490, 18], [342, 466, 18], [346, 516, 26], [364, 484, 24], [380, 460, 16], [378, 516, 22], [300, 524, 14], [394, 508, 20]], 0.42));
put("lit", poly("392,450 494,456 496,482 410,482 394,470"));
put("shade", poly("470,455 494,456 496,482 474,482"));
houses([[536, 420, 56, 22, 11, "side"]]);
// the bakers' house of the army, alone at the foot of the cliff
put("slate", poly("239,456 252,434 298,433 305,456"));
put("lit", poly("240,456 290,456 290,494 240,494"), poly("301,420 312,420 312,436 301,436"));
put("shade", poly("290,456 304,456 304,490 290,494"), poly("240,494 292,493 282,514 240,517"));
put("dark", ...[246, 257, 268, 279].map((x) => poly(`${x},460 ${x + 4},460 ${x + 4},467 ${x},467`)), slits([[246, 476, 5, 14], [257, 476, 5, 14], [268, 476, 5, 14], [279, 476, 5, 14]]));
put("slate", poly("298,421 307,405 317,421"));

/* ------------------------------------------------ the village, all of it on the sheltered side */
put("dark", poly("408,560 414,500 460,492 520,486 600,500 640,470 700,438 776,392 860,398 930,404 1000,430 1060,470 1052,520 900,572 760,590 500,572"));
put("lit", poly("796,340 820,336 842,350 842,358 800,360"));
houses([
  [784, 386, 42, 15, 14, "side"], [926, 400, 26, 12, 9, "side"], [945, 416, 20, 14, 12, "gable", 10], [968, 434, 28, 14, 9, "side"],
  [782, 416, 34, 16, 12, "side"], [824, 412, 34, 13, 9, "side"], [836, 434, 28, 14, 10, "side"], [980, 452, 30, 11, 11, "side"],
]);
// the parish church
put("slate", poly("893,424 920,424 936,448 893,452"));
put("lit", poly("872,420 886,420 886,460 872,460"), poly("920,424 924,421 938,450 934,456 920,452"));
put("shade", poly("886,420 894,420 894,458 886,460"));
put("slate", poly("869,421 881,409 896,421"));
houses([
  [901, 420, 14, 20, 12, "gable", 5], [640, 494, 56, 26, 12, "side"], [756, 470, 28, 24, 18, "gable", 10], [792, 464, 28, 24, 11, "side"], [822, 470, 30, 16, 10, "side"],
  [702, 492, 40, 42, 30, "gable", 12], [866, 480, 24, 20, 14, "gable", 12], [900, 474, 34, 20, 14, "side"], [942, 474, 28, 16, 12, "side"], [976, 474, 38, 12, 13, "side"], [1018, 484, 26, 16, 16, "gable", 8],
  [414, 528, 34, 32, 22, "side"], [452, 522, 30, 26, 24, "gable", 6], [502, 524, 84, 28, 15, "side"], [750, 508, 52, 15, 17, "side"], [718, 506, 18, 15, 12, "gable", 8],
  [862, 508, 28, 18, 14, "side"], [898, 506, 26, 20, 14, "gable", 10], [936, 506, 32, 20, 14, "side"], [978, 500, 34, 16, 16, "side"], [1020, 508, 26, 16, 14, "side"],
  [612, 524, 38, 16, 14, "side"], [664, 532, 44, 18, 14, "side"], [722, 534, 40, 16, 14, "side"], [776, 536, 40, 16, 16, "side"], [826, 530, 34, 14, 14, "side"], [980, 526, 32, 16, 14, "side"],
  [336, 548, 30, 14, 12, "side"], [372, 556, 28, 16, 12, "side"], [440, 556, 34, 22, 18, "gable", 8], [516, 552, 24, 18, 14, "side"], [548, 562, 26, 20, 18, "gable", 8], [584, 568, 28, 22, 16, "side"],
  [618, 574, 28, 28, 15, "side"], [652, 578, 34, 28, 24, "side"], [692, 582, 24, 14, 17, "gable", 6], [724, 582, 26, 18, 18, "gable", 6], [756, 580, 18, 30, 15, "gable", 8],
  [800, 570, 28, 22, 16, "side"], [836, 566, 24, 32, 22, "gable", 10], [872, 562, 26, 18, 16, "side"], [902, 560, 40, 20, 15, "side"], [946, 550, 18, 16, 12, "gable", 8], [972, 542, 24, 14, 12, "side"], [1004, 530, 26, 16, 14, "side"],
]);
// the house inside the north bastion
put("slate", poly("1046,470 1054,451 1082,451 1100,478 1100,490 1050,492"));
put("shade", poly("1082,451 1100,478 1100,490 1090,490"));

/* ------------------------------------------------ the ramparts, one long bend in the sea */
/** Corbels under the parapet, along a line. */
const corbels = (points: Pt[], every = 5.4) =>
  points.slice(1).map(([x1, y1], i) => {
    const [x0, y0] = points[i];
    const count = Math.round((x1 - x0) / every);
    return Array.from({ length: count }, (_, k) => {
      const [x, y] = [x0 + ((x1 - x0) * k) / count, y0 + ((y1 - y0) * k) / count];
      return join([[x, y], [x + 3, y + ((y1 - y0) / (x1 - x0)) * 3], [x + 2.2, y + 4.4], [x + 0.6, y + 4.4]]);
    }).join("");
  }).join("");
put("shade", poly("1052,510 1066,504 1080,505 1080,552 1066,556 1052,554"));
put("lit", poly("1052,510 1060,506 1060,555 1052,554"));
put("lit", poly("1068,488 1100,487 1100,539 1080,536 1080,502 1068,500"));
put("shade", poly("1100,487 1118,480 1118,472 1125,472 1121,531 1100,539"));
put("lit", poly("797,574 850,570 922,560 972,545 1052,511 1052,556 1030,566 967,597 900,614 797,627"));
put("dark", corbels([[800, 581], [850, 577], [922, 567], [968, 554]]), slits([[814, 592, 4, 7], [834, 590, 4, 7], [854, 589, 4, 7], [834, 604, 4, 7], [880, 598, 3, 6]]));
put("shade", poly("318,539 406,561 406,600 340,585 316,577"));
put("shade", poly("444,561 472,566 472,606 444,602"));
put("lit", poly("506,561 600,570 726,582 726,633 600,618 506,609"));
put("dark", corbels([[508, 570], [600, 579], [722, 592]]));
/** A round tower standing in the water: lit on the left, turning into shade, with a rounded foot. */
const bastion = (x: number, top: number, w: number, foot: number) => {
  const sag = w * 0.12;
  const slice = (a: number, b: number) => {
    const at = (t: number): Pt => [x + w * t, foot + Math.sin(t * Math.PI) * sag];
    const up = (t: number): Pt => [x + w * t, top + Math.sin(t * Math.PI) * sag * 0.6];
    const ts = Array.from({ length: 7 }, (_, i) => a + ((b - a) * i) / 6);
    return join([...ts.map(up), ...ts.reverse().map(at)]);
  };
  put("lit", slice(0, 0.66));
  put("shade", slice(0.66, 1));
};
bastion(406, 543, 38, 600);
bastion(471, 560, 35, 605);
put("slate", poly("467,562 482,540 489,532 496,540 510,562 489,567"));
put("dark", corbels([[472, 570], [489, 573], [505, 570]]));
bastion(725, 571, 72, 636);
put("dark", corbels([[727, 593], [745, 599], [762, 601], [780, 599], [795, 593]]), slits([[742, 577, 4, 6], [778, 577, 4, 6], [758, 582, 4, 6]]));
bastion(967, 558, 69, 595);
put("dark", poly("972,559 990,555 1032,561 1002,567"));

/** Water breaking along the foot of the walls. Not part of what is measured. */
export const RIPPLES = ([[262, 586, 46], [300, 600, 74], [360, 616, 62], [440, 628, 88], [548, 636, 96], [612, 646, 84], [812, 640, 104], [900, 626, 70], [980, 616, 84], [1052, 584, 64], [1040, 600, 40], [250, 534, 26], [1098, 560, 32]] as const)
  .map(([x, y, w]) => `M${x},${y}Q${x + w * 0.4},${y - 2.4} ${x + w},${y - 0.6}Q${x + w * 0.6},${y + 1.8} ${x},${y}Z`)
  .join("");

export const SHAPES: readonly Shape[] = out.reduce<Shape[]>((all, s) => {
  // neighbours in one ink are one path
  const last = all.at(-1);
  if (last?.ink === s.ink) last.d += s.d;
  else all.push({ ...s });
  return all;
}, []);
