import { useEffect, useState } from "react";
import { useApp } from "../../store/app";
import { useTimer } from "../../store/timer";
import { fmtDuration } from "../../lib/time";
import { RangeSlider } from "../ui/RangeSlider";
import { subjectIndex } from "../../lib/rollup";

/** Evenly apart: with a rough answer the forecast is off the least that way. */
const STEPS = [
  { pct: 25, label: "A quarter" },
  { pct: 50, label: "Half" },
  { pct: 75, label: "Most of it" },
  { pct: 100, label: "Finished" },
];

/**
 * Shown when a session is saved: how far are you now, and a line about it. One
 * tap answers it. Skipped, the hours count as work whose progress is not known.
 * A card in the corner rather than a dialog, because the bell can ring while
 * you are typing somewhere else and must not take the keyboard with it.
 */
export function CheckIn() {
  const session = useTimer((s) => s.checkIn);
  const close = useTimer((s) => s.closeCheckIn);
  const nodes = useApp((s) => s.nodes);
  const rollup = useApp((s) => s.rollup);
  const checklist = useApp((s) => s.checklist);
  const setPct = useApp((s) => s.setPct);
  const confirmPct = useApp((s) => s.confirmPct);
  const toggleItem = useApp((s) => s.toggleChecklistItem);
  const updateNote = useApp((s) => s.updateSessionNote);
  const [draft, setDraft] = useState<number | null>(null);
  const [note, setNote] = useState("");

  useEffect(() => {
    setDraft(null);
    setNote("");
  }, [session?.id]);

  const node = session && nodes.find((n) => n.id === session.node_id);
  if (!session || !node) return null;
  const roll = rollup.get(node.id);
  const items = checklist.filter((i) => i.node_id === node.id);
  const current = Math.round(roll?.pct ?? 0);
  const typed = roll?.isLeaf && items.length === 0 && current < 100;
  const pct = draft ?? current;

  const save = async (said = draft) => {
    close();
    if (typed && said !== null) await (said === current ? confirmPct(node.id) : setPct(node.id, said));
    if (note.trim()) await updateNote(session.id, note.trim());
  };

  return (
    <form
      className="dialog pointer-events-auto w-80 max-w-full self-end"
      role="dialog"
      aria-label="After the session"
      onSubmit={(e) => {
        e.preventDefault();
        save();
      }}
    >
      <h2 className="h1 text-lg">{typed ? "How far are you now?" : items.length > 0 ? "What did you finish?" : "Session saved"}</h2>
      <p className="mt-0.5 text-xs text-muted">
        {fmtDuration(session.actual_seconds)} on {node.name}
      </p>
      {typed && (
        <div className="mt-3 grid grid-cols-2 gap-2">
          {current > 0 && (
            <button type="button" className="btn justify-center" onClick={() => save(current)}>
              Still {current}%
            </button>
          )}
          {STEPS.filter((s) => s.pct > current).map((s) => (
            <button key={s.pct} type="button" className="btn justify-center" onClick={() => save(s.pct)}>
              {s.label}
            </button>
          ))}
        </div>
      )}
      {typed && (
        <details className="explainer mt-2" key={session.id}>
          <summary className="text-xs text-muted">Exact percent</summary>
          <div className="mt-1 flex items-center gap-3">
            <RangeSlider value={pct} onCommit={setDraft} className="range-thumb min-w-0 flex-1" color={subjectIndex(nodes).get(node.id)?.color} ariaLabel={`Percent complete of ${node.name}`} />
            <input
              type="number"
              min={0}
              max={100}
              className="input w-16 text-right tabular-nums"
              value={pct}
              onChange={(e) => setDraft(Math.max(0, Math.min(100, Math.round(Number(e.target.value) || 0))))}
              aria-label="Percent"
            />
            <span className="text-sm text-muted">%</span>
          </div>
        </details>
      )}
      {items.length > 0 && (
        <ul className="mt-3 flex flex-col gap-1.5">
          {items.map((i) => (
            <li key={i.id}>
              <label className="flex items-center gap-2 text-sm">
                <input type="checkbox" checked={i.done} onChange={() => toggleItem(i.id)} />
                {i.label}
              </label>
            </li>
          ))}
        </ul>
      )}
      {!roll?.isLeaf && <p className="mt-2 text-xs text-muted">The percent of this group comes from the tasks inside it.</p>}
      <input className="input mt-3 w-full" placeholder="Note for this session" aria-label="Session note" value={note} onChange={(e) => setNote(e.target.value)} />
      <div className="mt-3 flex justify-end gap-2">
        <button type="button" className="btn" onClick={close}>
          Skip
        </button>
        <button type="submit" className="btn btn-primary">
          Save
        </button>
      </div>
    </form>
  );
}
