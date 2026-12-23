import { memo, useId, useMemo } from "react";
import type { Measure } from "../../lib/measure";
import { brushEdge, CANVAS, COURT, hang, LARGE, lightness, PAINTINGS, type Touch } from "../../lib/paintings";
import { courtColumns } from "../../lib/pyramid";
import { Parquet, Visitors } from "./Visitors";

/** The three states of a canvas, from the first to the last. */
type State = "chalk" | "wash" | "paint";

const mix = (a: number[], b: number[], t: number) => `rgb(${a.map((v, i) => Math.round(v + (b[i] - v) * t)).join(" ")})`;
/** Underpaint is one thin brown in many strengths, as light or dark as the colour that will cover it. */
const wash = (ink: string) => mix([122, 84, 52], [232, 208, 164], Math.min(1, Math.max(0, (lightness(ink) - 0.15) / 0.75)));
/** In chalk a dark thing is hatched, and a light one is left as paper. */
const hatch = (t: Touch) => {
  const light = (lightness(t.ink) + lightness(t.to ?? t.ink)) / 2;
  return light < 0.3 ? "dark" : light < 0.47 ? "mid" : light < 0.62 ? "light" : null;
};

/** One canvas in one state. */
const Picture = memo(function Picture({ touches, state, id }: { touches: Touch[]; state: State; id: string }) {
  if (state === "chalk")
    return (
      <>
        {touches.map((t, i) => {
          if (t.line) return <path key={i} className="chalk-line" d={t.d} strokeWidth={Math.min(1.3, 0.5 + t.line * 0.2)} />;
          // the round of every leaf stays open, so many of them read as foliage
          if (t.loose) return <path key={i} className="chalk-line" d={t.d.replace(/a(\S+ \S+) 0 1 0 (\S+) 0a[^z]*z/g, "a$1 0 0 1 $2 0")} strokeWidth={0.6} />;
          const tone = hatch(t);
          return (
            <g key={i}>
              <path className="chalk-shape" d={t.d} />
              {tone && <path d={t.d} fill={`url(#${id}${tone})`} />}
            </g>
          );
        })}
      </>
    );
  const ink = state === "wash" ? wash : (c: string) => c;
  return (
    <>
      {touches.map((t, i) =>
        t.line ? (
          <path key={i} d={t.d} fill="none" stroke={ink(t.ink)} strokeWidth={t.line} strokeLinecap="round" strokeLinejoin="round" />
        ) : (
          <g key={i}>
            {t.to && (
              <linearGradient id={`${id}${state}${i}`} x2="0" y2="1">
                <stop stopColor={ink(t.ink)} />
                <stop offset="1" stopColor={ink(t.to)} />
              </linearGradient>
            )}
            {/* the drawing still shows through the thin brown */}
            <path className={state === "wash" ? "wash-shape" : undefined} d={t.d} fill={t.to ? `url(#${id}${state}${i})` : ink(t.ink)} />
          </g>
        ),
      )}
    </>
  );
});

/** A shell with a leaf on each side: on the corners of a frame and at the middle of its sides, where it marks the half. */
const SHELL = "M0-7Q3.6-6.600 4.400-2.800Q8-5 11-2Q8.500-.5 8.600 1.600Q12 1 15 3.400Q9 5.600 5 4Q3 6.600 0 6.600Q-3 6.600-5 4Q-9 5.600-15 3.400Q-12 1-8.600 1.600Q-8.500-.5-11-2Q-8-5-4.400-2.800Q-3.600-6.600 0-7Z";
const RIBS = "M0-5V4M-2.200-4.200Q-1.500 0-.6 4M2.200-4.200Q1.500 0 .6 4M-6 1.500Q-9.500 2-13 3.200M6 1.500Q9.500 2 13 3.200";

/** A gilt frame, `deep` wide on every side. The light falls from the top left, as on the wall. */
function Frame({ w, h, deep, id }: { w: number; h: number; deep: number; id: string }) {
  const ring = (at: number, thick: number, ink: string) => <rect x={-at} y={-at} width={w + 2 * at} height={h + 2 * at} fill="none" stroke={ink} strokeWidth={thick} />;
  const size = deep / 12;
  const spots: [number, number, number][] = [
    [-deep * 0.5, -deep * 0.5, -45], [w + deep * 0.5, -deep * 0.5, 45], [-deep * 0.5, h + deep * 0.5, -135], [w + deep * 0.5, h + deep * 0.5, 135],
    [w / 2, -deep * 0.55, 0], [-deep * 0.55, h / 2, -90], [w + deep * 0.55, h / 2, 90],
  ];
  return (
    <g className="frame">
      {/* the shadow the frame throws on the canvas */}
      <path className="frame-shade" d={`M0 0H${w}V${h * 0.016}H${h * 0.016}V${h}H0Z`} />
      {ring(deep * 0.5, deep, `url(#${id}cove)`)}
      {ring(deep * 0.86, deep * 0.28, `url(#${id}gilt)`)}
      {ring(deep * 0.14, deep * 0.28, `url(#${id}gilt)`)}
      <rect className="frame-beads" x={-deep * 0.42} y={-deep * 0.42} width={w + deep * 0.84} height={h + deep * 0.84} strokeWidth={deep * 0.13} strokeDasharray={`0 ${deep * 0.21}`} />
      <rect className="frame-edge" x={-deep} y={-deep} width={w + 2 * deep} height={h + 2 * deep} strokeWidth={0.8} />
      <rect className="frame-edge" width={w} height={h} strokeWidth={0.8} />
      {spots.map(([x, y, turn]) => (
        <g key={`${x} ${y}`} transform={`translate(${x} ${y}) rotate(${turn}) scale(${size})`}>
          <path className="frame-shell" d={SHELL} />
          <path className="frame-ribs" d={RIBS} />
        </g>
      ))}
    </g>
  );
}

/** Of a canvas `now` is painted, from the foot up, and as far as `lands` it is laid in with brown. The rest is chalk. */
const Canvas = memo(function Canvas({ touches, now, lands, w, h, deep, seed, id }: { touches: Touch[]; now: number; lands: number; w: number; h: number; deep: number; seed: number; id: string }) {
  const own = useId();
  const cuts = useMemo(() => ({ wash: brushEdge(lands, w, h, seed + 5), paint: brushEdge(now, w, h, seed + 2) }), [now, lands, w, h, seed]);
  const states: [State, number][] = [["chalk", 1], ["wash", lands > now ? lands : 0], ["paint", now]];
  return (
    <svg className="canvas" viewBox={`${-deep} ${-deep} ${w + 2 * deep} ${h + 2 * deep}`} aria-hidden>
      <clipPath id={`${own}sight`}>
        <rect width={w} height={h} />
      </clipPath>
      <rect className="chalk-paper" width={w} height={h} />
      <g clipPath={`url(#${own}sight)`}>
        {states.map(([state, share]) =>
          // what is covered all over need not be drawn
          share <= 0 || (state !== "paint" && now >= 1) ? null : (
            <g key={state} clipPath={state === "chalk" ? undefined : `url(#${own}${state})`}>
              {state !== "chalk" && (
                <clipPath id={`${own}${state}`}>
                  <path d={cuts[state]} />
                </clipPath>
              )}
              {/* a little larger than the canvas, so that no wandering edge leaves a gap at the frame */}
              <g transform={`translate(${-w * 0.02} ${-h * 0.02}) scale(1.04)`} filter={`url(#${id}${state === "chalk" ? "hand" : w > CANVAS.w ? "fine" : "brush"})`}>
                <Picture touches={touches} state={state} id={state === "chalk" ? id : own} />
              </g>
            </g>
          ),
        )}
      </g>
      <Frame w={w} h={h} deep={deep} id={id} />
    </svg>
  );
});

/** What every canvas borrows: the gilt, the hatching, and the unsteadiness of a hand with a chalk and a brush. */
const Studio = ({ id }: { id: string }) => (
  <svg className="studio" width={0} height={0} aria-hidden>
    <linearGradient id={`${id}gilt`} x2="1" y2="1">
      <stop className="gilt-1" />
      <stop className="gilt-2" offset={0.45} />
      <stop className="gilt-3" offset={1} />
    </linearGradient>
    <linearGradient id={`${id}cove`} x2="1" y2="1">
      <stop className="gilt-3" />
      <stop className="gilt-2" offset={0.6} />
      <stop className="gilt-1" offset={1} />
    </linearGradient>
    {([["light", 4.6, 0.45], ["mid", 3.2, 0.6], ["dark", 2.1, 0.8]] as const).map(([tone, gap, width]) => (
      <pattern key={tone} id={id + tone} width={gap} height={gap} patternUnits="userSpaceOnUse" patternTransform="rotate(38)">
        <path className="chalk-hatch" d={`M0 0V${gap}`} strokeWidth={width * 2} />
      </pattern>
    ))}
    <filter id={`${id}hand`} x="0" y="0" width="1" height="1">
      <feTurbulence type="fractalNoise" baseFrequency=".045" numOctaves={2} seed={3} />
      <feDisplacementMap in="SourceGraphic" scale={2.6} xChannelSelector="R" yChannelSelector="G" />
    </filter>
    {/* a finer brush for the large canvas, which is full of straight lines */}
    {([["brush", 4.5, ".045 .08"], ["fine", 1.8, ".05 .05"]] as const).map(([name, sway, pace]) => (
      <filter key={name} id={id + name} x="0" y="0" width="1" height="1" colorInterpolationFilters="sRGB">
        <feTurbulence type="fractalNoise" baseFrequency={pace} numOctaves={2} seed={8} result="wander" />
        <feDisplacementMap in="SourceGraphic" in2="wander" scale={sway} xChannelSelector="R" yChannelSelector="G" result="laid" />
        {/* the hairs of the brush: long across, short down, and a little light on their ridges */}
        <feTurbulence type="fractalNoise" baseFrequency=".03 .32" numOctaves={2} seed={21} />
        <feColorMatrix values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  1 0 0 0 0" result="hairs" />
        <feDiffuseLighting in="hairs" surfaceScale={0.8} diffuseConstant={1.13} lightingColor="#ffffff" result="ridges">
          <feDistantLight azimuth={235} elevation={62} />
        </feDiffuseLighting>
        <feComposite in="laid" in2="ridges" operator="arithmetic" k1={0.7} k2={0.3} k3={0} k4={0} />
      </filter>
    ))}
  </svg>
);

/**
 * The red gallery. Every project is a canvas on its way from a chalk drawing to a painting: painted from the
 * foot up is what is done, laid in with brown is where the pace gets it by the deadline, and bare chalk is what
 * is still missing then. All hang on one line and have one size, so their heights compare. The large one is all
 * work together. Hidden from screen readers: whatever shows it says the same in words.
 */
export const Gallery = memo(function Gallery({ works, overall, active }: { works: (Measure & { color: string })[]; overall: number; active: string | null }) {
  const id = useId();
  const wall = hang(works.map((m) => m.key));
  const any = works.length > 0;
  return (
    <div className="gallery" style={{ "--works": Math.max(1, works.length), "--court": courtColumns(works.length) } as React.CSSProperties} data-alone={!any}>
      <Studio id={id} />
      <figure className="gallery-large">
        <Canvas touches={COURT} now={overall} lands={overall} {...LARGE} deep={19} seed={77} id={id} />
        {(any || overall > 0) && (
          <figcaption className="plaque">
            <span className="stat text-2xl">{Math.round(overall * 100)}%</span> <span className="text-xs">of all work done</span>
          </figcaption>
        )}
      </figure>
      {any && (
        <div className="gallery-row">
          {works.map((m) => {
            const now = m.parts.find((p) => !p.soft)?.to ?? 0;
            const at = wall.get(m.key)!;
            return (
              <figure key={m.key} className="work" title={`After ${PAINTINGS[at].after}`} data-dim={active !== null && active !== m.key}>
                <Canvas touches={PAINTINGS[at].touches} now={now} lands={m.parts.at(-1)?.to ?? 0} {...CANVAS} deep={12} seed={at + 11} id={id} />
                <figcaption className="cartel">
                  <span className="dot h-2.5 w-2.5" style={{ background: m.color }} />
                  <span className="cartel-name text-xs">{m.title}</span>
                  <span className="stat text-lg">{Math.round(now * 100)}%</span>
                </figcaption>
              </figure>
            );
          })}
          <p className="gallery-key text-xs">
            <span className="key-paint">painted: done</span>
            <span className="key-wash">brown: where your pace gets by the deadline</span>
            <span className="key-chalk">chalk: still missing by then</span>
          </p>
        </div>
      )}
      <div className="gallery-floor">
        <Parquet />
        <Visitors />
      </div>
    </div>
  );
});
