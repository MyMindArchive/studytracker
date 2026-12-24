import { memo, useId } from "react";
import { CANVAS, COURT, LARGE, PAINTINGS } from "../../lib/paintings";
import { Canvas, Paints } from "../ui/Canvas";
import { ink, limb } from "../ui/Visitors";

/** The studio is 600 wide and 770 high; the canvas hangs in it from here. */
const W = 600;
const H = 770;
const PICTURE = { x: 66, w: 416, foot: 566 };
const GROUND = 752;
/** How far over the feet of the painter the brush meets the canvas, and how high one step of the ladder is. */
const REACH = 236;
const RUNG = 30;
const RUNGS = 8;
const PAINTER = 44;
/** The step the painter stands on for a line at this height: the one from which the brush gets nearest to it. */
export const rungAt = (level: number) => Math.max(0, Math.min(RUNGS, Math.round((GROUND - level - REACH) / RUNG)));

/** The painter from behind, the brush raised to the canvas. */
const Painter = () => (
  <>
    <path style={limb("denim", 7)} d="M-4-40L-5-3M5-40L6-3" />
    <path style={limb("shoe", 5)} d="M-8-1.500H-4M5-1.500H9" />
    <path style={limb("linen", 5.400)} d="M9-70Q17-72 20-80Q22-86 25-89" />
    <path style={limb("skin-1", 4)} d="M24.500-88L27-92" />
    <path style={limb("shade", 1.300)} d="M25-88L37-100" />
    <path style={limb("ochre", 1.900)} d="M35-98L38-101" />
    <path style={{ fill: "var(--linen)" }} d="M-10-71Q-7-77 0-77T10-71Q13-52 11-26H-11Q-13-52-10-71Z" />
    <path style={{ fill: "none", stroke: "var(--shade)", strokeWidth: 0.6, opacity: 0.4 }} d="M-3-60Q-4-42-6-27M4-58Q5-42 6-27M-10-50Q0-47 11-50M-4-49.500Q-7-53-8-49.500Q-5-47.500-3.500-49Q-5-44-7-41M-6-74Q0-71 6-74M9-66Q12-60 11-54" />
    {/* old paint on the smock */}
    <path style={ink("rose")} d="M5-36a1.100 1.500 0 1 0 2.200 0a1.100 1.500 0 1 0-2.200 0z" />
    <path style={ink("moss")} d="M-9-34a.9 1.300 0 1 0 1.800 0a.9 1.300 0 1 0-1.800 0z" />
    <path className="gleam" d="M-9.500-69Q-11-56-10.800-40" />
    <path style={limb("linen", 5.400)} d="M-9-69Q-16-58-14-49L-19-46" />
    {/* the palette, with what is on it */}
    <path style={{ fill: "var(--wood)" }} d="M-15-45Q-21-54-29-50Q-35-45-30-39Q-22-34-16-40Q-13-43-15-45Z" />
    <path style={ink("coat")} d="M-28.500-46.500a1.700 1.700 0 1 0 3.400 0a1.700 1.700 0 1 0-3.400 0z" />
    <path style={ink("rose")} d="M-30-42.500a1.500 1.500 0 1 0 3 0a1.500 1.500 0 1 0-3 0z" />
    <path style={ink("ochre")} d="M-24-48a1.500 1.500 0 1 0 3 0a1.500 1.500 0 1 0-3 0z" />
    <path style={ink("moss")} d="M-25.500-39.500a1.500 1.500 0 1 0 3 0a1.500 1.500 0 1 0-3 0z" />
    <path style={ink("skin-1")} d="M-2.500-81H2.500V-75H-2.500Z" />
    <path style={ink("hair-2")} d="M-6-85.500Q-6.500-92.500 0-92.500T6-85.500Q6-79 0-79T-6-85.500ZM-3.500-93a3.800 3.800 0 1 1 7 0z" />
  </>
);

/** A stepladder seen from the front. Its shape says where the painter can stand, so it is there from the start. */
const Ladder = () => {
  const half = (k: number) => 27 - k * 1.1;
  return (
    <g>
      <path className="ladder-back" d={`M${PAINTER - 15} ${GROUND - RUNG * (RUNGS + 1.6)}L${PAINTER - 18} ${GROUND - 22}M${PAINTER + 15} ${GROUND - RUNG * (RUNGS + 1.6)}L${PAINTER + 18} ${GROUND - 22}M${PAINTER - 17} ${GROUND - 118}H${PAINTER + 17}`} />
      <path className="ladder" d={`M${PAINTER - half(-0.6)} ${GROUND + 2}L${PAINTER - half(RUNGS + 2)} ${GROUND - RUNG * (RUNGS + 2)}M${PAINTER + half(-0.6)} ${GROUND + 2}L${PAINTER + half(RUNGS + 2)} ${GROUND - RUNG * (RUNGS + 2)}`} />
      <path className="ladder-rung" d={Array.from({ length: RUNGS + 1 }, (_, i) => i + 1).map((k) => `M${PAINTER - half(k)} ${GROUND - k * RUNG}H${PAINTER + half(k)}v5H${PAINTER - half(k)}Z`).join("")} />
      <path className="ladder-lit" d={Array.from({ length: RUNGS + 1 }, (_, i) => i + 1).map((k) => `M${PAINTER - half(k)} ${GROUND - k * RUNG}H${PAINTER + half(k)}`).join("")} />
    </g>
  );
};

/** The large north window of a studio, with the roofs and chimneys of the house opposite. */
const PANES = [0, 1, 2, 3, 4, 5];
const Window = ({ id }: { id: string }) => (
  <g>
    <linearGradient id={`${id}sky`} x2="0" y2="1">
      <stop className="studio-sky-1" />
      <stop className="studio-sky-2" offset={1} />
    </linearGradient>
    <path d="M60 34H540V196H60Z" fill={`url(#${id}sky)`} />
    {/* by day a few clouds, at night a moon; the skin's theme shows one of them */}
    <g className="studio-day">
      <path className="studio-cloud" d="M96 92q4-13 17-10q6-12 20-7q11-6 17 5q13-2 15 12zM404 76q3-10 13-8q6-10 17-5q9-5 14 4q11-1 12 9zM250 70q2-6 9-5q5-6 12-2q7-1 8 7z" />
      <path className="studio-bird" d="M318 82q4-4 7 0q3-4 7 0M338 92q3-3 5 0q2-3 5 0" />
    </g>
    <g className="studio-night">
      <path className="studio-moon" d="M412 66a15 15 0 1 0 14 21a13 13 0 0 1-14-21z" />
      <path className="studio-star" d="M96 62h2v2h-2zM150 88h1.500v1.500h-1.500zM196 56h2v2h-2zM246 84h1.500v1.500h-1.500zM292 62h1.500v1.500h-1.500zM350 78h2v2h-2zM398 58h1.500v1.500h-1.500zM508 66h2v2h-2zM522 104h1.500v1.500h-1.500zM116 118h1.500v1.500h-1.500zM214 122h1.500v1.500h-1.500z" />
    </g>
    {/* a second row of roofs further off, then the house across the street: zinc with its seams, dormers, pots on the chimneys */}
    <path className="studio-far-roofs" d="M60 168L92 152L130 158V146H138V158L186 150L238 160L292 144L330 158V148H337V158L388 146L452 158V144H459V158L510 148L540 156V196H60Z" />
    <path className="studio-roofs" d="M60 196V168L104 150H118V132H126V150H168L190 172H236V156H250V140H257V156H264V172H330L352 148H420V128H427V148H434V128H441V148H486L512 170H540V196Z" />
    <path className="studio-pots" d="M118 132v-6h3v6zM123 132v-6h3v6zM250 140v-6h3v6zM254 140v-6h3v6zM420 128v-6h3v6zM424 128v-6h3v6zM434 128v-6h3v6zM438 128v-6h3v6zM116.500 131.500h11v2h-11zM248.500 139.500h10v2h-10zM418.500 127.500h10v2h-10zM432.500 127.500h10v2h-10z" />
    <path className="studio-seams" d="M112 151L104 172M150 151L156 172M166 152L178 172M364 149L354 172M388 149L386 172M452 149L456 172M474 149L486 172M62 172H190M330 172H512M264 180H330M190 180H236" />
    <path className="studio-dormers" d="M132 180V164L140.500 158L149 164V180ZM368 180V162L376.500 156L385 162V180ZM392 180V162L400.500 156L409 162V180ZM456 180V162L464.500 156L473 162V180Z" />
    <path className="studio-lit" d="M136 166h9v12h-9zM372 164h9v12h-9zM396 164h9v12h-9zM460 164h9v12h-9z" />
    <path className="studio-seams" d="M140.500 166v12M376.500 164v12M400.500 164v12M464.500 164v12M136 172h9M372 170h9M396 170h9M460 170h9" />
    <path className="studio-bars" d={`M60 34H540V196H60ZM60 104H540${PANES.slice(1).map((k) => `M${60 + k * 80} 34V196`).join("")}`} />
    <path className="studio-bar-light" d={`M62.500 101.500H537.500M62.500 193.500H537.500${PANES.map((k) => `M${62.500 + k * 80} 36.500V101M${62.500 + k * 80} 107V193`).join("")}`} />
    <path className="studio-sill" d="M48 196H552V206H48Z" />
    <path className="studio-sill-light" d="M48 196.700H552" />
    <path className="studio-latch" d="M297 114h6v12h-6zM299 126h2v7h-2z" />
  </g>
);

/** The boards run to a point behind the wall. Every one is made of lengths that end somewhere else, and is nailed there. */
const board = (k: number, y: number) => `${Math.round(300 + k * (46 + ((y - 652) / 148) * 36))} ${y}`;
const LENGTHS = Array.from({ length: 32 }, (_, i) => ({ k: i - 16, ends: i % 3 === 0 ? [672, 742] : i % 3 === 1 ? [700, 780] : [684, 724] }));
const BOARDS = `${Array.from({ length: 33 }, (_, i) => `M${board(i - 16, 652)}L${board(i - 16, 800)}`).join("")}${LENGTHS.flatMap(({ k, ends }) => ends.map((y) => `M${board(k, y)}L${board(k + 1, y)}`)).join("")}`;
const GRAIN = LENGTHS.flatMap(({ k, ends }) => [`M${board(k + 0.35, 656)}L${board(k + 0.35, ends[0] - 6)}`, `M${board(k + 0.62, ends[0] + 5)}L${board(k + 0.62, ends[1] - 12)}`, `M${board(k + 0.25, ends[1] + 4)}L${board(k + 0.25, 800)}`]).join("");

/**
 * The studio: a session of the timer paints the picture of the project it is for, from the foot up. The same
 * picture hangs in the red room on the dashboard. `round` is as far as the round that runs will get, laid in
 * with brown. Time without a task paints the large picture, the court with the pyramid. For the skin that shows
 * it; the clock beside it says the same in numbers.
 */
export const Easel = memo(function Easel({ painting, share, round, label }: { painting: number | null; share: number; round: number; label?: string }) {
  const id = useId();
  const own = painting === null ? COURT : PAINTINGS[painting];
  const size = own === COURT ? LARGE : CANVAS;
  const deep = own ? 12 : 17;
  const scale = PICTURE.w / (size.w + 2 * deep);
  const top = PICTURE.foot - (size.h + 2 * deep) * scale;
  /** where the paint ends, in the measure of the studio */
  const level = PICTURE.foot - (deep + size.h * share) * scale;
  const middle = PICTURE.x + PICTURE.w / 2;
  const feet = GROUND - rungAt(level) * RUNG;
  return (
    <div className="studio">
      <Paints id={id} />
      <div className="studio-picture">
        <svg viewBox={`0 0 ${W} ${H}`} aria-hidden>
          <Window id={id} />
          {/* the ceiling under the roof, which only a high and narrow window has room for */}
          <path className="studio-ceiling" d="M-900-900H1500V-46H-900Z" />
          <path className="studio-planks" d={Array.from({ length: 49 }, (_, i) => i - 24).map((k) => `M${300 + k * 38}-46L${300 + k * 118}-900`).join("")} />
          <path className="studio-beam" d={[-3, -2, -1, 0, 1, 2, 3].map((k) => `M${300 + k * 170 - 9}-46h18L${300 + k * 528 + 28}-900h-56Z`).join("")} />
          <path className="studio-beam" d="M-900-62H1500V-46H-900Z" />
          <path className="studio-shade" d="M-900-46H1500V-40H-900Z" />
          {/* what the window throws into the room by day: a pale slope on the wall, its panes on the boards */}
          <path className="studio-light" d="M60 206H540L640 640H160Z" />
          {/* the floor, its boards running to a point behind the wall */}
          <path className="studio-floor" d="M-900 652H1500V800H-900Z" />
          <path className="studio-boards" d={BOARDS} />
          <path className="studio-grain" d={GRAIN} />
          <path className="studio-pane-light" d={PANES.flatMap((k) => [0, 1].map((r) => { const at = (x: number, y: number) => `${Math.round(200 + x * 74 + (y - 652) * (0.55 + x * 0.12))} ${y}`; const [a, b] = r ? [716, 760] : [664, 710]; return `M${at(k, a)}L${at(k + 0.86, a)}L${at(k + 0.86, b)}L${at(k, b)}Z`; })).join("")} />
          <path className="studio-skirting" d="M-900 636H1500V652H-900Z" />
          <path className="studio-sill-light" d="M-900 637H1500M-900 642H1500" />
          <path className="studio-shade" d="M-900 652H1500V656H-900Z" />
          {/* drops of paint */}
          <path style={ink("coat")} d="M212 724a5 2 0 1 0 10 0a5 2 0 1 0-10 0zM330 742a4 1.600 0 1 0 8 0a4 1.600 0 1 0-8 0z" />
          <path style={ink("rose")} d="M252 748a4 1.600 0 1 0 8 0a4 1.600 0 1 0-8 0z" />
          <path style={ink("ochre")} d="M286 716a3 1.300 0 1 0 6 0a3 1.300 0 1 0-6 0z" />
          <ellipse className="studio-shade" cx={middle} cy={712} rx={170} ry={9} />
          {/* the easel */}
          <path className="easel-back" d={`M${middle} 250L${middle + 6} 690`} />
          <path className="easel" d={`M${middle - 34} ${top - 46}L${middle - 112} 712M${middle + 34} ${top - 46}L${middle + 112} 712M${middle} ${top - 66}V640M${middle - 74} 628H${middle + 74}`} />
          {/* light on the left of every bar, the holes for the pegs, the screw that holds the tray */}
          <path className="easel-light" d={`M${middle - 37} ${top - 45}L${middle - 115} 710M${middle + 31} ${top - 45}L${middle + 109} 710M${middle - 3} ${top - 65}V638M${middle - 73} 625H${middle + 73}`} />
          <path className="easel-holes" d={Array.from({ length: 5 }, (_, k) => `M${middle - 1.500} ${PICTURE.foot + 18 + k * 9}h3v3h-3z`).join("")} />
          <path className="easel-screw" d={`M${middle - 5} 628a5 5 0 1 0 10 0a5 5 0 1 0-10 0zM${middle - 96} 628a4 4 0 1 0 8 0a4 4 0 1 0-8 0zM${middle + 88} 628a4 4 0 1 0 8 0a4 4 0 1 0-8 0z`} />
          <path className="easel-tray" d={`M${PICTURE.x - 8} ${PICTURE.foot - 2}H${PICTURE.x + PICTURE.w + 8}V${PICTURE.foot + 11}H${PICTURE.x - 8}ZM${middle - 26} ${top - 12}H${middle + 26}V${top + 3}H${middle - 26}Z`} />
          {/* a table with brushes, oil and rags */}
          <ellipse className="studio-shade" cx={546} cy={735} rx={66} ry={6} />
          <path className="easel-back" d="M516 634L513 716M572 634L576 716" style={{ strokeWidth: 4 }} />
          <path className="easel" strokeWidth={5} d="M506 634L498 734M580 634L590 734M503 690H586" />
          <path className="easel-tray" d="M496 636H592V652H496Z" />
          <path className="easel-screw" d="M541 644a3 3 0 1 0 6 0a3 3 0 1 0-6 0z" />
          <path className="easel-tray" d="M490 624H598V636H490Z" />
          <path className="easel-light" d="M491 625.500H597" />
          <path style={limb("wood", 2.200)} d="M514 602L506 566M520 602L519 558M526 602L533 562M517 602L513 572" />
          <path style={limb("shade", 4)} d="M506 566L505 560M519 558V551M533 562L535 556" />
          <path style={limb("shade", 1)} d="M514 602L506 566M517 602L513 572" opacity={0.35} />
          <path style={ink("rose")} d="M507 598H533L530 624H510Z" />
          <path className="gleam" d="M510.500 601L512.500 621" />
          <path className="fold" d="M507 602H533M528 604L526.500 622" />
          <path style={ink("moss")} d="M546 624V600Q546 596 550 595V587H557V595Q561 596 561 600V624Z" />
          <path style={ink("ochre")} d="M549.500 584H557.500V588H549.500Z" />
          <path style={ink("paper")} d="M546 605H561V616H546Z" />
          <path className="gleam" d="M548.500 600V622" />
          <path className="fold" d="M549 609H558M549 612H556" />
          <path style={ink("linen")} d="M566 624Q568 612 578 614Q590 612 592 624Q596 640 588 648Q582 640 580 626Z" />
          <path className="fold" d="M573 616Q576 620 574 624M584 616Q586 628 587 642M578 615Q581 621 581 626" />
          {/* tubes of colour that were pressed out and left */}
          <path style={ink("coat")} d="M534 624L536 618.500L546 620.500L546 624Z" />
          <path style={ink("shade")} d="M544.500 620H547.500V624H544.500Z" />
        </svg>
        <div className="studio-canvas" style={{ left: `${(PICTURE.x / W) * 100}%`, top: `${(top / H) * 100}%`, width: `${(PICTURE.w / W) * 100}%` }}>
          <Canvas touches={own.touches} now={share} lands={round} {...size} deep={deep} seed={painting ?? 77} id={id} />
        </div>
        <svg viewBox={`0 0 ${W} ${H}`} aria-hidden>
          {/* after dark the lamp over the picture is lit: it hangs on the mast of the easel and shines on the canvas and the floor */}
          <g className="studio-lamp">
            <radialGradient id={`${id}lamp`} gradientUnits="userSpaceOnUse" cx={middle} cy={top - 6} r={PICTURE.w * 0.78}>
              <stop className="lamp-warm" stopOpacity={0.17} />
              <stop className="lamp-warm" offset={0.45} stopOpacity={0.085} />
              <stop className="lamp-warm" offset={1} stopOpacity={0} />
            </radialGradient>
            {/* three cones, one in the other: the light has no hard edge */}
            {[[30, 420], [42, 640], [56, 960]].map(([a, b]) => (
              <path key={a} fill={`url(#${id}lamp)`} d={`M${middle - a} ${top - 30}H${middle + a}L${middle + b} 640H${middle - b}Z`} />
            ))}
            <path className="lamp-arm" d={`M${middle} ${top - 62}Q${middle} ${top - 84} ${middle + 16} ${top - 80}Q${middle + 30} ${top - 74} ${middle + 22} ${top - 52}`} />
            <path className="lamp-bulb" d={`M${middle - 24} ${top - 32}Q${middle} ${top - 22} ${middle + 24} ${top - 32}Z`} />
            <path className="lamp-shade" d={`M${middle - 30} ${top - 32}Q${middle - 26} ${top - 54} ${middle} ${top - 54}T${middle + 30} ${top - 32}Q${middle} ${top - 38} ${middle - 30} ${top - 32}Z`} />
          </g>
          {/* the painter goes up the ladder with the work, so the brush is always where the paint ends */}
          <ellipse className="studio-shade" cx={PAINTER + 4} cy={GROUND + 2} rx={52} ry={6} />
          <Ladder />
          <g className="painter" transform={`translate(${PAINTER} ${feet}) scale(2.35)`}>
            <Painter />
          </g>
          {label && <path className="easel-level" d={`M${PICTURE.x + PICTURE.w - deep * scale * 0.5} ${level}H592`} />}
        </svg>
        {label && (
          <p className="easel-label" data-low={share < 0.5} style={{ left: `${((PICTURE.x + PICTURE.w + 6) / W) * 100}%`, top: `${(level / H) * 100}%` }}>
            <span className="stat text-2xl">{Math.round(share * 100)}%</span>
            <span className="text-xs">{label}</span>
          </p>
        )}
        <p className="easel-title text-xs" style={{ left: `${(middle / W) * 100}%`, top: `${((PICTURE.foot + 20) / H) * 100}%` }}>
          {own === COURT ? own.after : `After ${own.after}`}
        </p>
      </div>
    </div>
  );
});
