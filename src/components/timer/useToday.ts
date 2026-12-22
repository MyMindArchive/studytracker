import { useMemo } from "react";
import { useApp } from "../../store/app";
import { useTimer } from "../../store/timer";
import { dayMeasures, type Measure } from "../../lib/measure";
import { hoursToday } from "../../lib/stats";
import type { Session } from "../../types";

/**
 * Today against the daily target, with the time on the running clock already in it. Finishing
 * then changes nothing on the screen, and a long count-up is not missing until it is over.
 * The clock is read to the minute, so this does not redraw with every tick.
 */
export function useToday(): { hours: number; target: number; measure: Measure } {
  const nodes = useApp((s) => s.nodes);
  const sessions = useApp((s) => s.sessions);
  const target = useApp((s) => s.settings.daily_target_hours);
  const minutes = useTimer((s) => (s.phase !== "idle" && s.blockKind === "work" ? Math.floor(s.elapsed() / 60) : 0));
  const startedAt = useTimer((s) => s.blockStartedAt);
  const nodeId = useTimer((s) => s.nodeId);
  return useMemo(() => {
    const live: Session[] =
      minutes > 0 && startedAt
        ? [{ id: "running", node_id: nodeId, cycle_id: null, mode: "single", planned_seconds: minutes * 60, actual_seconds: minutes * 60, started_at: startedAt, ended_at: startedAt, ended_reason: "completed", note: null, source: "timer", tz_offset: 0 }]
        : [];
    const all = [...sessions, ...live];
    return { hours: hoursToday(all), target, measure: dayMeasures(nodes, all, target, 1)[0] };
  }, [nodes, sessions, target, minutes, startedAt, nodeId]);
}
