/**
 * The Winged Victory of Samothrace on the bow of her ship, from the side she shows to people who come up the
 * stairs. Traced from two photographs of the original (Wikimedia Commons, "Nike of Samothrake Louvre Ma2369 n4"
 * and "Victoire de Samothrace - Musee du Louvre - 20190812"). She is 100 high and stands with her feet on 0,0.
 */
type P = [number, number];

const r = (v: number) => Math.round(v * 10) / 10;

/** A smooth line through the points; `shut` closes it. */
function through(points: P[], shut = false): string {
  const at = (i: number) => (shut ? points[(i + points.length) % points.length] : points[Math.min(points.length - 1, Math.max(0, i))]);
  let d = `M${r(points[0][0])} ${r(points[0][1])}`;
  for (let i = 0; i < points.length - (shut ? 0 : 1); i++) {
    const [a, b, c, e] = [at(i - 1), at(i), at(i + 1), at(i + 2)];
    d += `C${r(b[0] + (c[0] - a[0]) / 6)} ${r(b[1] + (c[1] - a[1]) / 6)} ${r(c[0] - (e[0] - b[0]) / 6)} ${r(c[1] - (e[1] - b[1]) / 6)} ${r(c[0])} ${r(c[1])}`;
  }
  return shut ? `${d}Z` : d;
}

/** From the pixels of the photographs into her own measure. */
const her = (x: number, y: number): P => [(x - 235) * 0.1395, (y - 843) * 0.1395];
const ship = (x: number, y: number): P => [(x - 365) * 0.2564, (y - 508) * 0.2564];
const pts = (to: (x: number, y: number) => P, ...flat: number[]) => Array.from({ length: flat.length / 2 }, (_, i) => to(flat[2 * i], flat[2 * i + 1]));
const straight = (points: P[]) => `M${points.map(([x, y]) => `${r(x)} ${r(y)}`).join("L")}Z`;

export interface Shape {
  /** which tone of the stone: light, mid and dark marble, the grey of the ship, or only a line */
  tone: "light" | "mid" | "dark" | "ship" | "ship-dark" | "fold" | "seam" | "shine";
  d: string;
}

export const VICTORY: Shape[] = [
  // the ship: the block under the keel, the keel, the hull with its ram, and the deck she lands on
  { tone: "ship-dark", d: straight(pts(ship, 145, 752, 590, 756, 592, 800, 560, 836, 470, 862, 290, 885, 150, 882, 125, 842)) },
  { tone: "ship", d: straight(pts(ship, 30, 520, 55, 508, 210, 606, 342, 628, 545, 620, 585, 618, 620, 640, 650, 672, 646, 735, 590, 756, 350, 775, 145, 752, 60, 740, 45, 680, 25, 560)) },
  { tone: "ship-dark", d: straight(pts(ship, 345, 640, 520, 672, 530, 700, 530, 735, 395, 768, 350, 700)) },
  { tone: "ship", d: straight(pts(ship, 87, 468, 310, 495, 585, 525, 585, 618, 340, 626, 200, 605, 87, 520)) },
  { tone: "seam", d: [[210, 490, 208, 604], [300, 505, 298, 622], [383, 512, 386, 624], [85, 512, 210, 536, 583, 572], [260, 628, 256, 752], [342, 628, 342, 764], [50, 582, 205, 610]].map((l) => `M${pts(ship, ...l).map(([x, y]) => `${r(x)} ${r(y)}`).join("L")}`).join("") },
  // light on the upper edges of the ship, and the shadow she throws on her deck
  { tone: "shine", d: [[90, 470, 310, 497, 582, 526], [60, 510, 208, 603, 342, 625, 543, 617]].map((l) => `M${pts(ship, ...l).map(([x, y]) => `${r(x)} ${r(y)}`).join("L")}`).join("") },
  { tone: "ship-dark", d: straight(pts(ship, 300, 494, 470, 513, 520, 526, 420, 530, 300, 512)) },
  // the cloak that flies out behind her
  { tone: "dark", d: through(pts(her, 262, 345, 290, 405, 300, 440, 335, 470, 362, 505, 368, 540, 355, 575, 335, 598, 305, 595, 290, 560, 270, 460), true) },
  // the wing, and the row of feathers under it
  { tone: "mid", d: through(pts(her, 232, 152, 320, 125, 380, 85, 445, 65, 500, 82, 540, 110, 562, 145, 577, 185, 558, 206, 520, 212, 470, 227, 430, 218, 395, 208, 397, 255, 380, 268, 356, 255, 338, 270, 322, 262, 318, 290, 290, 312, 262, 300, 246, 280, 236, 210), true) },
  { tone: "dark", d: through(pts(her, 250, 205, 300, 200, 350, 190, 395, 208, 397, 255, 380, 268, 356, 255, 338, 270, 322, 262, 318, 290, 290, 312, 262, 300, 248, 270), true) },
  { tone: "fold", d: [[262, 165, 340, 140, 400, 105, 450, 88], [275, 185, 360, 165, 430, 130, 495, 105], [330, 185, 410, 168, 480, 145, 535, 130], [400, 195, 470, 180, 560, 160], [440, 210, 500, 198, 565, 186], [300, 150, 380, 118, 440, 84], [300, 176, 390, 146, 470, 112], [365, 178, 440, 156, 520, 120], [430, 180, 500, 160, 552, 145], [470, 220, 520, 208, 560, 196], [268, 210, 272, 296], [285, 215, 290, 300], [302, 212, 306, 276], [318, 210, 322, 258], [337, 208, 340, 262], [355, 205, 358, 250], [374, 206, 377, 262]].map((l) => through(pts(her, ...l))).join("") },
  // the body
  { tone: "light", d: through(pts(her, 138, 141, 150, 127, 180, 128, 200, 143, 236, 152, 246, 200, 241, 290, 262, 345, 284, 405, 297, 470, 303, 600, 316, 650, 335, 700, 336, 760, 358, 795, 332, 815, 352, 843, 300, 842, 240, 838, 190, 836, 120, 846, 108, 800, 102, 700, 92, 640, 98, 560, 92, 480, 97, 420, 86, 390, 102, 384, 108, 350, 98, 300, 88, 250, 80, 215, 94, 185, 112, 156), true) },
  { tone: "mid", d: through(pts(her, 262, 345, 284, 405, 297, 470, 303, 600, 316, 650, 335, 700, 336, 760, 358, 795, 332, 815, 318, 830, 290, 780, 296, 700, 280, 620, 262, 540, 240, 440, 236, 380), true) },
  { tone: "mid", d: through(pts(her, 100, 395, 150, 440, 176, 520, 214, 640, 262, 700, 300, 722, 292, 742, 250, 740, 268, 800, 240, 812, 200, 760, 180, 680, 150, 560, 122, 460), true) },
  { tone: "dark", d: through(pts(her, 112, 640, 128, 700, 172, 750, 186, 800, 176, 834, 160, 836, 160, 790, 126, 730), true) },
  { tone: "fold", d: [[84, 222, 130, 214, 190, 178, 236, 160], [100, 190, 140, 180, 196, 148], [92, 262, 150, 268, 236, 296], [104, 300, 112, 350, 108, 384], [130, 290, 140, 340, 130, 390], [170, 300, 176, 360, 158, 410], [210, 310, 216, 370, 200, 430], [142, 408, 176, 436, 226, 426, 278, 432], [104, 402, 180, 460, 236, 420], [98, 470, 112, 560, 104, 650], [128, 500, 150, 620, 200, 742, 226, 818], [250, 470, 276, 580, 300, 690], [118, 520, 128, 600, 124, 640], [112, 430, 126, 520, 150, 580], [200, 470, 222, 560, 262, 660], [226, 450, 250, 540, 286, 640], [150, 700, 168, 730, 196, 760], [236, 700, 268, 770, 276, 832], [286, 740, 306, 790, 340, 806], [120, 760, 122, 800, 128, 836], [196, 232, 206, 262, 232, 276], [100, 236, 118, 250, 150, 252], [150, 420, 172, 500, 196, 570], [184, 640, 214, 716, 246, 800]].map((l) => through(pts(her, ...l))).join("") },
  // the edges that catch the light from the vault
  { tone: "shine", d: [[112, 160, 100, 184, 86, 214], [92, 250, 102, 300, 106, 344], [97, 424, 96, 480, 100, 560, 100, 640], [160, 520, 178, 600, 206, 690], [246, 160, 320, 133, 385, 93, 446, 73]].map((l) => through(pts(her, ...l))).join("") },
];
