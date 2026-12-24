import { memo } from "react";
import type { FinishedWork } from "../../lib/walk";
import { pages } from "../../lib/kyoto";
import { projectColor } from "../../lib/projectColor";
import { shortHours } from "../../lib/findings";
import { fmtDate } from "../../lib/time";

/** As many as fill two rows with a page to spare. */
const STAMPED = 15;
const day = (d: Date) => fmtDate(d, { day: "numeric", month: "short", year: "numeric" });

const n = (v: number) => Math.round(v * 10) / 10;
const on = (r: number, a: number) => `${n(r * Math.cos(a))} ${n(r * Math.sin(a))}`;
const ring = (sides: number, r: number, turn = 0) => `M${Array.from({ length: sides }, (_, k) => on(r, turn + (k * 2 * Math.PI) / sides)).join("L")}Z`;
const circle = (x: number, y: number, r: number) => `M${n(x - r)} ${n(y)}a${r} ${r} 0 1 0 ${2 * r} 0a${r} ${r} 0 1 0 ${-2 * r} 0`;

/** Five seals: hemp leaf, waves, chrysanthemum, tortoise shell and linked rings. 100 wide around the middle. */
const SEALS: { edge: string; lines: string }[] = [
  { edge: ring(6, 44), lines: Array.from({ length: 6 }, (_, k) => { const a = (k * Math.PI) / 3; return `M0 0L${on(44, a)}M${on(44, a)}L${on(25, a + 0.524)}L${on(44, a + 1.047)}M0 0L${on(25, a + 0.524)}`; }).join("") },
  { edge: "M-40-40H40V40H-40Z", lines: circle(0, -2, 34) + [-26, 0, 26].map((x) => [13, 9, 5].map((r) => `M${x - r} 39a${r} ${r} 0 0 1 ${2 * r} 0`).join("")).join("") },
  { edge: circle(0, 0, 43), lines: Array.from({ length: 16 }, (_, k) => { const a = (k * Math.PI) / 8; return `M${on(20, a - 0.16)}L${on(35, a - 0.17)}A6.5 6.5 0 0 1 ${on(35, a + 0.17)}L${on(20, a + 0.16)}`; }).join("") },
  { edge: ring(8, 45, Math.PI / 8), lines: ring(8, 38, Math.PI / 8) + ring(4, 38, Math.PI / 4) },
  { edge: circle(0, 0, 43), lines: [0, 1, 2, 3].map((k) => circle(22 * Math.cos((k * Math.PI) / 2), 22 * Math.sin((k * Math.PI) / 2), 20)).join("") },
];

/**
 * The stamp book. Temples stamp and sign a page for whoever has been there; here a project that reaches 100% leaves
 * the city and gets a page, with the date and the hours. The next page is always free.
 */
export const StampBook = memo(function StampBook({ works, wall }: { works: FinishedWork[]; wall: Map<string, number> }) {
  const shown = works.slice(0, STAMPED);
  const hours = works.reduce((a, f) => a + f.hours, 0);
  return (
    <section className="card stamp-book col-span-12">
      <h2 className="section-title">
        Finished{" "}
        <span className="finding">
          {works.length === 0 ? "nothing yet" : `${works.length} project${works.length === 1 ? "" : "s"}${hours > 0 ? `, ${shortHours(hours)}` : ""}${works.length > shown.length ? `, the last ${shown.length} are here` : ""}`}
        </span>
      </h2>
      <ul className="stamp-pages">
        {shown.map((f) => {
          const seal = SEALS[(wall.get(f.id) ?? 0) % SEALS.length];
          return (
            <li key={f.id} style={{ "--way": projectColor(f.color) } as React.CSSProperties}>
              <svg viewBox="-50 -50 100 100" aria-hidden>
                <path className="stamp-lines" d={seal.lines} />
                <path className="stamp-edge" d={seal.edge} />
                <path className="stamp-core" d="M-17-17H17V17H-17Z" />
                <text className="stamp-done" y={9} lang="ja">
                  済
                </text>
              </svg>
              <b className="line-clamp-2 text-sm" title={f.name}>
                {f.name}
              </b>
              <span className="text-xs">{day(f.on)}</span>
              {f.hours > 0 && <span className="text-xs">{shortHours(f.hours)} studied</span>}
            </li>
          );
        })}
        {Array.from({ length: pages(shown.length) - shown.length }, (_, i) => (
          <li key={i} className="stamp-free">
            <i />
            {i === 0 && <span className="text-xs">The next finished project gets this page.</span>}
          </li>
        ))}
      </ul>
    </section>
  );
});
