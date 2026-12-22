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

it("a new project never gets red by itself", () => {
  const given = Array.from({ length: 30 }, (_, i) => nextSubjectColor(i));
  expect(given).not.toContain("#ef4444");
  expect(new Set(given.slice(0, 9)).size).toBe(9);
});
