import { useEffect, useState } from "react";
import { useApp } from "../../store/app";
import { testing, type Data, type Tested } from "../../lib/accuracy";

/** The last result, so that coming back to the dashboard does not work it out again. */
let last: { data: Data; rows: Tested[] } | null = null;
const same = (a: Data, b: Data) => a.nodes === b.nodes && a.sessions === b.sessions && a.history === b.history && a.estimatesSince === b.estimatesSince;

/** The forecast tried on the finished projects; null until that is done. It works between frames, one forecast at a time. */
export function useAccuracy(): Tested[] | null {
  const nodes = useApp((s) => s.nodes);
  const sessions = useApp((s) => s.sessions);
  const history = useApp((s) => s.history);
  const estimatesSince = useApp((s) => s.settings.estimates_since);
  const [rows, setRows] = useState<Tested[] | null>(last?.rows ?? null);
  useEffect(() => {
    const data: Data = { nodes, sessions, history, estimatesSince };
    if (last && same(last.data, data)) {
      setRows(last.rows);
      return;
    }
    const steps = testing(data);
    let timer = 0;
    const step = () => {
      const r = steps.next();
      if (r.done) {
        last = { data, rows: r.value };
        setRows(r.value);
      } else timer = window.setTimeout(step, 16);
    };
    timer = window.setTimeout(step, 300);
    return () => window.clearTimeout(timer);
  }, [nodes, sessions, history, estimatesSince]);
  return rows;
}
