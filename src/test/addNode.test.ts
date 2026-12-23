import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { SqlJsDriver } from "../db/sqljs";
import { migrate } from "../db/migrations";
import * as repo from "../db/repo";
import { childrenOf } from "../lib/rollup";
import { useApp } from "../store/app";

const app = () => useApp.getState();
const names = (parent: string | null) => (childrenOf(app().nodes).get(parent) ?? []).map((n) => n.name);
const pct = (id: string) => app().rollup.get(id)?.pct;

describe("adding a task (N) and undoing it", () => {
  let project: string, first: string;

  beforeEach(async () => {
    const db = await SqlJsDriver.openMemory();
    await migrate(db);
    // The store paints the theme onto <html> after every reload; there is none here.
    vi.stubGlobal("window", { matchMedia: () => ({ matches: false, addEventListener: () => {} }) });
    vi.stubGlobal("document", { documentElement: { classList: { toggle: () => {} }, dataset: {} } });
    useApp.setState({ db, undoStack: [], toasts: [], selectedNodeId: null, expanded: new Set() });
    project = (await repo.createNode(db, { parent_id: null, name: "Finance" })).id;
    first = (await repo.createNode(db, { parent_id: project, name: "First", est_effort: 4 })).id;
    await repo.createNode(db, { parent_id: project, name: "Last", est_effort: 4 });
    await repo.setPct(db, first, 45);
    await app().reload();
  });

  afterEach(() => vi.unstubAllGlobals());

  it("goes right below a selected task and leaves its percent alone", async () => {
    await app().addNear(first, "New");
    expect(names(project)).toEqual(["First", "New", "Last"]);
    expect(pct(first)).toBe(45);
  });

  it("goes inside a selected project, and inside a group", async () => {
    await app().addNear(project, "New");
    expect(names(project)).toEqual(["First", "Last", "New"]);
    await app().addChild(first, "Part 1");
    await app().addNear(first, "Part 2");
    expect(names(first)).toEqual(["Part 1", "Part 2"]);
  });

  it("opens the branch above the new task and selects it", async () => {
    const n = await app().addNear(first, "New");
    expect(app().selectedNodeId).toBe(n.id);
    expect(app().expanded.has(project)).toBe(true);
  });

  it("says when a first child replaces the task's own percent, and undo brings it back", async () => {
    app().select(first);
    await app().addChild(first, "Part 1");
    expect(pct(first)).toBe(0);
    expect(app().toasts.some((t) => t.message.includes("45%"))).toBe(true);
    await app().undo();
    expect(names(first)).toEqual([]);
    expect(pct(first)).toBe(45);
    expect(app().selectedNodeId).toBe(first);
  });

  it("asks for the name of a new row, but only where it was not given and where there is a field for it", async () => {
    useApp.setState({ view: "tree", nameRequest: null });
    await app().addNear(first, "New");
    expect(app().nameRequest).toBeNull();
    for (const add of [() => app().addSubject(), () => app().addChild(project), () => app().addNear(first)]) {
      const n = await add();
      expect(app().nameRequest).toBe(n.id);
      app().nameRequestDone();
    }
    useApp.setState({ view: "focus" });
    await app().addChild(project);
    expect(app().nameRequest).toBeNull();
    useApp.setState({ view: "tree" });
  });

  it("can put an undone task back with the edits made to it", async () => {
    const n = await app().addNear(first, "New");
    await app().renameNode(n.id, "Read chapter 4");
    await app().undo();
    expect(names(project)).toEqual(["First", "Last"]);
    app().toasts.find((t) => t.action?.label === "Put back")!.action!.run();
    await new Promise((r) => setTimeout(r, 50));
    expect(names(project)).toEqual(["First", "Read chapter 4", "Last"]);
  });
});
