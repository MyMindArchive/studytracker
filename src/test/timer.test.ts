import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { SqlJsDriver } from "../db/sqljs";
import { migrate } from "../db/migrations";
import { loadSettings, sanitizeSettings } from "../db/repo";
import { nextSubjectColor } from "../types";
import { notify } from "../platform";
import { useApp } from "../store/app";
import { COUNTUP_MAX_SECONDS, useTimer } from "../store/timer";

vi.mock("../platform", async (original) => ({ ...(await original<object>()), notify: vi.fn(), playChime: vi.fn(), stopChime: vi.fn() }));

const timer = () => useTimer.getState();
const MINUTE = 60_000;
const goals = () => vi.mocked(notify).mock.calls.filter(([title]) => title === "Goal reached").length;

describe("counting up to a goal", () => {
  beforeEach(async () => {
    // SQLite first, the way Node loads it; then the little of a page that the store touches
    await SqlJsDriver.openMemory();
    vi.stubGlobal("document", { documentElement: { classList: { toggle() {} }, dataset: {} } });
    vi.stubGlobal("window", { matchMedia: () => ({ matches: false, addEventListener() {} }) });
    const db = await SqlJsDriver.openMemory();
    await migrate(db);
    useApp.setState({ db, toasts: [], phase: "ready" });
    await useApp.getState().reload();
    vi.mocked(notify).mockClear();
    await useApp.getState().updateSetting("countup_goal_hours", 1);
    useTimer.setState({ mode: "countup", nodeId: null, phase: "idle", tagPrompt: null });
    vi.useFakeTimers();
    timer().start();
  });
  afterEach(() => {
    vi.useRealTimers();
    vi.unstubAllGlobals();
    useTimer.setState({ phase: "idle", mode: "single" });
  });

  it("rings once at the goal and keeps running", () => {
    vi.advanceTimersByTime(59 * MINUTE);
    expect(goals()).toBe(0);
    vi.advanceTimersByTime(2 * MINUTE);
    expect(goals()).toBe(1);
    vi.advanceTimersByTime(60 * MINUTE);
    expect(goals()).toBe(1);
    expect(timer().phase).toBe("running");
    expect(timer().elapsed()).toBeCloseTo(121 * 60, 0);
  });

  it("beats once a second, on the change of the digits", () => {
    vi.advanceTimersByTime(1500);
    const seen: number[] = [];
    const stop = useTimer.subscribe(() => seen.push(Math.round(timer().shown())));
    vi.advanceTimersByTime(20_000);
    stop();
    // every second of the twenty once, none twice
    expect(new Set(seen).size).toBe(20);
    expect(seen.length).toBeLessThanOrEqual(22);
  });

  it("does not count a pause, and rings again only for a goal further on", async () => {
    vi.advanceTimersByTime(50 * MINUTE);
    timer().pause();
    vi.advanceTimersByTime(60 * MINUTE);
    timer().resume();
    vi.advanceTimersByTime(9 * MINUTE);
    expect(goals()).toBe(0);
    vi.advanceTimersByTime(2 * MINUTE);
    expect(goals()).toBe(1);
    // lowered below what is counted: already past it, so nothing to ring for
    await useApp.getState().updateSetting("countup_goal_hours", 0.5);
    vi.advanceTimersByTime(MINUTE);
    expect(goals()).toBe(1);
    await useApp.getState().updateSetting("countup_goal_hours", 1.5);
    vi.advanceTimersByTime(30 * MINUTE);
    expect(goals()).toBe(2);
  });

  it("logs all the time counted, past the goal too", async () => {
    vi.advanceTimersByTime(90 * MINUTE);
    timer().finish();
    vi.useRealTimers();
    await vi.waitFor(() => expect(useApp.getState().sessions).toMatchObject([{ actual_seconds: 5400, ended_reason: "completed" }]));
  });

  it("is finished once the goal is behind it, until the next session starts", () => {
    vi.advanceTimersByTime(30 * MINUTE);
    timer().finish();
    // half of the goal: the picture stays there until the next session, and does not go back to an empty one
    expect(timer()).toMatchObject({ phase: "idle", finished: false, reached: 0.5 });
    timer().start();
    expect(timer().reached).toBe(0);
    vi.advanceTimersByTime(61 * MINUTE);
    timer().finish();
    expect(timer()).toMatchObject({ phase: "idle", finished: true });
    useTimer.setState({ mode: "single", singleMinutes: 25 });
    timer().start();
    expect(timer().finished).toBe(false);
    vi.advanceTimersByTime(26 * MINUTE);
    expect(timer()).toMatchObject({ phase: "running", blockKind: "break", finished: true });
    vi.advanceTimersByTime(5 * MINUTE);
    expect(timer()).toMatchObject({ phase: "idle", finished: true });
    timer().start();
    vi.advanceTimersByTime(5 * MINUTE);
    timer().requestAbort();
    timer().confirmAbort(true);
    expect(timer().finished).toBe(false);
  });

  it("rests five minutes after a single countdown, with the end of it still up, and logs no break", async () => {
    timer().confirmAbort(false);
    const store = new Map<string, string>();
    vi.stubGlobal("localStorage", { getItem: (k: string) => store.get(k) ?? null, setItem: (k: string, v: string) => store.set(k, v) });
    useTimer.setState({ mode: "single", singleMinutes: 25 });
    const inBreak = { phase: "running", blockKind: "break", plannedSeconds: 300, finished: true };
    const run = () => {
      timer().start();
      vi.advanceTimersByTime(25 * MINUTE + 100);
      expect(timer()).toMatchObject(inBreak);
    };
    run();
    // a crash in the break has nothing to bring back
    vi.advanceTimersByTime(MINUTE);
    expect(store.get("studytracker.clock")).toBe("null");
    // End keeps the picture, Skip goes straight on, and so does Start on another task
    timer().requestAbort();
    expect(timer()).toMatchObject({ phase: "idle", finished: true, abortPrompt: false });
    run();
    timer().skipBreak();
    expect(timer()).toMatchObject({ phase: "running", blockKind: "work", plannedSeconds: 1500, finished: false });
    vi.advanceTimersByTime(25 * MINUTE + 100);
    timer().startFor("another");
    expect(timer()).toMatchObject({ blockKind: "work", nodeId: "another", finished: false });
    timer().requestAbort();
    timer().confirmAbort(false);
    // and with no minutes there is no break
    await useApp.getState().updateSetting("single_break_minutes", 0);
    timer().start();
    vi.advanceTimersByTime(25 * MINUTE + 100);
    expect(timer()).toMatchObject({ phase: "idle", finished: true });
    vi.useRealTimers();
    await vi.waitFor(() => expect(useApp.getState().sessions.filter((s) => s.ended_reason === "completed").map((s) => s.actual_seconds)).toEqual([1500, 1500, 1500, 1500]));
  });

  it("never takes back what is built when minutes are added", () => {
    timer().confirmAbort(false);
    useTimer.setState({ mode: "single", singleMinutes: 25 });
    timer().start();
    vi.advanceTimersByTime(20 * MINUTE);
    expect(timer().done()).toBeCloseTo(0.8, 2);
    timer().extend(10);
    expect(timer().done()).toBeCloseTo(0.8, 2);
    vi.advanceTimersByTime(5 * MINUTE);
    expect(timer().done()).toBeCloseTo(0.8 + 0.2 / 3, 2);
    timer().extend(5);
    expect(timer().done()).toBeCloseTo(0.8 + 0.2 / 3, 2);
    vi.advanceTimersByTime(14.99 * MINUTE);
    expect(timer().done()).toBeGreaterThan(0.99);
    timer().requestAbort();
    timer().confirmAbort(false);
    timer().start();
    expect(timer().done()).toBeLessThan(0.01);
  });

  it("goes on after \"Keep going\", but only if it was running", () => {
    vi.advanceTimersByTime(10 * MINUTE);
    timer().requestAbort();
    expect(timer().phase).toBe("paused");
    timer().cancelAbort();
    expect(timer().phase).toBe("running");
    timer().pause();
    timer().requestAbort();
    timer().cancelAbort();
    expect(timer().phase).toBe("paused");
    expect(timer().elapsed()).toBeCloseTo(600, 0);
  });

  it("comes back paused after a crash with all but the last seconds, and is gone once finished", () => {
    const store = new Map<string, string>();
    vi.stubGlobal("localStorage", { getItem: (k: string) => store.get(k) ?? null, setItem: (k: string, v: string) => store.set(k, v) });
    vi.advanceTimersByTime(80 * MINUTE + 5_000);
    // the page is gone without a word: what is left is what was noted
    const noted = new Map(store);
    timer().finish();
    expect(store.get("studytracker.clock")).toBe("null");
    timer().recover();
    expect(timer().phase).toBe("idle");

    for (const [k, v] of noted) store.set(k, v);
    timer().recover();
    expect(timer()).toMatchObject({ phase: "paused", mode: "countup", nodeId: null });
    expect(timer().elapsed()).toBeGreaterThan(80 * 60 - 1);
    vi.advanceTimersByTime(60 * MINUTE);
    timer().resume();
    vi.advanceTimersByTime(MINUTE);
    expect(timer().elapsed()).toBeLessThan(82 * 60);
  });

  it("ignores a note it cannot read", () => {
    timer().finish();
    for (const bad of ["{", "{}", '{"startedAt":"x","mode":"countup","nodeId":null,"plannedSeconds":1,"elapsed":9}']) {
      vi.stubGlobal("localStorage", { getItem: () => bad, setItem() {} });
      timer().recover();
      expect(timer().phase).toBe("idle");
    }
  });

  it("starts in the mode it was last set to, and in count up the first time", async () => {
    vi.useRealTimers();
    timer().finish();
    expect((await loadSettings(useApp.getState().db!)).timer_mode).toBe("countup");
    timer().setMode("cycle");
    await vi.waitFor(() => expect(useApp.getState().settings.timer_mode).toBe("cycle"));
    useTimer.setState({ mode: "single" });
    timer().loadDefaults();
    expect(timer().mode).toBe("cycle");
    expect(sanitizeSettings({ timer_mode: "sideways" }).timer_mode).toBe("countup");
  });

  it("remembers the goal and keeps it between a quarter hour and the cap", async () => {
    vi.useRealTimers();
    await useApp.getState().updateSetting("countup_goal_hours", 3.5);
    expect((await loadSettings(useApp.getState().db!)).countup_goal_hours).toBe(3.5);
    expect([-1, "x", null, 99].map((v) => sanitizeSettings({ countup_goal_hours: v }).countup_goal_hours)).toEqual([2, 2, 2, COUNTUP_MAX_SECONDS / 3600]);
  });
});

describe("the task on an idle timer", () => {
  let first: string, second: string;
  beforeEach(async () => {
    await SqlJsDriver.openMemory();
    vi.stubGlobal("document", { documentElement: { classList: { toggle() {} }, dataset: {} } });
    vi.stubGlobal("window", { matchMedia: () => ({ matches: false, addEventListener() {} }) });
    const db = await SqlJsDriver.openMemory();
    await migrate(db);
    useApp.setState({ db, toasts: [], phase: "ready" });
    await useApp.getState().reload();
    const project = await useApp.getState().addSubject("Econometrics");
    [second, first] = [(await useApp.getState().addChild(project.id, "later")).id, (await useApp.getState().addChild(project.id, "soon")).id];
    await useApp.getState().patchNode(second, { deadline: "2999-01-02" });
    await useApp.getState().patchNode(first, { deadline: "2999-01-01" });
    useTimer.setState({ mode: "single", nodeId: null, untagged: false, phase: "idle" });
  });
  afterEach(() => {
    vi.unstubAllGlobals();
    useTimer.setState({ nodeId: null, untagged: false, phase: "idle" });
  });

  it("is the first of the Focus order until another is picked", () => {
    timer().suggestTask();
    expect(timer().nodeId).toBe(first);
    timer().setNode(second);
    timer().suggestTask();
    expect(timer().nodeId).toBe(second);
  });

  it("is a task to sit down to, not the group it is in, and makes room once it is finished", async () => {
    const app = useApp.getState;
    const a = (await app().addChild(first)).id;
    const b = (await app().addChild(first)).id;
    timer().suggestTask();
    expect(timer().nodeId).toBe(a);
    await app().setPct(a, 50);
    timer().suggestTask();
    expect(timer().nodeId).toBe(a);
    await app().setPct(a, 100);
    timer().suggestTask();
    expect(timer().nodeId).toBe(b);
  });

  it("stays untagged when that was picked by hand", () => {
    timer().setNode(null);
    timer().suggestTask();
    expect(timer().nodeId).toBeNull();
  });

  it("is replaced once it is deleted, and never while the clock runs", async () => {
    timer().setNode(first);
    await useApp.getState().deleteNode(first);
    useTimer.setState({ phase: "running" });
    timer().suggestTask();
    expect(timer().nodeId).toBe(first);
    useTimer.setState({ phase: "idle" });
    timer().suggestTask();
    expect(timer().nodeId).toBe(second);
  });
});

it("a new project never gets red by itself, and ten in a row all look different", () => {
  const given = Array.from({ length: 30 }, (_, i) => nextSubjectColor(i));
  expect(given).not.toContain("#ef4444");
  expect(new Set(given.slice(0, 10)).size).toBe(10);
});
