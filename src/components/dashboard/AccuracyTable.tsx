import { stageWhy, type Tested } from "../../lib/accuracy";
import { cn } from "../../lib/cn";
import { aboutHours } from "../../lib/forecast";
import { projectColor } from "../../lib/projectColor";

const HEADS = ["At 25%", "At 50%", "At 75%"];
/** A miss by more than this, either way, stands out. */
const WIDE = 1.5;

/** What the forecast would have said about each finished project on the way, over what it then took. */
export function AccuracyTable({ rows }: { rows: Tested[] }) {
  return (
    <table className="mt-3 w-full table-fixed text-sm tabular-nums">
      <colgroup>
        <col className="w-[37%]" />
        <col span={3} className="w-[21%]" />
      </colgroup>
      <thead className="table-head text-left">
        <tr>
          <th className="py-1 font-normal">Hours left when so much was done</th>
          {HEADS.map((h) => (
            <th key={h} className="py-1 text-right font-normal">
              {h}
            </th>
          ))}
        </tr>
      </thead>
      <tbody>
        {rows.map(({ project, stages }) => (
          <tr key={project.id}>
            <td className="py-1.5">
              <span className="flex items-center gap-3">
                <span className="dot h-3 w-3 shrink-0" style={{ background: projectColor(project.color) }} />
                <span className="truncate font-medium" title={project.name}>
                  {project.name}
                </span>
              </span>
            </td>
            {stages.map((s, i) => (
              <td key={HEADS[i]} className="whitespace-nowrap py-1.5 text-right" title={s ? stageWhy(s) : "The project was too short to have this stage."}>
                {s === null ? (
                  <span className="text-muted">{"\u2013"}</span>
                ) : (
                  <>
                    <span className={cn("block text-xs font-medium sm:text-sm", s.said !== null && Math.abs(Math.log(s.said / s.took)) > Math.log(WIDE) && "text-warn")}>{s.said === null ? "no forecast" : `said ${aboutHours(s.said)}`}</span>
                    <span className="block text-xs text-muted">took {aboutHours(s.took)}</span>
                  </>
                )}
              </td>
            ))}
          </tr>
        ))}
      </tbody>
    </table>
  );
}
