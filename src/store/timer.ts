import { create } from "zustand";
import type { CycleDefaults, Session } from "../types";
import { DEFAULT_SETTINGS } from "../types";
import { upNext } from "../lib/focus";
import { uid } from "../lib/ids";
import { notify, playChime, stopChime } from "../platform";
import { useApp } from "./app";

export type BlockKind = "work" | "break" | "longbreak";
export type Phase = "idle" | "running" | "paused";

type PendingSession = Omit<Session, "id" | "tz_offset">;

export type TimerMode = "single" | "cycle" | "countup";
export const TIMER_MODES: { id: TimerMode; label: string }[] = [
  { id: "single", label: "Single" },
  { id: "cycle", label: "Cycle" },
  { id: "countup", label: "Count up" },
];

/**
 * A count-up runs open-ended, but not forever: a stopwatch left running
 * overnight would otherwise log a day of study nobody did. At this cap it
 * stops by itself and logs what it counted. The goal
 * (settings.countup_goal_hours) is softer: it rings once and the clock goes on.
 */
export const COUNTUP_MAX_SECONDS = 12 * 3600;

interface TimerState {
  mode: TimerMode;
  singleMinutes: number;
  cycle: CycleDefaults;
  nodeId: string | null;
  /** "Untagged" was picked by hand, so no task is suggested over it */
  untagged: boolean;

  phase: Phase;
  blockKind: BlockKind;
  plannedSeconds: number;
  /** wall clock ms at which the current block ends (running only) */
  endsAt: number | null;
  remainingAtPause: number;
  blockStartedAt: string | null;
  /** seconds accumulated in previous run segments of this block */
  elapsedBefore: number;
  runningSince: number | null;

  cycleId: string | null;
  round: number;
  askedTagThisRun: boolean;

  abortPrompt: boolean;
  /** a session already saved to the inbox, waiting for "which task was that?" */
  tagPrompt: Session | null;
  /** the session just saved, waiting for "how far are you now?" */
  checkIn: Session | null;
  tick: number;
  /** the end-of-block bell is still sounding */
  alarmPlaying: boolean;

  setMode(m: TimerMode): void;
  setSingleMinutes(m: number): void;
  setCycle(c: Partial<CycleDefaults>): void;
  setNode(id: string | null): void;
  /** With no task on the idle timer, put the first one of the Focus order on it. */
  suggestTask(): void;
  loadDefaults(): void;

  start(): void;
  /** One click from a task to a running clock: tag it, start, show the timer. */
  startFor(nodeId: string): void;
  pause(): void;
  resume(): void;
  toggle(): void;
  extend(minutes: number): void;
  requestAbort(): void;
  cancelAbort(): void;
  confirmAbort(credit: boolean): void;
  skipBreak(): void;
  stopCycle(): void;
  /** count-up only: stop the clock and log the time counted so far */
  finish(): void;
  resolveTagPrompt(nodeId: string | null): void;
  closeCheckIn(): void;
  /** cut the end-of-block bell short */
  stopAlarm(): void;

  remaining(): number;
  elapsed(): number;
  /** seconds the clock face shows: time left, or time counted for a count-up */
  shown(): number;
}

let interval: ReturnType<typeof setInterval> | null = null;

export const useTimer = create<TimerState>((set, get) => {
  const clearTicker = () => {
    if (interval) clearInterval(interval);
    interval = null;
  };

  const startTicker = () => {
    clearTicker();
    let before = get().elapsed();
    interval = setInterval(() => {
      const s = get();
      if (s.phase !== "running" || s.endsAt === null) return;
      if (Date.now() >= s.endsAt) return completeBlock();
      set({ tick: s.tick + 1 });
      if (s.mode !== "countup") return;
      const now = s.elapsed();
      const hours = useApp.getState().settings.countup_goal_hours;
      if (before < hours * 3600 && now >= hours * 3600) alertUser("Goal reached", `${hours} h counted. The clock keeps running.`);
      before = now;
    }, 250);
  };

  /**
   * Ask how far the task is once its session is saved. Pace, finish dates and
   * every roll-up read the percent, and the end of a session is the moment you
   * know it. Mid-cycle the question waits until the run is over.
   */
  let heldCheckIn: Session | null = null;
  const askHowFar = (saved: Session) => {
    if (saved.node_id === null || saved.actual_seconds < 1) return;
    if (get().phase === "idle") set({ checkIn: saved });
    else if (get().mode === "cycle") heldCheckIn = saved;
  };

  const beginBlock = (kind: BlockKind, seconds: number) => {
    const now = Date.now();
    set({
      phase: "running",
      blockKind: kind,
      plannedSeconds: seconds,
      endsAt: now + seconds * 1000,
      remainingAtPause: 0,
      blockStartedAt: new Date(now).toISOString(),
      elapsedBefore: 0,
      runningSince: now,
    });
    startTicker();
  };

  /**
   * The time is written before anything is asked about it. A question can stay
   * open for hours, and closing the page must not cost a finished session.
   */
  const finishSession = (session: PendingSession) => {
    const askTask = session.node_id === null && !get().askedTagThisRun;
    if (askTask) set({ askedTagThisRun: true });
    useApp
      .getState()
      .logSession(session)
      .then((saved) => (askTask ? set({ tagPrompt: saved }) : askHowFar(saved)))
      .catch((e) => useApp.getState().toast(`Failed to save session: ${e}`));
  };

  const buildSession = (reason: Session["ended_reason"], actual: number): PendingSession => {
    const s = get();
    return {
      node_id: s.nodeId,
      cycle_id: s.mode === "cycle" ? s.cycleId : null,
      // The sessions table only knows single and cycle; a count-up is a single
      // block whose plan is whatever it turned out to be.
      mode: s.mode === "cycle" ? "cycle" : "single",
      planned_seconds: s.mode === "countup" ? Math.max(0, Math.round(actual)) : s.plannedSeconds,
      actual_seconds: Math.max(0, Math.round(actual)),
      started_at: s.blockStartedAt ?? new Date().toISOString(),
      ended_at: new Date().toISOString(),
      ended_reason: reason,
      note: null,
      source: "timer",
    };
  };

  /** Silence the bell and clear its toast, whether it ended by itself or was cut short. */
  let alarmToastId: string | null = null;
  const stopAlarm = () => {
    stopChime();
    if (get().alarmPlaying) set({ alarmPlaying: false });
    if (alarmToastId) {
      useApp.getState().dismissToast(alarmToastId);
      alarmToastId = null;
    }
  };

  const alertUser = (title: string, body: string) => {
    const app = useApp.getState();
    stopAlarm();
    if (app.settings.sound) {
      set({ alarmPlaying: true });
      playChime(app.settings.bell?.data, () => {
        // ended on its own: tidy up without touching a newer alarm's toast
        if (get().alarmPlaying) set({ alarmPlaying: false });
        if (alarmToastId) {
          app.dismissToast(alarmToastId);
          alarmToastId = null;
        }
      });
      // reachable from any view; the action also dismisses the toast
      alarmToastId = app.toast(`${title} · ${body}`, { label: "Stop sound", run: () => get().stopAlarm() }, 60_000);
    }
    notify(title, body);
  };

  const goIdle = () => {
    clearTicker();
    set({ phase: "idle", endsAt: null, runningSince: null, elapsedBefore: 0, remainingAtPause: 0, blockStartedAt: null, cycleId: null, round: 0, blockKind: "work" });
    if (heldCheckIn) set({ checkIn: heldCheckIn });
    heldCheckIn = null;
  };

  /** Called when the countdown reaches zero. */
  const completeBlock = () => {
    const s = get();
    clearTicker();
    if (s.blockKind === "work") {
      finishSession(buildSession("completed", s.plannedSeconds));
      if (s.mode === "countup") {
        alertUser("Count-up stopped", `Reached the ${COUNTUP_MAX_SECONDS / 3600} h limit; ${COUNTUP_MAX_SECONDS / 3600} h logged.`);
        goIdle();
        return;
      }
      if (s.mode === "single") {
        alertUser("Session complete", `${Math.round(s.plannedSeconds / 60)} minutes logged.`);
        goIdle();
        return;
      }
      // cycle: break or finish
      if (s.round >= s.cycle.rounds) {
        alertUser("Cycle complete", `${s.cycle.rounds} rounds done.`);
        goIdle();
        return;
      }
      const isLong = s.cycle.longBreakEvery > 0 && s.round % s.cycle.longBreakEvery === 0;
      const mins = isLong ? s.cycle.longBreakMinutes : s.cycle.breakMinutes;
      alertUser("Work block done", isLong ? `Long break: ${mins} min` : `Break: ${mins} min`);
      beginBlock(isLong ? "longbreak" : "break", Math.max(1, Math.round(mins * 60)));
      return;
    }
    // break finished -> next work round
    alertUser("Break over", `Round ${s.round + 1} of ${s.cycle.rounds}`);
    set({ round: s.round + 1 });
    beginBlock("work", Math.max(1, Math.round(s.cycle.workMinutes * 60)));
  };

  return {
    mode: "single",
    singleMinutes: 25,
    cycle: DEFAULT_SETTINGS.cycle_defaults,
    nodeId: null,
    untagged: false,
    phase: "idle",
    blockKind: "work",
    plannedSeconds: 25 * 60,
    endsAt: null,
    remainingAtPause: 0,
    blockStartedAt: null,
    elapsedBefore: 0,
    runningSince: null,
    cycleId: null,
    round: 0,
    askedTagThisRun: false,
    abortPrompt: false,
    tagPrompt: null,
    checkIn: null,
    tick: 0,
    alarmPlaying: false,

    setMode: (mode) => get().phase === "idle" && set({ mode }),
    setSingleMinutes: (m) => set({ singleMinutes: Math.max(1, Math.min(600, Math.round(m))) }),
    setCycle: (c) => set((s) => ({ cycle: { ...s.cycle, ...c } })),
    setNode: (nodeId) => set({ nodeId, untagged: nodeId === null }),
    suggestTask() {
      const s = get();
      const { nodes, rollup, settings } = useApp.getState();
      if (s.phase !== "idle" || s.untagged || nodes.some((n) => n.id === s.nodeId)) return;
      const [first] = upNext({ nodes, rollup, dailyTargetHours: settings.daily_target_hours, today: new Date() }, 1);
      set({ nodeId: first?.node.id ?? null });
    },
    loadDefaults() {
      const st = useApp.getState().settings;
      set({ cycle: st.cycle_defaults, singleMinutes: st.timer_presets[0] ?? 25 });
    },

    start() {
      const s = get();
      stopAlarm();
      if (s.phase !== "idle") return;
      set({ askedTagThisRun: false });
      if (s.mode === "countup") {
        // Runs as a countdown from the cap, so the ticker stops it at 12 h like any other block.
        beginBlock("work", COUNTUP_MAX_SECONDS);
      } else if (s.mode === "single") {
        beginBlock("work", s.singleMinutes * 60);
      } else {
        set({ cycleId: uid(), round: 1 });
        beginBlock("work", Math.max(1, Math.round(s.cycle.workMinutes * 60)));
      }
    },

    startFor(nodeId) {
      const s = get();
      const app = useApp.getState();
      if (s.phase === "idle") {
        set({ nodeId, untagged: false });
        get().start();
      } else if (s.nodeId !== nodeId) {
        // Moving the tag would hand the time already counted to another task.
        const on = app.nodes.find((n) => n.id === s.nodeId)?.name;
        app.toast(`The timer is already running${on ? ` on "${on}"` : ""}. Finish or abort it first.`);
      }
      app.setView("timer");
    },

    pause() {
      const s = get();
      stopAlarm();
      if (s.phase !== "running" || s.endsAt === null) return;
      clearTicker();
      const now = Date.now();
      set({
        phase: "paused",
        remainingAtPause: Math.max(0, (s.endsAt - now) / 1000),
        elapsedBefore: s.elapsedBefore + (s.runningSince ? (now - s.runningSince) / 1000 : 0),
        runningSince: null,
        endsAt: null,
      });
    },

    resume() {
      const s = get();
      stopAlarm();
      if (s.phase !== "paused") return;
      const now = Date.now();
      set({ phase: "running", endsAt: now + s.remainingAtPause * 1000, runningSince: now });
      startTicker();
    },

    toggle() {
      const p = get().phase;
      if (p === "idle") get().start();
      else if (p === "running") get().pause();
      else get().resume();
    },

    extend(minutes) {
      const s = get();
      if (s.phase === "idle" || s.mode === "countup") return;
      const add = minutes * 60;
      if (s.phase === "running" && s.endsAt !== null) set({ endsAt: s.endsAt + add * 1000, plannedSeconds: s.plannedSeconds + add });
      else set({ remainingAtPause: s.remainingAtPause + add, plannedSeconds: s.plannedSeconds + add });
    },

    requestAbort() {
      const s = get();
      stopAlarm();
      if (s.phase === "idle") return;
      if (s.blockKind !== "work") {
        // aborting a break just ends the cycle; nothing to credit
        goIdle();
        return;
      }
      if (s.phase === "running") get().pause();
      set({ abortPrompt: true });
    },
    cancelAbort: () => set({ abortPrompt: false }),

    confirmAbort(credit) {
      const s = get();
      set({ abortPrompt: false });
      const elapsed = s.elapsedBefore; // paused, so all elapsed is accumulated
      finishSession(buildSession(credit ? "aborted_credited" : "aborted_discarded", credit ? elapsed : 0));
      goIdle();
    },

    skipBreak() {
      const s = get();
      stopAlarm();
      if (s.blockKind === "work") return;
      clearTicker();
      set({ round: s.round + 1 });
      beginBlock("work", Math.max(1, Math.round(s.cycle.workMinutes * 60)));
    },

    stopCycle() {
      goIdle();
    },

    finish() {
      const s = get();
      stopAlarm();
      if (s.phase === "idle" || s.mode !== "countup") return;
      const counted = Math.min(COUNTUP_MAX_SECONDS, get().elapsed());
      clearTicker();
      // Nothing is written until now; under a second is a stray click, not a session.
      if (counted >= 1) finishSession(buildSession("completed", counted));
      goIdle();
    },

    resolveTagPrompt(nodeId) {
      const p = get().tagPrompt;
      if (!p) return;
      // closing the pop-up (Skip, Assign or Esc) also silences the bell
      stopAlarm();
      set({ tagPrompt: null });
      if (!nodeId) return;
      set({ nodeId });
      useApp
        .getState()
        .assignSessions([p.id], nodeId)
        .then(() => askHowFar({ ...p, node_id: nodeId }))
        .catch((e) => useApp.getState().toast(`Could not tag the session, it is in the inbox: ${e instanceof Error ? e.message : e}`));
    },

    closeCheckIn() {
      stopAlarm();
      set({ checkIn: null });
    },

    stopAlarm,

    remaining() {
      const s = get();
      if (s.phase === "running" && s.endsAt !== null) return Math.max(0, (s.endsAt - Date.now()) / 1000);
      if (s.phase === "paused") return s.remainingAtPause;
      if (s.mode === "countup") return COUNTUP_MAX_SECONDS;
      return s.mode === "single" ? s.singleMinutes * 60 : s.cycle.workMinutes * 60;
    },

    elapsed() {
      const s = get();
      if (s.phase === "running" && s.runningSince !== null) return s.elapsedBefore + (Date.now() - s.runningSince) / 1000;
      return s.elapsedBefore;
    },

    shown() {
      const s = get();
      return s.mode === "countup" ? Math.min(COUNTUP_MAX_SECONDS, s.elapsed()) : s.remaining();
    },
  };
});

if (typeof window !== "undefined") {
  // A running clock lives in this page only, so leaving it asks first.
  window.addEventListener("beforeunload", (e) => {
    if (useTimer.getState().phase !== "idle") e.preventDefault();
  });
}
