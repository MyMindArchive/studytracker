// The street lantern of the Kyoto dashboard: a few flat inks and lines cut by hand, written as paths to src/lib/lantern.json.
//   node lantern.mjs
// The app colours the parts (.street-* in src/index.css), so one drawing serves day and night, lit and unlit, and snow.
import { writeFileSync } from "node:fs";

let seed = 29;
const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
const n = (v) => String(Math.round(v * 10) / 10);
const parts = [];
/** Neighbours of one ink become one path. */
const add = (ink, d) => (parts.at(-1)?.[0] === ink ? (parts.at(-1)[1] += d) : parts.push([ink, d]));

/** A cut line: straight, swelling, running a little past its corner. */
function cut(x0, y0, x1, y1, w = 2.2, over = 1.2) {
  const l = Math.hypot(x1 - x0, y1 - y0), ux = (x1 - x0) / l, uy = (y1 - y0) / l;
  x0 -= ux * over * rnd(); y0 -= uy * over * rnd(); x1 += ux * over; y1 += uy * over;
  const steps = Math.max(3, Math.round(l / 14)), bend = (rnd() - 0.5) * 1.1, left = [], right = [];
  for (let i = 0; i <= steps; i++) {
    const t = i / steps, k = bend * Math.sin(Math.PI * t) + (rnd() - 0.5) * 0.35, h = (w / 2) * (0.72 + 0.5 * Math.sin(t * 2.4 + 0.5) + (rnd() - 0.5) * 0.22);
    const x = x0 + (x1 - x0) * t - uy * k, y = y0 + (y1 - y0) * t + ux * k;
    left.push([x - uy * h, y + ux * h]); right.push([x + uy * h, y - ux * h]);
  }
  add("line", area([...left, ...right.reverse()]));
}
const area = (P) => `M${P.map(([x, y]) => `${n(x)} ${n(y)}`).join("L")}Z`;
/** A flat colour lies a little beside its line, as from a block of its own. */
const flat = (ink, P, dx = 0.9, dy = 0.8) => add(ink, area(P.map(([x, y]) => [x + dx + (rnd() - 0.5) * 0.5, y + dy + (rnd() - 0.5) * 0.5])));

// Seen from the corner in the slanting view of the prints. The frame cuts off the roof on the left (x below 0), the strip
// it stands in cuts off the post, which is longer than any strip.
const X = 8, W = 52, T = 34, H = 108, D = 19, U = 9, FOOT = 420;
function board(x0, x1, y, h, d, u, top, front) {
  flat(top, [[x0, y], [x1, y], [x1 + d, y - u], [x0 + d, y - u]], 0.3, 0.5);
  flat(front, [[x0, y], [x1, y], [x1, y + h], [x0, y + h]], 0.3, 0.4);
  flat("line", [[x1, y], [x1 + d, y - u], [x1 + d, y - u + h], [x1, y + h]], 0, 0);
  cut(x0, y, x1, y, 1.5); cut(x0, y + h, x1, y + h, 2.5); cut(x0, y, x0, y + h, 1.9);
  cut(x0 + d, y - u, x1 + d, y - u, 1.7); cut(x0, y, x0 + d, y - u, 1.6); cut(x1, y, x1 + d, y - u, 1.7);
}
flat("wood", [[X + 20, H], [X + 31, H], [X + 31, FOOT], [X + 20, FOOT]], 0.4, 0);
flat("line", [[X + 31, H], [X + 37, H - 3], [X + 37, FOOT], [X + 31, FOOT]], 0, 0);
flat("line", [[X + 19, H], [X + 21, H], [X + 20.6, FOOT], [X + 18.8, FOOT]], 0, 0);
board(X - 4, X + W + 3, H - 1, 5.5, D + 2, U + 1, "wood", "wood");
flat("paper", [[X, T], [X + W, T], [X + W, H - 1], [X, H - 1]]);
flat("shade", [[X + W, T], [X + W + D, T - U], [X + W + D, H - 1 - U], [X + W, H - 1]], 0.4, 0.4);
cut(X + W + 9.5, T - 4, X + W + 9.7, H - 5, 1); cut(X + W, T + 37, X + W + D, T + 37 - U, 1); // lattice, only on the side away from the light
cut(X + 3.5, T, X + 3.8, H - 1, 1); cut(X + W - 3.6, T, X + W - 3.4, H - 1, 1);
cut(X, T - 2, X - 0.3, H, 2.6); cut(X + W, T - 2, X + W + 0.2, H, 2.8); cut(X + W + D, T - U, X + W + D, H - U, 2.4);
cut(X, H - 1, X + W, H - 1, 1.6); cut(X + W, H - 1, X + W + D, H - 1 - U, 1.6);
board(-14, X + W + 11, T - 6, 6.5, D + 12, U + 8, "roof", "eave");

// 次 "next" and 今 "now", outlines of the brush typeface Yuji Syuku (SIL Open Font License 1.1), set on the paper
const SIGNS = {
  next: { box: [52, -35, 934.8, 754.25], d: "M934 36Q936 17 933 2Q930 -13 924 -24Q911 -29 902 -29Q892 -29 882 -29Q873 -29 859 -35Q840 -24 814 -20Q789 -17 769 -7Q767 -6 766 0Q765 5 760 7Q759 8 754 7Q749 6 747 7Q728 24 712 52Q697 81 680 106Q670 123 659 139Q648 155 638 170Q610 214 584 258Q559 301 536 342Q534 307 521 264Q508 222 494 182Q479 141 470 113Q458 113 457 103Q456 93 451 86Q438 68 423 45Q408 22 390 4Q371 -13 348 -17Q340 -18 333 -16Q326 -15 319 -13Q311 -10 302 -8Q292 -7 282 -11Q283 -7 288 -6Q292 -5 292 -1Q291 3 284 -1Q281 -3 278 -4Q274 -6 270 -4Q324 34 362 86L364 84Q382 106 404 147Q425 188 442 238Q460 288 467 335Q471 358 468 377Q465 396 451 410Q441 403 428 402Q414 401 401 401Q394 400 387 400Q380 400 374 399Q397 426 422 476Q447 525 464 572Q466 578 470 585Q473 592 477 599Q485 616 492 634Q500 652 497 668Q495 678 486 682Q476 685 467 695Q465 698 467 703Q468 705 467 706Q465 709 462 711Q459 713 456 714Q450 719 444 724Q439 730 440 745Q442 745 446 746Q462 749 484 752Q505 755 526 754Q547 753 562 744Q577 734 582 713Q589 715 592 705Q596 695 595 681Q581 666 572 645Q564 624 559 600Q596 595 630 597Q665 599 700 602Q715 604 730 605Q744 606 760 607Q766 613 772 618Q779 624 786 628Q836 618 876 598Q917 577 934 526Q897 522 874 503Q850 484 830 462Q811 439 786 421V416Q772 410 755 390Q738 370 718 352Q698 334 674 332Q661 331 650 336Q640 340 630 346Q622 351 612 355Q603 359 592 360Q642 402 689 448Q736 494 772 551Q741 553 709 550Q677 547 646 543Q617 540 589 538Q561 535 536 536Q521 520 510 498Q500 477 486 459Q526 432 556 394Q587 356 619 316Q651 277 694 244Q720 211 752 189Q785 167 819 147Q853 127 884 102Q914 76 934 36ZM306 265Q306 235 292 200Q278 166 259 132Q240 98 226 68Q219 55 210 44Q201 32 190 25Q158 34 136 54Q115 75 98 100Q80 124 59 145Q59 146 59 149Q59 158 58 166Q57 174 52 177Q61 184 68 180Q74 177 80 171Q83 169 86 166Q89 164 92 163Q94 162 102 163Q105 164 108 164Q112 164 115 163Q119 161 123 158Q127 155 131 151Q138 144 146 138Q154 133 164 135Q168 136 180 151Q192 166 206 184Q219 201 224 209Q235 224 240 242Q244 261 253 272Q262 283 274 291Q286 299 289 318Q294 313 291 306Q288 300 284 294Q280 288 279 286Q283 281 287 285Q291 290 296 289Q287 270 306 265ZM325 480Q293 484 270 496Q247 509 227 526Q207 543 184 558Q180 585 170 606Q160 626 148 644Q137 663 128 685Q158 680 182 668Q205 655 228 642Q250 628 276 618Q281 607 286 597Q292 587 298 578Q312 555 322 532Q332 509 325 480Z" },
  now: { box: [3, -69, 986, 808.0], d: "M986 195Q969 165 936 157Q904 149 868 156Q832 163 803 177Q805 185 795 194Q785 203 774 206Q752 259 727 308Q702 357 676 408Q676 408 676 409Q673 413 670 416Q667 420 660 419Q641 472 615 516Q589 561 561 603Q533 645 507 690Q492 685 486 671Q480 657 471 643Q442 596 405 544Q368 493 339 447Q355 433 382 430Q408 428 438 432Q468 436 496 444Q524 452 543 459Q564 446 586 435Q609 424 621 401Q610 390 596 388Q581 387 566 388Q556 388 546 388Q535 387 527 383Q516 378 497 378Q478 377 458 377Q445 377 433 378Q421 378 413 376Q406 375 398 370Q391 365 383 365Q363 366 346 382Q328 397 318 416Q288 382 253 335Q218 288 181 242Q144 196 106 162Q87 145 61 142Q35 138 3 153Q49 192 90 234Q131 277 165 329Q168 329 172 327Q177 325 181 329Q179 337 172 332Q168 340 177 348Q186 357 194 358Q239 427 282 486Q326 546 370 614Q380 646 396 672Q412 698 422 730Q415 751 404 766Q392 780 390 806Q398 809 406 808Q414 806 423 803Q430 801 438 799Q446 797 455 799Q478 788 493 777Q508 766 520 752Q519 747 520 744Q522 741 524 739Q525 737 526 734Q528 731 527 726Q570 685 606 636Q641 587 676 538Q712 490 754 448Q768 419 790 399Q812 379 836 362Q861 344 881 322L891 325Q895 315 906 310Q916 304 921 289Q931 290 944 276Q957 261 969 240Q981 218 986 195ZM689 246Q685 236 666 226Q647 216 637 199Q632 191 631 184Q630 176 624 173Q603 79 563 21Q523 -37 442 -69Q439 -65 442 -62Q446 -60 451 -57Q456 -54 460 -50Q464 -47 465 -43Q446 -47 429 -54Q412 -62 386 -65Q382 -65 384 -61Q386 -59 387 -56Q388 -54 386 -51Q378 -54 367 -56Q356 -57 348 -55Q359 -38 384 -28Q410 -17 429 -4Q488 36 520 101Q553 166 553 242Q528 252 496 248Q463 243 430 236Q413 232 396 228Q380 225 364 224Q344 206 328 208Q312 211 299 226Q286 241 276 261Q265 281 258 299Q257 302 256 303Q305 288 350 290Q395 292 443 298Q466 301 490 304Q514 306 540 307Q556 330 578 330Q599 329 627 322Q632 309 651 298Q670 288 683 278Q682 272 684 268Q685 264 687 261Q689 257 690 254Q691 251 689 246Z" },
};
/** The outline in the units of the drawing, a little askew, as absolute commands with one decimal. */
function sign({ box: [l, b, r, t], d }) {
  const z = 35 / Math.max(r - l, t - b), a = (-2 * Math.PI) / 180, cx = (l + r) / 2, cy = (b + t) / 2;
  const at = (x, y) => { const p = (x - cx) * z, q = (cy - y) * z; return [X + W / 2 + p * Math.cos(a) - q * Math.sin(a), T + 39 + p * Math.sin(a) + q * Math.cos(a)]; };
  let x = 0, y = 0;
  return d.replace(/([MLHVQCZ])([^MLHVQCZ]*)/g, (_, c, rest) => {
    const v = (rest.match(/-?[\d.]+/g) ?? []).map(Number), out = [];
    if (c === "Z") return "Z";
    if (c === "H") for (const h of v) out.push(at((x = h), y));
    else if (c === "V") for (const h of v) out.push(at(x, (y = h)));
    else for (let i = 0; i < v.length; i += 2) out.push(at((x = v[i]), (y = v[i + 1])));
    return (c === "H" || c === "V" ? "L" : c) + out.map((p) => p.map(n).join(" ")).join(" ");
  });
}

const out = { parts, signs: { next: sign(SIGNS.next), now: sign(SIGNS.now) } };
writeFileSync(new URL("../../src/lib/lantern.json", import.meta.url), JSON.stringify(out) + "\n");
