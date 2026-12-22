import type { SqlDriver } from "./driver";
import { isTauri } from "./driver";
import { CURRENT_SCHEMA_VERSION, migrate } from "./migrations";
import { copyDatabase, ensureDir, dirname, homeDir, joinPath, STORAGE_PATH_KEY } from "../platform";

export const DB_FILENAME = "studytracker.db";

export function savedStoragePath(): string | null {
  try {
    return localStorage.getItem(STORAGE_PATH_KEY);
  } catch {
    return null;
  }
}

export function rememberStoragePath(path: string): void {
  try {
    localStorage.setItem(STORAGE_PATH_KEY, path);
  } catch {
    /* ignore */
  }
}

export async function defaultStoragePath(): Promise<string> {
  const home = await homeDir();
  return joinPath(home, "StudyTracker", DB_FILENAME);
}

export interface OpenedDb {
  db: SqlDriver;
  path: string; // absolute db path (Tauri) or "" in browser
  schemaVersion: number;
}

async function userVersion(db: SqlDriver): Promise<number> {
  return Number((await db.select<{ user_version: number }>("PRAGMA user_version"))[0].user_version);
}

/** An existing file from an earlier version, not a new one. */
const isUpgrade = (from: number) => from > 0 && from < CURRENT_SCHEMA_VERSION;

/**
 * Its own file, not the daily backup: that one may be from this morning. The name
 * keeps it out of the seven daily backups, so it is not cleared away with them.
 */
export function beforeUpgradePath(path: string, from: number, now = new Date()): string {
  const stamp = now.toISOString().slice(0, 19).replace(/[-:]/g, "").replace("T", "-");
  return joinPath(dirname(path), "backups", `before-upgrade-from-v${from}-${stamp}.db`);
}

export async function openDatabase(path: string): Promise<OpenedDb> {
  if (isTauri()) {
    await ensureDir(dirname(path));
    const { TauriSqlDriver } = await import("./tauri");
    let db = await TauriSqlDriver.open(path);
    const from = await userVersion(db);
    if (isUpgrade(from)) await copyDatabase(path, beforeUpgradePath(path, from)).catch((e) => console.warn("could not keep a copy", e));
    const schemaVersion = await migrate(db);
    if (schemaVersion !== from) {
      // The upgrade ran on a connection of its own. This one still remembers the old
      // tables and would hand out values under the names of the old column order.
      await db.close();
      db = await TauriSqlDriver.open(path);
    }
    return { db, path, schemaVersion };
  }
  const { SqlJsDriver } = await import("./sqljs");
  const db = await SqlJsDriver.openPersistent();
  if (isUpgrade(await userVersion(db))) await db.keepEarlier().catch((e) => console.warn("could not keep a copy", e));
  return { db, path: "", schemaVersion: await migrate(db) };
}
