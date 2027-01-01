import { create } from "zustand";
import type { SqlDriver } from "../db/driver";
import { defaultStoragePath, openDatabase, rememberStoragePath, savedStoragePath } from "../db";
import { SqlJsDriver } from "../db/sqljs";
import * as repo from "../db/repo";
import type { ChecklistItem, DbNode, NodeStatus, PctHistory, Session, Settings, StatusHistory } from "../types";
import { DEFAULT_SETTINGS, nextSubjectColor } from "../types";
import { SKINS } from "../lib/skins";
import { nightSeasonOf, seasonOf } from "../lib/kyoto";
import { dayKey, iso } from "../lib/time";
import { keepEntries, keepSame } from "../lib/same";
import { childrenOf, computeRollup, rootTotals, type NodeRollup, type RootTotals } from "../lib/rollup";
import { forecast, isFilledIn, type NodeForecast } from "../lib/forecast";
import { writeMirror } from "../lib/mirror";
import { backupDatabase, dirname, isTauri } from "../platform";
import { buildWorkbook, workbookBytes } from "../lib/xlsx";
import { weeklySummary } from "../lib/stats";
import { saveBytes } from "../platform";
import type { ImportedNodeRow } from "../lib/csv";
import { backupCounts, backupFilename, backupJson, buildBackup as makeBackup, type BackupCounts, type BackupData, type BackupFile } from "../lib/backup";
import { uid } from "../lib/ids";
import { isTreeSortKey, type TreeSortKey } from "../lib/treeSort";

export type View = "tree" | "focus" | "timer" | "inbox" | "dashboard" | "settings";

export interface Toast {
  id: string;
  message: string;
  action?: { label: string; run: () => void };
  ttl: number;
}

/** `quiet`: the entry shows its own message, so undo() adds none. */
type UndoEntry = { label: string; run: () => Promise<void>; quiet?: boolean };

/**
 * v2 of the key: "priority" used to mean the computed effort-per-day score,
 * which is now called "urgency", and the name went to the priority you set by
 * hand. Reading the old key through that rename keeps whoever had it selected
 * on the sort they actually chose instead of silently swapping it for another.
 */
const TREE_SORT_KEY = "studytracker.tree_sort.v2";
const TREE_SORT_KEY_V1 = "studytracker.tree_sort";
function loadTreeSort(): TreeSortKey {
  try {
    const v = localStorage.getItem(TREE_SORT_KEY);
    if (isTreeSortKey(v)) return v;
    const old = localStorage.getItem(TREE_SORT_KEY_V1);
    if (old === "priority") return "urgency";
    return isTreeSortKey(old) ? old : "manual";
  } catch {
    return "manual";
  }
}

interface AppState {
  phase: "booting" | "pick-storage" | "ready" | "error";
  error: string | null;
  db: SqlDriver | null;
  dbPath: string;
  schemaVersion: number;

  nodes: DbNode[];
  sessions: Session[];
  history: PctHistory[];
  statusHistory: StatusHistory[];
  checklist: ChecklistItem[];
  /** done / total per node, for nodes that have a checklist */
  checklistStats: Map<string, { done: number; total: number }>;
  settings: Settings;
  rollup: Map<string, NodeRollup>;
  root: RootTotals;
  /** hours left per node, learned from the hours of finished work */
  forecast: Map<string, NodeForecast>;

  view: View;
  selectedNodeId: string | null;
  expanded: Set<string>;
  subjectFilter: string | null;
  /** tree ordering; every key but "manual" is applied per sibling group */
  treeSort: TreeSortKey;
  toasts: Toast[];
  undoStack: UndoEntry[];
  /** incremented to ask the tree to focus the percent editor of the selected row */
  editPctRequest: number;
  /** the row that was just added and still needs a name: it opens with its name ready to type over */
  nameRequest: string | null;
  nameRequestDone(): void;

  // lifecycle
  boot(): Promise<void>;
  chooseStorage(path: string): Promise<void>;
  reload(): Promise<void>;

  // navigation
  setView(v: View): void;
  select(id: string | null): void;
  toggleExpanded(id: string): void;
  expandAll(ids: string[]): void;
  setTreeSort(key: TreeSortKey): void;
  setSubjectFilter(id: string | null): void;
  requestEditPct(): void;

  // nodes
  addSubject(name?: string): Promise<DbNode>;
  addChild(parentId: string, name?: string): Promise<DbNode>;
  /** What N does: inside a project or group, right below a task. */
  addNear(id: string, name?: string): Promise<DbNode>;
  renameNode(id: string, name: string): Promise<void>;
  patchNode(id: string, patch: repo.NodePatch): Promise<void>;
  setPct(id: string, pct: number): Promise<void>;
  /** Say that the percent still holds: the hours since then brought it no further. */
  confirmPct(id: string): Promise<void>;
  /** flag a task as waiting on something, or clear the flag */
  setNodeStatus(id: string, status: NodeStatus | null, note?: string | null): Promise<void>;
  deleteNode(id: string): Promise<void>;
  duplicateNode(id: string): Promise<void>;
  moveNode(id: string, parentId: string | null, index: number): Promise<void>;

  // checklist (leaf tasks): items count equally and set the task's percent
  addChecklistItem(nodeId: string, label: string): Promise<void>;
  toggleChecklistItem(id: string): Promise<void>;
  renameChecklistItem(id: string, label: string): Promise<void>;
  deleteChecklistItem(id: string): Promise<void>;

  // sessions
  logSession(s: repo.SessionInput): Promise<Session>;
  /** Backfill several sessions at once (time worked before or outside the timer). */
  logSessions(list: repo.SessionInput[]): Promise<Session[]>;
  assignSessions(ids: string[], nodeId: string | null): Promise<void>;
  updateSessionNote(id: string, note: string | null): Promise<void>;
  deleteSession(id: string): Promise<void>;
  /** several at once, and one undo that brings them all back */
  deleteSessions(ids: string[]): Promise<void>;

  // settings
  updateSetting<K extends keyof Settings>(key: K, value: Settings[K]): Promise<void>;

  // export/import
  exportXlsx(): Promise<string | null>;
  importNodes(rows: ImportedNodeRow[]): Promise<{ created: number; updated: number }>;
  /** Everything in one JSON file, as it stands right now. */
  buildBackup(): Promise<BackupFile>;
  /** Save that file: native save dialog in the desktop app, download in the browser. */
  exportBackup(): Promise<string | null>;
  /** Replace everything with the contents of a backup. Not undoable. */
  restoreBackup(data: BackupData): Promise<BackupCounts>;

  // misc
  /** returns the toast id so the caller can dismiss it early */
  toast(message: string, action?: Toast["action"], ttl?: number): string;
  dismissToast(id: string): void;
  undo(): Promise<void>;
}

let mirrorTimer: ReturnType<typeof setTimeout> | null = null;
let backupTimer: ReturnType<typeof setInterval> | null = null;
/** the day of the last reload */
let loadedOn = "";

export const useApp = create<AppState>((set, get) => {
  const requireDb = (): SqlDriver => {
    const db = get().db;
    if (!db) throw new Error("Database not ready");
    return db;
  };

  const afterWrite = async () => {
    await get().reload();
    const { settings, dbPath, nodes, sessions, history, checklist, statusHistory } = get();
    if (settings.csv_mirror && isTauri() && dbPath) {
      if (mirrorTimer) clearTimeout(mirrorTimer);
      mirrorTimer = setTimeout(() => {
        writeMirror(dirname(dbPath), { nodes, sessions, history, checklist, statusHistory, rollupMode: settings.rollup_mode }).catch((e) => console.error("csv mirror failed", e));
      }, 300);
    }
  };

  const pushUndo = (entry: UndoEntry) => {
    const stack = [...get().undoStack, entry].slice(-20);
    set({ undoStack: stack });
  };

  /** Delete a subtree and hand back a one-shot function that puts it back. */
  const removeSubtree = async (id: string) => {
    const db = requireDb();
    const snap = await repo.snapshotSubtree(db, id);
    const sessionMap: Record<string, string> = {};
    for (const s of get().sessions) if (s.node_id && snap.nodes.some((n) => n.id === s.node_id)) sessionMap[s.id] = s.node_id;
    await repo.deleteNode(db, id);
    let restored = false;
    const restore = async () => {
      // Reachable from both the toast button and ⌘Z. Only a run that worked
      // counts: one that failed must stay possible, it holds the only copy.
      if (restored) return;
      await repo.restoreSubtree(db, snap, sessionMap);
      restored = true;
      await afterWrite();
    };
    return { snap, restore };
  };

  /** From here on a new task has no estimate until one is typed. Tasks from before keep their 1, and it is known for what it is. */
  const noteEstimates = async () => {
    if (get().settings.estimates_since) return;
    await repo.saveSetting(requireDb(), "estimates_since", iso(new Date()));
    await get().reload();
  };

  /** Where progress goes by the estimates, a task without one would not count at all. */
  const countsByEstimate = (parentId: string | null) => parentId !== null && get().rollup.get(parentId)?.mode === "effort";
  const firstEstimate = (parentId: string | null) => (countsByEstimate(parentId) ? 1 : null);

  /** Only the tree has a field for the name, so elsewhere there is nothing to open. */
  const askName = (node: DbNode) => {
    if (get().view === "tree") set({ nameRequest: node.id });
  };

  /**
   * Select a node that was just created, open the branch above it, and make it
   * undoable. Undo offers a way back, because renames and estimates typed into
   * the new node since are not on the undo stack themselves.
   */
  const afterAdd = async (node: DbNode) => {
    const previous = get().selectedNodeId;
    pushUndo({
      label: "added task",
      quiet: true,
      run: async () => {
        const current = get().nodes.find((n) => n.id === node.id);
        if (!current) return;
        const { restore } = await removeSubtree(node.id);
        await afterWrite();
        set((s) => ({ selectedNodeId: s.nodes.some((n) => n.id === previous) ? previous : null }));
        get().toast(`Removed "${current.name}"`, {
          label: "Put back",
          run: () => {
            restore().catch((e) => get().toast(`Could not put it back: ${e}`));
          },
        });
      },
    });
    await afterWrite();
    const byId = new Map(get().nodes.map((n) => [n.id, n]));
    const open = new Set(get().expanded);
    for (let p = node.parent_id; p; p = byId.get(p)?.parent_id ?? null) open.add(p);
    set({ selectedNodeId: node.id, expanded: open });
  };

  return {
    phase: "booting",
    error: null,
    db: null,
    dbPath: "",
    schemaVersion: 0,
    nodes: [],
    sessions: [],
    history: [],
    statusHistory: [],
    checklist: [],
    checklistStats: new Map(),
    settings: DEFAULT_SETTINGS,
    rollup: new Map(),
    root: { pct: 0, estHours: null, remainingHours: null, subjectCount: 0 },
    forecast: new Map(),
    view: "tree",
    selectedNodeId: null,
    expanded: new Set(),
    subjectFilter: null,
    treeSort: loadTreeSort(),
    toasts: [],
    undoStack: [],
    editPctRequest: 0,
    nameRequest: null,
    nameRequestDone: () => set({ nameRequest: null }),

    async boot() {
      try {
        if (isTauri()) {
          const saved = savedStoragePath();
          if (!saved) {
            set({ phase: "pick-storage" });
            return;
          }
          await get().chooseStorage(saved);
        } else {
          await get().chooseStorage("");
        }
      } catch (e) {
        set({ phase: "error", error: String(e) });
      }
    },

    async chooseStorage(path: string) {
      try {
        const target = path || (isTauri() ? await defaultStoragePath() : "");
        const opened = await openDatabase(target);
        if (isTauri()) rememberStoragePath(target);
        // Switching folders in one page life: drop the old handle and its backup timer.
        const previous = get().db;
        if (previous && previous !== opened.db) await previous.close().catch(() => {});
        if (backupTimer) clearInterval(backupTimer);
        backupTimer = null;
        if (opened.db instanceof SqlJsDriver) {
          opened.db.onPersistError = (e) => get().toast(`Could not save to browser storage: ${e instanceof Error ? e.message : String(e)}`, undefined, 10000);
          opened.db.onChangedElsewhere = (lost) => {
            get()
              .reload()
              .catch((e) => console.error("reload failed", e));
            if (lost) get().toast("StudyTracker is open in another tab, and your last change here no longer fits what was changed there. Please check it.", undefined, 12000);
          };
        }
        // An undo step holds rows of the database it was made in.
        set({ db: opened.db, dbPath: opened.path, schemaVersion: opened.schemaVersion, undoStack: [] });
        await get().reload();
        await noteEstimates();
        if (get().settings.storage_path !== opened.path) await repo.saveSetting(opened.db, "storage_path", opened.path);
        // Browsers may clear a site's storage when space runs short, unless asked not to.
        if (!isTauri() && get().nodes.length) navigator.storage?.persist?.().catch(() => {});
        // expand subjects by default
        set((s) => ({ expanded: new Set(s.nodes.filter((n) => n.parent_id === null).map((n) => n.id)), phase: "ready" }));
        applyTheme(get().settings);
        // Daily backup, keep 7. Re-check hourly for long-running sessions.
        const runBackup = () =>
          backupDatabase(opened.path, 7)
            .then((p) => p && console.info("backup written", p))
            .catch((e) => console.warn("backup failed", e));
        if (isTauri()) {
          runBackup();
          backupTimer = setInterval(runBackup, 60 * 60 * 1000);
        }
      } catch (e) {
        set({ phase: "error", error: String(e) });
      }
    },

    async reload() {
      const db = requireDb();
      const [readNodes, readSessions, readHistory, settings, readChecklist, readStatus] = await Promise.all([
        repo.listNodes(db),
        repo.listSessions(db),
        repo.listPctHistory(db),
        repo.loadSettings(db),
        repo.listChecklist(db),
        repo.listStatusHistory(db),
      ]);
      // What is the same as before stays the same object, but not over midnight: "today" and "this week" are worked out from it.
      const today = dayKey(new Date());
      const keep = <T extends { id: string }>(before: T[], after: T[]) => (loadedOn === today ? keepSame(before, after) : after);
      const was = get();
      const nodes = keep(was.nodes, readNodes);
      const sessions = keep(was.sessions, readSessions);
      const history = keep(was.history, readHistory);
      const checklist = keep(was.checklist, readChecklist);
      const statusHistory = keep(was.statusHistory, readStatus);
      loadedOn = today;
      const rollup = keepEntries(was.rollup, computeRollup(nodes, settings.rollup_mode));
      const learned =
        nodes === was.nodes && sessions === was.sessions && history === was.history && settings.estimates_since === was.settings.estimates_since
          ? was.forecast
          : keepEntries(was.forecast, forecast({ nodes, sessions, history, estimatesSince: settings.estimates_since }));
      const checklistStats = new Map<string, { done: number; total: number }>();
      for (const it of checklist) {
        const s = checklistStats.get(it.node_id) ?? { done: 0, total: 0 };
        s.total++;
        if (it.done) s.done++;
        checklistStats.set(it.node_id, s);
      }
      set({ nodes, sessions, history, statusHistory, checklist, checklistStats: keepEntries(was.checklistStats, checklistStats), settings, rollup, root: rootTotals(nodes, rollup), forecast: learned });
      applyTheme(settings);
    },

    setView: (view) => set({ view }),
    select: (selectedNodeId) => set({ selectedNodeId }),
    toggleExpanded(id) {
      set((s) => {
        const e = new Set(s.expanded);
        if (e.has(id)) e.delete(id);
        else e.add(id);
        return { expanded: e };
      });
    },
    expandAll(ids) {
      set((s) => ({ expanded: new Set([...s.expanded, ...ids]) }));
    },
    setSubjectFilter: (subjectFilter) => set({ subjectFilter }),
    setTreeSort(treeSort) {
      set({ treeSort });
      try {
        localStorage.setItem(TREE_SORT_KEY, treeSort);
      } catch {
        /* private mode or blocked storage: keep it for this session only */
      }
    },
    requestEditPct: () => set((s) => ({ editPctRequest: s.editPctRequest + 1 })),

    async addSubject(name) {
      const db = requireDb();
      const count = get().nodes.filter((n) => n.parent_id === null).length;
      const node = await repo.createNode(db, {
        parent_id: null,
        name: name ?? "New project",
        unit: "hours",
        color: nextSubjectColor(count),
      });
      await afterAdd(node);
      set((s) => ({ expanded: new Set([...s.expanded, node.id]) }));
      if (!name) askName(node);
      return node;
    },

    async addChild(parentId, name) {
      const db = requireDb();
      const own = get().rollup.get(parentId);
      const parent = get().nodes.find((n) => n.id === parentId);
      const node = await repo.createNode(db, { parent_id: parentId, name: name ?? "New task", est_effort: firstEstimate(parentId) });
      await afterAdd(node);
      if (!name) askName(node);
      // A task that gains its first child stops using its own percent. Say so, or
      // the progress looks lost; it is kept and comes back when the child goes.
      if (parent && own?.isLeaf && own.pct > 0) {
        get().toast(`"${parent.name}" is a group now, so its ${Math.round(own.pct)}% is read from the tasks inside: mark the parts you have done already. Undo brings it back.`, undefined, 8000);
      }
      return node;
    },

    async addNear(id, name) {
      const node = get().nodes.find((n) => n.id === id);
      const isTask = node?.parent_id && (get().rollup.get(id)?.isLeaf ?? true);
      if (!node || !isTask) return get().addChild(id, name);
      const db = requireDb();
      const sibs = childrenOf(get().nodes).get(node.parent_id) ?? [];
      const created = await repo.createNode(db, { parent_id: node.parent_id, name: name ?? "New task", est_effort: firstEstimate(node.parent_id) });
      await repo.moveNode(db, created.id, node.parent_id, sibs.findIndex((n) => n.id === id) + 1);
      await afterAdd(created);
      if (!name) askName(created);
      return created;
    },

    async renameNode(id, name) {
      await repo.updateNode(requireDb(), id, { name });
      await afterWrite();
    },

    async patchNode(id, patch) {
      await repo.updateNode(requireDb(), id, patch);
      await afterWrite();
    },

    async setPct(id, pct) {
      const db = requireDb();
      const before = get().nodes.find((n) => n.id === id)?.pct_complete ?? 0;
      if (before === pct) return;
      const row = await repo.setPct(db, id, pct);
      pushUndo({
        label: "percent change",
        run: async () => {
          await repo.undoPct(db, row, before);
          await afterWrite();
        },
      });
      await afterWrite();
    },

    async confirmPct(id) {
      const db = requireDb();
      const pct = get().nodes.find((n) => n.id === id)?.pct_complete;
      if (pct === undefined) return;
      const row = await repo.setPct(db, id, pct);
      pushUndo({
        label: "percent confirmed",
        run: async () => {
          await repo.undoPct(db, row, pct);
          await afterWrite();
        },
      });
      await afterWrite();
    },

    async setNodeStatus(id, status, note = null) {
      const db = requireDb();
      const before = get().nodes.find((n) => n.id === id)?.status ?? null;
      if (before === status) return;
      const row = await repo.setStatus(db, id, status, note);
      if (!row) return;
      pushUndo({
        label: status === "blocked" ? "blocked" : "unblocked",
        run: async () => {
          await repo.undoStatus(db, row, before);
          await afterWrite();
        },
      });
      await afterWrite();
    },

    async deleteNode(id) {
      const { snap, restore } = await removeSubtree(id);
      const name = snap.nodes.find((n) => n.id === id)?.name ?? "node";
      pushUndo({ label: `delete ${name}`, run: restore });
      if (get().selectedNodeId && snap.nodes.some((n) => n.id === get().selectedNodeId)) set({ selectedNodeId: null });
      await afterWrite();
      get().toast(`Deleted "${name}"`, {
        label: "Undo",
        run: () => {
          restore().catch((e) => get().toast(`Undo failed: ${e}`));
        },
      });
    },

    async duplicateNode(id) {
      const newId = await repo.duplicateNode(requireDb(), id, (n) => isFilledIn(n, get().settings.estimates_since) && !countsByEstimate(n.parent_id));
      await afterWrite();
      set({ selectedNodeId: newId });
    },

    async moveNode(id, parentId, index) {
      try {
        await repo.moveNode(requireDb(), id, parentId, index);
        await afterWrite();
        if (parentId) set((s) => ({ expanded: new Set([...s.expanded, parentId]) }));
      } catch (e) {
        get().toast(String(e instanceof Error ? e.message : e));
      }
    },

    async addChecklistItem(nodeId, label) {
      const db = requireDb();
      const text = label.trim();
      if (!text) return;
      await repo.addChecklistItem(db, nodeId, text);
      await repo.syncChecklistPct(db, nodeId);
      await afterWrite();
    },

    async toggleChecklistItem(id) {
      const db = requireDb();
      const it = get().checklist.find((x) => x.id === id);
      if (!it) return;
      await repo.updateChecklistItem(db, id, { done: !it.done });
      await repo.syncChecklistPct(db, it.node_id);
      await afterWrite();
    },

    async renameChecklistItem(id, label) {
      const text = label.trim();
      if (!text) return;
      await repo.updateChecklistItem(requireDb(), id, { label: text });
      await afterWrite();
    },

    async deleteChecklistItem(id) {
      const db = requireDb();
      const it = get().checklist.find((x) => x.id === id);
      if (!it) return;
      const before = get().nodes.find((n) => n.id === it.node_id)?.pct_complete ?? 0;
      await repo.deleteChecklistItem(db, id);
      const row = await repo.syncChecklistPct(db, it.node_id);
      pushUndo({
        label: "delete checklist item",
        run: async () => {
          await repo.restoreChecklistItem(db, it);
          if (row) await repo.undoPct(db, row, before);
          await repo.syncChecklistPct(db, it.node_id);
          await afterWrite();
        },
      });
      await afterWrite();
    },

    async logSession(s) {
      const full = await repo.insertSession(requireDb(), s);
      await afterWrite();
      return full;
    },

    async logSessions(list) {
      const db = requireDb();
      const full = await repo.insertSessions(db, list);
      if (full.length) {
        pushUndo({
          label: full.length === 1 ? "logged time" : `${full.length} logged entries`,
          run: async () => {
            for (const s of full) await repo.deleteSession(db, s.id);
            await afterWrite();
          },
        });
      }
      await afterWrite();
      return full;
    },

    async assignSessions(ids, nodeId) {
      const db = requireDb();
      const before = get().sessions.filter((s) => ids.includes(s.id) && s.node_id !== nodeId);
      await repo.assignSessions(db, ids, nodeId);
      if (before.length) {
        pushUndo({
          label: `assign ${before.length === 1 ? "session" : `${before.length} sessions`}`,
          run: async () => {
            for (const was of new Set(before.map((s) => s.node_id))) await repo.assignSessions(db, before.filter((s) => s.node_id === was).map((s) => s.id), was);
            await afterWrite();
          },
        });
      }
      await afterWrite();
    },

    async updateSessionNote(id, note) {
      await repo.updateSessionNote(requireDb(), id, note);
      await afterWrite();
    },

    deleteSession: (id) => get().deleteSessions([id]),

    async deleteSessions(ids) {
      const db = requireDb();
      const gone = get().sessions.filter((s) => ids.includes(s.id));
      for (const id of ids) await repo.deleteSession(db, id);
      if (gone.length) {
        pushUndo({
          label: `delete ${gone.length === 1 ? "session" : `${gone.length} sessions`}`,
          run: async () => {
            await repo.insertSessions(db, gone);
            await afterWrite();
          },
        });
      }
      await afterWrite();
    },

    async updateSetting(key, value) {
      await repo.saveSetting(requireDb(), key, value);
      await afterWrite();
    },

    async exportXlsx() {
      const { nodes, sessions, history, settings, checklist, statusHistory } = get();
      const wb = buildWorkbook(nodes, sessions, history, weeklySummary(nodes, sessions, history, new Date(), settings.rollup_mode), checklist, statusHistory);
      const bytes = workbookBytes(wb);
      const name = `studytracker-${new Date().toISOString().slice(0, 10)}.xlsx`;
      return saveBytes(name, bytes, "xlsx", "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet");
    },

    async buildBackup() {
      const db = requireDb();
      return makeBackup(await repo.readAll(db), get().schemaVersion);
    },

    async exportBackup() {
      const text = backupJson(await get().buildBackup());
      return saveBytes(backupFilename(), new TextEncoder().encode(text), "json", "application/json");
    },

    async restoreBackup(data) {
      const db = requireDb();
      await repo.replaceAll(db, data);
      // Everything the old rows were referenced by is gone with them: an undo
      // entry that put a deleted task back would now be pointing at nothing.
      set({ undoStack: [], selectedNodeId: null, subjectFilter: null });
      await get().reload();
      await noteEstimates();
      set((s) => ({ expanded: new Set(s.nodes.filter((n) => n.parent_id === null).map((n) => n.id)) }));
      // A restore is the one write worth not losing to a closed tab.
      if (db instanceof SqlJsDriver) await db.flush().catch(() => {});
      const { settings, dbPath, nodes, sessions, history, checklist, statusHistory } = get();
      if (settings.csv_mirror && isTauri() && dbPath) {
        await writeMirror(dirname(dbPath), { nodes, sessions, history, checklist, statusHistory, rollupMode: settings.rollup_mode }).catch(() => {});
      }
      // What is in the app now, not what the file claimed to hold.
      return backupCounts({ nodes, sessions, pct_history: history, status_history: statusHistory, checklist, settings: data.settings });
    },

    async importNodes(rows) {
      const done = await repo.mergeNodes(requireDb(), rows);
      await afterWrite();
      return done;
    },

    toast(message, action, ttl = 6000) {
      const id = uid();
      set((s) => ({ toasts: [...s.toasts, { id, message, action, ttl }] }));
      setTimeout(() => get().dismissToast(id), ttl);
      return id;
    },
    dismissToast(id) {
      set((s) => ({ toasts: s.toasts.filter((t) => t.id !== id) }));
    },

    async undo() {
      const stack = get().undoStack;
      const last = stack[stack.length - 1];
      if (!last) {
        get().toast("Nothing to undo");
        return;
      }
      set({ undoStack: stack.slice(0, -1) });
      try {
        await last.run();
        if (!last.quiet) get().toast(`Undid ${last.label}`);
      } catch (e) {
        get().toast(`Undo failed: ${e}`);
      }
    },
  };
});

if (typeof window !== "undefined") {
  // Debounced IndexedDB writes could be lost when the tab closes right after an edit.
  window.addEventListener("pagehide", () => {
    const db = useApp.getState().db;
    if (db instanceof SqlJsDriver) db.flush().catch(() => {});
  });
}

/* --------------------------------------------------------------- theme */

let mediaBound = false;
/**
 * Apply colour theme and skin to <html>. The skin is a data attribute so all
 * of its styling lives in CSS. Unknown skin ids (e.g. one that was removed)
 * fall back to the first skin.
 */
export function applyTheme(settings: Pick<Settings, "theme" | "skin" | "season" | "falling">) {
  const { theme, skin, season, falling } = settings;
  const root = document.documentElement;
  const mq = window.matchMedia("(prefers-color-scheme: dark)");
  const def = SKINS.find((s) => s.id === skin) ?? SKINS[0];
  const dark = theme === "dark" || (theme === "system" && mq.matches);
  root.classList.toggle("dark", dark);
  root.dataset.skin = def.id;
  root.dataset.season = season === "auto" ? seasonOf(new Date()) : season; // for the skin with trees
  root.dataset.nights = season === "auto" ? nightSeasonOf(new Date()) : season; // and for its timer in the dark
  root.dataset.air = falling ? "falling" : "still"; // its snow and petals
  if (!mediaBound) {
    mediaBound = true;
    mq.addEventListener("change", () => {
      applyTheme(useApp.getState().settings);
    });
  }
}
