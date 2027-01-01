import { useMemo } from "react";
import { useApp } from "../../store/app";
import { upNext } from "../../lib/focus";

/** The first few tasks of the Focus order. */
export function useNext(limit: number) {
  const nodes = useApp((s) => s.nodes);
  const rollup = useApp((s) => s.rollup);
  const dailyTargetHours = useApp((s) => s.settings.daily_target_hours);
  const forecast = useApp((s) => s.forecast);
  return useMemo(() => upNext({ nodes, rollup, dailyTargetHours, today: new Date(), forecast }, limit), [nodes, rollup, dailyTargetHours, forecast, limit]);
}
