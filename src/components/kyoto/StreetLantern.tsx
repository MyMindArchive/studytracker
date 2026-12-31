import { memo, type ReactNode } from "react";
import { Play } from "lucide-react";
import { useApp } from "../../store/app";
import { useTimer } from "../../store/timer";
import { onTheClock } from "../../lib/kyoto";
import { projectColor } from "../../lib/projectColor";
import { subjectIndex } from "../../lib/rollup";
import { fmtClock, relativeDue } from "../../lib/time";
import art from "../../lib/lantern.json";
import { useNext } from "../ui/useNext";

/**
 * The next step, between the city and the avenues, in every size of the window. A street lantern burns as long as something is waiting: 次 is "next", 今 is "now", while the clock runs. For the Kyoto skin.
 */
export function StreetLantern() {
  const now = useTimer(onTheClock);
  return now ? <Now /> : <Next />;
}

function Next() {
  const [first, ...then] = useNext(3);
  const empty = useApp((s) => s.nodes.length === 0);
  if (!first)
    return (
      <Strip state="empty" name="Nothing is waiting" about={empty ? "Projects and their tasks are made in the Tree." : "Give a task a priority or a deadline and the lantern is lit again."}>
        <button className="btn street-go" onClick={() => useApp.getState().setView("tree")}>
          {empty ? "Add a project" : "Choose a task"}
        </button>
      </Strip>
    );
  const due = first.deadline ? relativeDue(first.deadline) : null;
  return (
    <Strip
      state="next"
      name={first.node.name}
      about={
        <>
          Do next
          {first.subject.id !== first.node.id && <Project name={first.subject.name} color={first.subject.color} />}
          {due && (
            <span className="due" data-tone={due.tone}>
              {due.label}
            </span>
          )}
        </>
      }
    >
      <button className="btn btn-primary street-go" onClick={() => useTimer.getState().startFor(first.node.id)} aria-label={`Start the timer on ${first.node.name}`}>
        <Play size={14} /> Start
      </button>
      {then.length > 0 && (
        <div className="street-then">
          <p>Then</p>
          <ul>
            {then.map((i) => {
              const late = i.deadline ? relativeDue(i.deadline) : null;
              const overdue = late?.tone === "overdue" ? late.label : null;
              return (
                <li key={i.node.id}>
                  <button onClick={() => useTimer.getState().startFor(i.node.id)} title={i.node.name} aria-label={`Start the timer on ${i.node.name}${overdue ? `, ${overdue}` : ""}`}>
                    <span>
                      {overdue && (
                        <span className="due" data-tone="overdue">
                          {overdue}
                        </span>
                      )}
                      <span className="street-link">{i.node.name}</span>
                    </span>
                  </button>
                </li>
              );
            })}
          </ul>
        </div>
      )}
    </Strip>
  );
}

function Now() {
  const nodeId = useTimer((s) => s.nodeId);
  const paused = useTimer((s) => s.phase === "paused");
  const work = useTimer((s) => s.blockKind === "work");
  const node = useApp((s) => s.nodes.find((n) => n.id === nodeId));
  const project = useApp((s) => (nodeId ? subjectIndex(s.nodes).get(nodeId) : undefined));
  return (
    <Strip
      state="now"
      name={node?.name ?? "A session without a task"}
      about={
        <>
          {!work ? "On a break" : paused ? "Paused" : "Working on this now"}
          {project && project.id !== nodeId && <Project name={project.name} color={project.color} />}
        </>
      }
    >
      <Clock />
      <button className="btn btn-primary street-go" onClick={() => useApp.getState().setView("timer")}>
        Open timer
      </button>
    </Strip>
  );
}

/** Drawn again every second, and nothing around it. */
function Clock() {
  return <span className="street-clock stat text-4xl">{useTimer((s) => fmtClock(s.shown()))}</span>;
}

function Project({ name, color }: { name: string; color: string | null }) {
  return (
    <span className="street-project">
      <span className="dot h-2.5 w-2.5" style={{ background: projectColor(color) }} />
      <span className="truncate">{name}</span>
    </span>
  );
}

function Strip({ state, name, about, children }: { state: "next" | "now" | "empty"; name: string; about: ReactNode; children: ReactNode }) {
  return (
    <section className="street" data-state={state} aria-label="Do next">
      <div className="street-words">
        <Drawing sign={state === "now" ? "now" : "next"} />
        <h2 className="street-name text-2xl" title={name}>
          {name}
        </h2>
        <p className="street-about text-xs">{about}</p>
      </div>
      {children}
    </section>
  );
}

const Drawing = memo(function Drawing({ sign }: { sign: "next" | "now" }) {
  return (
    <span className="street-lantern" aria-hidden>
      <svg width="120" height="420" viewBox="0 0 120 420">
        {art.parts.map(([ink, d], i) => (
          <path key={i} className={`street-${ink}`} d={d} />
        ))}
        <path className="street-sign" d={art.signs[sign]} />
      </svg>
    </span>
  );
});
