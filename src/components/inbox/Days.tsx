import { useEffect, useMemo, useRef, useState } from "react";
import { Trash2 } from "lucide-react";
import { useApp } from "../../store/app";
import { byHand, dayAxis, guesses, openDays, placeDay, runs, type Block, type Day, type Run } from "../../lib/days";
import { upNext } from "../../lib/focus";
import { projectColor } from "../../lib/projectColor";
import { useWidth } from "../../lib/resize";
import { subjectIndex } from "../../lib/rollup";
import { fmtDate, fmtDuration, fmtSpan, fromIso } from "../../lib/time";
import { NodePicker } from "../ui/NodePicker";
import type { Session } from "../../types";

/** Under this three answers and a day no longer fit beside each other, and the list says it better. */
export const DAYS_MIN = 720;
/** how high one row of blocks is with the words under it */
const LANE = 48;

const span = (seconds: number) => (seconds < 60 ? fmtDuration(seconds) : fmtSpan(seconds));
const clock = (iso: string) => fmtDate(fromIso(iso), { hour: "numeric", minute: "2-digit" });
const onDay = (d: Date, weekday: "short" | "long" = "short") => fmtDate(d, { weekday, month: "short", day: "numeric" });

/**
 * The inbox of the Paris skin. A day with something to sort is a row from morning to evening: what is sorted has the
 * colour of its project, and a session without a task is a gap in a dashed line. The question above is about the dark one,
 * and its answers are the tasks that were worked on closest to it. Answered, it goes on to the next.
 */
export function Days() {
  const nodes = useApp((s) => s.nodes);
  const sessions = useApp((s) => s.sessions);
  const rollup = useApp((s) => s.rollup);
  const dailyTarget = useApp((s) => s.settings.daily_target_hours);
  const forecast = useApp((s) => s.forecast);
  const assign = useApp((s) => s.assignSessions);
  const remove = useApp((s) => s.deleteSessions);
  // where the reader is: when that run is gone, the next one back in time takes its place, and undo brings it back
  const [place, setPlace] = useState<{ id: string; at: string } | null>(null);
  const said = useRef<string | null>(null);

  const open = useMemo(() => runs(sessions), [sessions]);
  const days = useMemo(() => openDays(sessions), [sessions]);
  const axis = useMemo(() => dayAxis(days), [days]);
  const [ref, width] = useWidth<HTMLDivElement>();
  const current = open.find((r) => r.id === place?.id) ?? open.find((r) => !place || r.sessions[0].started_at <= place.at) ?? open[0];
  const likely = useMemo(
    () => (current ? guesses(current, sessions, nodes, upNext({ nodes, rollup, dailyTargetHours: dailyTarget, today: new Date(), forecast })) : []),
    [current, sessions, nodes, rollup, dailyTarget, forecast],
  );
  // the next one may lie further down than the window reaches
  useEffect(() => {
    ref.current?.closest(".days")?.querySelector('.days-gap[aria-pressed="true"]')?.scrollIntoView({ block: "nearest" });
  }, [ref, current?.id]);
  if (!current) return null;

  const pick = (r: Run) => setPlace({ id: r.id, at: r.sessions[0].started_at });
  const ids = current.sessions.map((s) => s.id);
  /** Says what happened, with the way back. Only the last one is offered: undo takes back the last step. */
  const tell = (message: string) => {
    const app = useApp.getState();
    const step = app.undoStack[app.undoStack.length - 1];
    if (said.current) app.dismissToast(said.current);
    said.current = app.toast(message, {
      label: "Undo",
      run: () => {
        const { undoStack, undo } = useApp.getState();
        if (undoStack[undoStack.length - 1] === step) void undo();
      },
    });
  };
  const failed = (e: unknown) => void useApp.getState().toast(`Nothing was changed: ${e instanceof Error ? e.message : e}`);
  const give = (nodeId: string) => {
    pick(current);
    assign(ids, nodeId).then(() => tell(`${span(current.seconds)} went to ${nodes.find((n) => n.id === nodeId)?.name}`), failed);
  };
  const drop = () => {
    pick(current);
    remove(ids).then(() => tell(`Deleted ${span(current.seconds)}`), failed);
  };

  const first = current.sessions[0];
  const hour = width / (axis.to - axis.from);
  const step = hour * 2 < 56 ? 4 : 2;
  const ticks = Array.from({ length: Math.floor((axis.to - axis.from) / step) + 1 }, (_, i) => axis.from + i * step);
  return (
    <div className="list-pane days flex-1 overflow-y-auto">
      <div className="days-head">
        <section className="days-ask" aria-label="Sort a session">
          <div className="days-what" aria-live="polite">
            <p className="stat text-4xl">{span(current.seconds)}</p>
            <p className="text-sm text-muted">
              {onDay(fromIso(first.started_at), "long")}, {byHand(first) ? "logged by hand" : clock(first.started_at)}
              {current.sessions.length > 1 && `, ${current.sessions.length} rounds`}
            </p>
          </div>
          <div className="min-w-0">
            <h2 className="h1 text-2xl">What did you work on?</h2>
            <div className="days-answers">
              {likely.map((g, i) => (
                // The buttons stay in place from one question to the next, so the keyboard does too. The second click of a double
                // click would answer a question nobody has read yet.
                <button key={i} className="btn days-answer" title={g.node.name} onClick={(e) => e.detail < 2 && give(g.node.id)}>
                  <span className="days-stop" style={{ "--way": projectColor(g.subject.color) } as React.CSSProperties} aria-hidden />
                  <span className="min-w-0">
                    <span className="days-task">{g.node.name}</span>
                    {/* the reason first: the project has its colour as well, so it can be cut */}
                    <span className="days-why">
                      {g.why}, {g.subject.id === g.node.id ? "the project itself" : g.subject.name}
                    </span>
                  </span>
                </button>
              ))}
              <div className="days-else">
                <NodePicker value={null} onChange={(id) => id && give(id)} emptyLabel="Another task" ariaLabel="Assign to another task" className="input days-other" />
                <button className="btn btn-ghost btn-sm text-muted" onClick={drop}>
                  <Trash2 size={13} /> Delete
                </button>
              </div>
            </div>
          </div>
        </section>
        <div className="days-axis" ref={ref} aria-hidden>
          {width > 0 &&
            ticks.map((h) => (
              <span key={h} style={{ left: (h - axis.from) * hour }} data-end={h === axis.from ? "from" : h === axis.to ? "to" : undefined}>
                {fmtDate(new Date(2026, 0, 1, h), { hour: "numeric" })}
              </span>
            ))}
        </div>
      </div>
      {width > 0 && <Rows days={days} axis={axis} width={width} open={open} current={current} onPick={pick} />}
    </div>
  );
}

/** The days themselves, on the axis of hours in the head. */
function Rows({ days, axis, width, open, current, onPick }: { days: Day[]; axis: { from: number; to: number }; width: number; open: Run[]; current: Run; onPick: (r: Run) => void }) {
  const nodes = useApp((s) => s.nodes);
  const byId = useMemo(() => new Map(nodes.map((n) => [n.id, n])), [nodes]);
  const subjects = subjectIndex(nodes);
  const runOf = useMemo(() => new Map(open.flatMap((r) => r.sessions.map((s) => [s.id, r] as const))), [open]);

  const long = (s: Session) => span(s.actual_seconds);
  /** The length stands in the gap, or under it where the gap is too short for it. */
  const within = (b: Block, w: number) => w >= long(b.session).length * 6.5 + 8;
  const words = (b: Block, w: number) => {
    if (b.session.node_id) return byId.get(b.session.node_id)?.name ?? "";
    const run = runOf.get(b.session.id);
    const length = run && run.sessions.length > 1 ? `${run.sessions.length} rounds, ${span(run.seconds)}` : within(b, w) ? null : long(b.session);
    return [length, b.session.note].filter(Boolean).join(", ");
  };
  const tell = ({ session: s }: Block) =>
    [s.node_id ? byId.get(s.node_id)?.name : "No task yet", `${long(s)}, ${byHand(s) ? "logged by hand, so the time may be off" : `from ${clock(s.started_at)}`}`, s.note].filter(Boolean).join("\n");

  return (
    <ol>
      {days.map((d) => {
        const { placed, lanes } = placeDay(d.blocks, axis, width, words);
        return (
          <li key={d.key} className="days-row" style={{ height: lanes * LANE + 8 }}>
            <h3 className="days-date">{onDay(d.date)}</h3>
            <div className="days-line">
              {placed.map((p) => {
                const s = p.block.session;
                const at = { left: p.x, top: 8 + p.lane * LANE, width: p.w };
                const run = runOf.get(s.id);
                const subject = s.node_id ? subjects.get(s.node_id) : undefined;
                return (
                  <div key={s.id} className="contents">
                    {run ? (
                      <button
                        className="days-gap"
                        style={at}
                        title={tell(p.block)}
                        data-hand={byHand(s)}
                        aria-pressed={run === current}
                        aria-label={`${long(s)} without a task, ${onDay(d.date)}, ${byHand(s) ? "logged by hand" : clock(s.started_at)}${s.note ? `, ${s.note}` : ""}`}
                        onClick={() => onPick(run)}
                      >
                        {within(p.block, p.w) && long(s)}
                      </button>
                    ) : (
                      <div className="days-block" style={{ ...at, "--way": projectColor(subject?.color) } as React.CSSProperties} title={tell(p.block)} data-hand={byHand(s)} />
                    )}
                    {p.label && (
                      <span className="days-label" style={{ left: p.label.x, top: 34 + p.lane * LANE, maxWidth: p.label.room }} aria-hidden={run ? true : undefined}>
                        {p.label.text}
                      </span>
                    )}
                  </div>
                );
              })}
            </div>
          </li>
        );
      })}
    </ol>
  );
}
