import type { SqlDriver } from "./driver";
import { isTauri } from "./driver";
import { CURRENT_SCHEMA_VERSION, migrate } from "./migrations";
import { backupDatabase, ensureDir, dirname, homeDir, joinPath, STORAGE_PATH_KEY } from "../platform";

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

export async function openDatabase(path: string): Promise<OpenedDb> {
  let db: SqlDriver;
  if (isTauri()) {
    await ensureDir(dirname(path));
    // Today's backup is taken before the file is opened, so that when an upgrade
    // rewrites it there is a copy from just before.
    await backupDatabase(path).catch((e) => console.warn("backup failed", e));
    const { TauriSqlDriver } = await import("./tauri");
    db = await TauriSqlDriver.open(path);
  } else {
    const { SqlJsDriver } = await import("./sqljs");
    const browser = await SqlJsDriver.openPersistent();
    const [{ user_version: v }] = await browser.select<{ user_version: number }>("PRAGMA user_version");
    if (v > 0 && v < CURRENT_SCHEMA_VERSION) await browser.keepEarlier().catch((e) => console.warn("could not keep a copy", e));
    db = browser;
  }
  const schemaVersion = await migrate(db);
  return { db, path: isTauri() ? path : "", schemaVersion };
}
