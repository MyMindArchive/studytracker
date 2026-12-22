import { afterAll, beforeEach, describe, expect, it, vi } from "vitest";
import type { SqlJsDriver } from "../db/sqljs";

/** What happens to the file, in order. */
const log: string[] = [];
let file: SqlJsDriver;

vi.mock("../db/tauri", () => ({
  TauriSqlDriver: {
    open: async (path: string) => {
      log.push("open");
      return {
        location: path,
        select: (sql: string, params?: unknown[]) => file.select(sql, params),
        execute: (sql: string, params?: unknown[]) => file.execute(sql, params),
        transaction: async (fn: Parameters<SqlJsDriver["transaction"]>[0]) => {
          log.push("upgrade");
          await file.transaction(fn);
        },
        close: async () => void log.push("close"),
      };
    },
  },
}));
vi.mock("../platform", async (original) => ({
  ...(await original<typeof import("../platform")>()),
  ensureDir: async () => {},
  copyDatabase: async (_from: string, to: string) => void log.push(`copy to ${to.replace(/\d{8}-\d{6}/, "<date>")}`),
}));

const { SqlJsDriver: Memory } = await import("../db/sqljs");
const { MIGRATIONS } = await import("../db/migrations");
const { openDatabase } = await import("../db");
const PATH = "/home/a/StudyTracker/studytracker.db";

describe("opening a data folder in the desktop app", () => {
  beforeEach(async () => {
    file = await Memory.openMemory();
    log.length = 0;
    vi.stubGlobal("window", { __TAURI_INTERNALS__: {} });
  });
  afterAll(() => vi.unstubAllGlobals());

  it("copies the file, upgrades it, and only then reads it over a new connection", async () => {
    for (const m of MIGRATIONS.filter((x) => x.version <= 6)) for (const s of m.statements) await file.execute(s);
    await file.execute("PRAGMA user_version = 6");
    await openDatabase(PATH);
    expect(log).toEqual(["open", "copy to /home/a/StudyTracker/backups/before-upgrade-from-v6-<date>.db", "upgrade", "close", "open"]);

    log.length = 0;
    await openDatabase(PATH);
    expect(log).toEqual(["open"]);
  });

  it("makes no copy of a file that did not exist before", async () => {
    await openDatabase(PATH);
    expect(log.filter((l) => l.startsWith("copy"))).toEqual([]);
    expect(log.slice(-2)).toEqual(["close", "open"]);
  });
});
