import { readJson, writeJson } from "../lib/resize";

/**
 * A running clock is written to the database only when it is finished, so what it has
 * counted is noted here as it goes: a crash or a closed window then costs seconds and
 * not the afternoon.
 */
export interface ClockRecord {
  startedAt: string;
  mode: "single" | "countup";
  nodeId: string | null;
  plannedSeconds: number;
  elapsed: number;
}

const KEY = "studytracker.clock";

const isRecord = (v: unknown): v is ClockRecord | null => {
  if (v === null) return true;
  const r = v as Partial<ClockRecord>;
  return (
    typeof r === "object" &&
    typeof r.startedAt === "string" &&
    !Number.isNaN(Date.parse(r.startedAt)) &&
    (r.mode === "single" || r.mode === "countup") &&
    (r.nodeId === null || typeof r.nodeId === "string") &&
    Number.isFinite(r.plannedSeconds) &&
    Number.isFinite(r.elapsed)
  );
};

/**
 * The tab whose clock runs holds a lock, which the browser lets go of when the tab is
 * gone. So a second tab can tell a clock that was lost from one that is still running.
 */
let held = false;
let release: (() => void) | null = null;
const locks = () => (typeof navigator === "undefined" ? undefined : navigator.locks);
const hold = () => (held ? new Promise<void>((done) => (release = done)) : undefined);

export function keepClock(record: ClockRecord) {
  if (typeof localStorage === "undefined") return;
  writeJson(KEY, record);
  if (held) return;
  held = true;
  void locks()?.request(KEY, hold);
}

/** The clock is finished or discarded. Another tab's record stays. */
export function dropClock(startedAt: string | null) {
  held = false;
  release?.();
  release = null;
  if (typeof localStorage === "undefined") return;
  if (readJson<ClockRecord | null>(KEY, null, isRecord)?.startedAt === startedAt) writeJson(KEY, null);
}

/** Hands over the clock that was running when the app went away, if there is one. */
export function recoverClock(restore: (record: ClockRecord) => void) {
  if (typeof localStorage === "undefined") return;
  const record = readJson<ClockRecord | null>(KEY, null, isRecord);
  if (!record || record.elapsed < 1) return;
  const take = () => {
    held = true;
    restore(record);
  };
  const l = locks();
  if (!l) return take();
  void l.request(KEY, { ifAvailable: true }, (lock) => {
    if (!lock) return;
    take();
    return hold();
  });
}
