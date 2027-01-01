import { create } from "zustand";
import type { CycleDefaults, Session, TimerMode } from "../types";
import { DEFAULT_SETTINGS } from "../types";
import { upNext } from "../lib/focus";
import { firstTask } from "../lib/forecast";
import { uid } from "../lib/ids";
import { fmtSpan } from "../lib/time";
import { notify, playChime, stopChime } from "../platform";
import { useApp } from "./app";
import { dropClock, keepClock, recoverClock } from "./clockRecord";

export type BlockKind = "work" | "break" | "longbreak";
export type Phase = "idle" | "running" | "paused";

type PendingSession = Omit<Session, "id" | "tz_offset">;

export const TIMER_MODES: { id: TimerMode; label: string }[] = [
  { id: "countup", label: "Count up" },
  { id: "single", label: "Single" },
  { id: "cycle", label: "Cycle" },
];

/**
 * A count-up runs open-ended, but not forever: a stopwatch left running
 * overnight would otherwise log a day of study nobody did. At this cap it
 * stops by itself and logs what it counted. The goal
 * (settings.countup_goal_hours) is softer: it rings once and the clock goes on.
 */
export const COUNTUP_MAX_SECONDS = 12 * 3600;
/** How often a running clock is noted down, so that a crash costs no more than this. */
const NOTE_EVERY_MS = 10_000;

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
  /** minutes were added to this block: how far its picture was then, and the seconds that were left after it */
  added: { share: number; left: number } | null;
  blockStartedAt: string | null;
  /** seconds accumulated in previous run segments of this block */
  elapsedBefore: number;
  runningSince: number | null;

  cycleId: string | null;
  round: number;
  askedTagThisRun: boolean;
  /** the last run went all the way, and no other has begun since, a break after it included: the timer's picture shows what came of it */
  finished: boolean;
  /** how far a count-up was, 0 to 1, that was ended before its goal: the picture stays there until the next session begins */
  reached: number;

  abortPrompt: boolean;
  /** the clock was running when the abort was asked for, so "Keep going" has to start it again */
  resumeAfterPrompt: boolean;
  /** a session already saved to the inbox, waiting for "which task was that?" */
  tagPrompt: Session | null;
  /** the session is being written, and the question about its task comes as soon as it is */
  tagSoon: boolean;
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
  /** bring back, paused, a clock that was running when the app went away */
  recover(): void;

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
  /** how far the work of this block is, 0 to 1. More minutes make it slower from here on, and never take back what is done */
  done(): number;
}

/** The break after a single countdown: the session is saved, so whatever comes next may cut it short. */
const resting = (s: Pick<TimerState, "mode" | "blockKind">) => s.mode === "single" && s.blockKind !== "work";

let beat: ReturnType<typeof setTimeout> | null = null;

export const useTimer = create<TimerState>((set, get) => {
  const clearTicker = () => {
    if (beat) clearTimeout(beat);
    beat = null;
  };

  /** Cycles are left out: a round is short, and half a cycle cannot be picked up again. So are breaks: there is nothing to log. */
  const noteClock = () => {
    const s = get();
    if (s.phase === "idle" || s.mode === "cycle" || s.blockKind !== "work" || s.blockStartedAt === null) return;
    keepClock({ startedAt: s.blockStartedAt, mode: s.mode, nodeId: s.nodeId, plannedSeconds: s.plannedSeconds, elapsed: s.elapsed() });
  };

  /**
   * Milliseconds until the digits change, or until the block is over. The clock beats once a second, right on the change:
   * four times a second drew the same picture three times for nothing. The digits are rounded, so they change on the half.
   */
  const nextBeat = () => {
    const s = get();
    const toEnd = (s.endsAt ?? Infinity) - Date.now();
    const shown = s.shown();
    const toChange = s.mode === "countup" ? Math.floor(shown + 0.5) + 0.5 - shown : shown - (Math.ceil(shown - 0.5) - 0.5);
    return Math.max(20, Math.min(toEnd, toChange * 1000 + 5));
  };

  const startTicker = () => {
    clearTicker();
    noteClock();
    let noted = Date.now();
    let before = get().elapsed();
    const tick = () => {
      beat = setTimeout(tick, nextBeat());
      const s = get();
      if (s.phase !== "running" || s.endsAt === null) return;
      if (Date.now() >= s.endsAt) return completeBlock();
      set({ tick: s.tick + 1 });
      if (Date.now() - noted >= NOTE_EVERY_MS) {
        noteClock();
        noted = Date.now();
      }
      if (s.mode !== "countup") return;
      const now = s.elapsed();
      const hours = useApp.getState().settings.countup_goal_hours;
      if (before < hours * 3600 && now >= hours * 3600) alertUser("Goal reached", `${hours} h counted. The clock keeps running.`);
      before = now;
    };
    beat = setTimeout(tick, nextBeat());
  };

  /**
   * Ask how far the task is once its session is saved. Pace, finish dates and
   * every roll-up read the percent, and the end of a session is the moment you
   * know it. Mid-cycle the question waits until the run is over.
   */
  let heldCheckIn: Session | null = null;
  const askHowFar = (saved: Session) => {
    if (saved.node_id === null || saved.actual_seconds < 1) return;
    const s = get();
    if (s.phase === "idle" || resting(s)) set({ checkIn: saved });
    else if (s.mode === "cycle") heldCheckIn = saved;
  };

  const beginBlock = (kind: BlockKind, seconds: number, finished = false) => {
    const now = Date.now();
    set({
      phase: "running",
      blockKind: kind,
      plannedSeconds: seconds,
      endsAt: now + seconds * 1000,
      remainingAtPause: 0,
      added: null,
      blockStartedAt: new Date(now).toISOString(),
      elapsedBefore: 0,
      runningSince: now,
      finished,
      reached: 0,
    });
    startTicker();
  };

  /**
   * The time is written before anything is asked about it. A question can stay
   * open for hours, and closing the page must not cost a finished session.
   */
  const finishSession = (session: PendingSession) => {
    const askTask = session.node_id === null && !get().askedTagThisRun;
    if (askTask) set({ askedTagThisRun: true, tagSoon: true });
    useApp
      .getState()
      .logSession(session)
      .then((saved) => (askTask ? set({ tagPrompt: saved, tagSoon: false }) : askHowFar(saved)))
      .catch((e) => {
        set({ tagSoon: false });
        useApp.getState().toast(`Failed to save session: ${e}`);
      });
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
    } else {
      app.toast(`${title} · ${body}`);
    }
    notify(title, body);
  };

  const goIdle = (finished = false, reached = 0) => {
    clearTicker();
    dropClock(get().blockStartedAt);
    set({ phase: "idle", endsAt: null, runningSince: null, elapsedBefore: 0, remainingAtPause: 0, blockStartedAt: null, cycleId: null, round: 0, blockKind: "work", finished, reached });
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
        goIdle(true);
        return;
      }
      if (s.mode === "single") {
        const rest = useApp.getState().settings.single_break_minutes;
        alertUser("Session complete", `${Math.round(s.plannedSeconds / 60)} minutes logged.${rest > 0 ? ` Break: ${rest} min` : ""}`);
        if (rest <= 0) return goIdle(true);
        dropClock(s.blockStartedAt);
        beginBlock("break", rest * 60, true);
        return;
      }
      // cycle: break or finish
      if (s.round >= s.cycle.rounds) {
        alertUser("Cycle complete", `${s.cycle.rounds} rounds done.`);
        goIdle(true);
        return;
      }
      const isLong = s.cycle.longBreakEvery > 0 && s.round % s.cycle.longBreakEvery === 0;
      const mins = isLong ? s.cycle.longBreakMinutes : s.cycle.breakMinutes;
      alertUser("Work block done", isLong ? `Long break: ${mins} min` : `Break: ${mins} min`);
      beginBlock(isLong ? "longbreak" : "break", Math.max(1, Math.round(mins * 60)));
      return;
    }
    if (s.mode === "single") {
      alertUser("Break over", "Ready for the next session.");
      goIdle(true);
      return;
    }
    // break finished -> next work round
    alertUser("Break over", `Round ${s.round + 1} of ${s.cycle.rounds}`);
    set({ round: s.round + 1 });
    beginBlock("work", Math.max(1, Math.round(s.cycle.workMinutes * 60)));
  };

  return {
    mode: DEFAULT_SETTINGS.timer_mode,
    singleMinutes: 25,
    cycle: DEFAULT_SETTINGS.cycle_defaults,
    nodeId: null,
    untagged: false,
    phase: "idle",
    blockKind: "work",
    plannedSeconds: 25 * 60,
    endsAt: null,
    remainingAtPause: 0,
    added: null,
    blockStartedAt: null,
    elapsedBefore: 0,
    runningSince: null,
    cycleId: null,
    round: 0,
    askedTagThisRun: false,
    finished: false,
    reached: 0,
    abortPrompt: false,
    resumeAfterPrompt: false,
    tagPrompt: null,
    tagSoon: false,
    checkIn: null,
    tick: 0,
    alarmPlaying: false,

    setMode(mode) {
      if (get().phase !== "idle" || get().mode === mode) return;
      set({ mode });
      const app = useApp.getState();
      if (app.db) app.updateSetting("timer_mode", mode).catch((e) => app.toast(`Could not remember the timer mode: ${e}`));
    },
    setSingleMinutes: (m) => set({ singleMinutes: Math.max(1, Math.min(600, Math.round(m))) }),
    setCycle: (c) => set((s) => ({ cycle: { ...s.cycle, ...c } })),
    setNode(nodeId) {
      set({ nodeId, untagged: nodeId === null });
      noteClock();
    },
    suggestTask() {
      const s = get();
      const { nodes, rollup, settings, forecast } = useApp.getState();
      // what is finished makes room for the next one
      if (s.phase !== "idle" || s.untagged || (s.nodeId !== null && (rollup.get(s.nodeId)?.pct ?? 100) < 100)) return;
      const [first] = upNext({ nodes, rollup, dailyTargetHours: settings.daily_target_hours, today: new Date(), forecast }, 1);
      // the task to sit down to, not the group it is in: hours on a group say little about what is in it
      set({ nodeId: first ? (firstTask(first.node.id, nodes, forecast)?.id ?? first.node.id) : null });
    },
    loadDefaults() {
      const st = useApp.getState().settings;
      set({ cycle: st.cycle_defaults, singleMinutes: st.timer_presets[0] ?? 25 });
      if (get().phase === "idle") set({ mode: st.timer_mode });
    },

    recover() {
      recoverClock((r) => {
        if (get().phase !== "idle") return;
        const app = useApp.getState();
        const known = app.nodes.some((n) => n.id === r.nodeId);
        set({
          mode: r.mode,
          nodeId: known ? r.nodeId : null,
          untagged: !known,
          phase: "paused",
          blockKind: "work",
          plannedSeconds: r.plannedSeconds,
          blockStartedAt: r.startedAt,
          elapsedBefore: r.elapsed,
          remainingAtPause: Math.max(0, r.plannedSeconds - r.elapsed),
          added: null,
          endsAt: null,
          runningSince: null,
          askedTagThisRun: false,
        });
        app.setView("timer");
        app.toast(`Your timer is back at ${fmtSpan(r.elapsed)}, paused. It stopped counting when the app closed.`, undefined, 12_000);
      });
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
      if (s.phase === "idle" || resting(s)) {
        if (s.phase !== "idle") goIdle(true);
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
      noteClock();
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
      set({ added: { share: s.done(), left: s.remaining() + add } });
      if (s.phase === "running" && s.endsAt !== null) set({ endsAt: s.endsAt + add * 1000, plannedSeconds: s.plannedSeconds + add });
      else set({ remainingAtPause: s.remainingAtPause + add, plannedSeconds: s.plannedSeconds + add });
    },

    requestAbort() {
      const s = get();
      stopAlarm();
      if (s.phase === "idle") return;
      if (s.blockKind !== "work") {
        // aborting a break just ends the cycle, or the rest after a countdown; nothing to credit
        goIdle(s.finished);
        return;
      }
      if (s.phase === "running") get().pause();
      set({ abortPrompt: true, resumeAfterPrompt: s.phase === "running" });
    },
    cancelAbort() {
      const again = get().abortPrompt && get().resumeAfterPrompt;
      set({ abortPrompt: false, resumeAfterPrompt: false });
      if (again) get().resume();
    },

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
      if (s.mode === "single") {
        goIdle(true);
        return get().start();
      }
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
      const share = counted / (useApp.getState().settings.countup_goal_hours * 3600);
      goIdle(share >= 1, Math.min(1, share));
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

    done() {
      const s = get();
      const { share, left } = s.added ?? { share: 0, left: s.plannedSeconds };
      return Math.min(1, Math.max(0, 1 - (1 - share) * (s.remaining() / Math.max(1, left))));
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
    const s = useTimer.getState();
    if (s.phase !== "idle" && !resting(s)) e.preventDefault();
  });
}
