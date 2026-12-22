import type { SqlDriver, ExecResult } from "./driver";
import type { Database, SqlJsStatic } from "sql.js";
import { normalizeParam } from "./params";
import { browserStore, type FileStore } from "./idb";

async function loadSqlJs(): Promise<SqlJsStatic> {
  const mod = (await import("sql.js")) as unknown as Record<string, unknown>;
  // sql.js ships UMD; depending on the bundler the factory is the module
  // itself, `default`, or `default.default`.
  const candidates = [mod, mod.default, (mod.default as Record<string, unknown> | undefined)?.default];
  const initSqlJs = candidates.find((c) => typeof c === "function") as ((cfg?: object) => Promise<SqlJsStatic>) | undefined;
  if (!initSqlJs) throw new Error("sql.js failed to load");
  if (typeof window !== "undefined") {
    const wasmUrl = (await import("sql.js/dist/sql-wasm.wasm?url")).default;
    return initSqlJs({ locateFile: () => wasmUrl });
  }
  return initSqlJs();
}

const OUTDATED = "a newer StudyTracker is open in another tab. Reload this page to go on";

type Write = { sql: string; params: unknown[] };

export class SqlJsDriver implements SqlDriver {
  private saveTimer: ReturnType<typeof setTimeout> | null = null;
  private inTx = false;
  private txQueue: Promise<void> = Promise.resolve();
  private saving: Promise<void> = Promise.resolve();
  /** Writes since the last save, one entry per transaction, so they can be done again on another tab's copy. */
  private unsaved: Write[][] = [];
  private openTx: Write[] | null = null;
  private rev = 0;
  /** Set when another tab has moved the file to a schema this code does not know. */
  private outdated = false;
  /** Called when the debounced browser write fails (quota, private mode…). */
  onPersistError: ((e: unknown) => void) | null = null;
  /** Called after another tab's changes were taken in; `lost` counts own writes that no longer fit. */
  onChangedElsewhere: ((lost: number) => void) | null = null;
  readonly location: string;

  private constructor(
    private SQL: SqlJsStatic,
    private db: Database,
    private store: FileStore | null,
  ) {
    this.location = store ? "Browser storage (IndexedDB)" : "In-memory";
    this.db.run("PRAGMA foreign_keys = ON");
  }

  /** The browser's own database, shared with every other open tab. */
  static async openPersistent(store: FileStore = browserStore()): Promise<SqlJsDriver> {
    const SQL = await loadSqlJs();
    const file = await store.load();
    const driver = new SqlJsDriver(SQL, new SQL.Database(file.bytes ?? undefined), store);
    driver.rev = file.rev;
    store.onSavedElsewhere((rev) => {
      if (rev > driver.rev) driver.chain(() => (driver.rev < rev ? driver.takeStored() : Promise.resolve())).catch((e) => driver.onPersistError?.(e));
    });
    return driver;
  }

  /**
   * Read-only-ish view of a database file the user handed us (a restore).
   * It is never persisted: the bytes are inspected, copied out, and dropped.
   */
  static async openBytes(bytes: Uint8Array): Promise<SqlJsDriver> {
    const SQL = await loadSqlJs();
    try {
      return new SqlJsDriver(SQL, new SQL.Database(bytes), null);
    } catch {
      throw new Error("That file is not a SQLite database.");
    }
  }

  /** Throwaway in-memory database (tests). */
  static async openMemory(): Promise<SqlJsDriver> {
    const SQL = await loadSqlJs();
    return new SqlJsDriver(SQL, new SQL.Database(), null);
  }

  /** Put the file aside as it is now, before a schema upgrade rewrites it. */
  async keepEarlier(): Promise<void> {
    await this.store?.keepEarlier(this.exportBytes());
  }

  private runSelect<T>(sql: string, params: unknown[]): T[] {
    const stmt = this.db.prepare(sql);
    try {
      stmt.bind(params.map(normalizeParam) as never);
      const rows: T[] = [];
      while (stmt.step()) rows.push(stmt.getAsObject() as T);
      return rows;
    } finally {
      stmt.free();
    }
  }

  private runExecute(sql: string, params: unknown[]): ExecResult {
    this.db.run(sql, params.map(normalizeParam) as never);
    const rowsAffected = this.db.getRowsModified();
    const [{ id }] = this.runSelect<{ id: number }>("SELECT last_insert_rowid() AS id", []);
    if (this.store) {
      const write = { sql, params };
      if (this.openTx) this.openTx.push(write);
      else {
        this.unsaved.push([write]);
        this.scheduleSave();
      }
    }
    return { rowsAffected, lastInsertId: id };
  }

  async select<T = Record<string, unknown>>(sql: string, params: unknown[] = []): Promise<T[]> {
    return this.runSelect<T>(sql, params);
  }

  /**
   * A write issued while a transaction is open on this single connection
   * would silently become part of it (and be lost if it rolls back), so it
   * waits for the transaction to finish. Statements *inside* a transaction
   * must go through the `tx` handle passed to the callback, not `db`.
   */
  async execute(sql: string, params: unknown[] = []): Promise<ExecResult> {
    while (this.inTx) await this.txQueue;
    return this.runExecute(sql, params);
  }

  /** Transactions are serialised: `fn` awaits between statements, so two
   *  overlapping calls would otherwise both issue BEGIN on the one connection. */
  async transaction(fn: (tx: SqlDriver) => Promise<void>): Promise<void> {
    const tx: SqlDriver = {
      location: this.location,
      select: async (sql, params = []) => this.runSelect(sql, params),
      execute: async (sql, params = []) => this.runExecute(sql, params),
      // nested transaction inside the callback: same transaction, no new BEGIN
      transaction: async (inner) => inner(tx),
      close: async () => {},
    };
    const run = async () => {
      this.db.run("BEGIN");
      this.inTx = true;
      const writes: Write[] = (this.openTx = []);
      try {
        await fn(tx);
        this.db.run("COMMIT");
      } catch (e) {
        this.db.run("ROLLBACK");
        throw e;
      } finally {
        this.inTx = false;
        this.openTx = null;
      }
      if (this.store && writes.length) {
        this.unsaved.push(writes);
        this.scheduleSave();
      }
    };
    const next = this.txQueue.then(run, run);
    this.txQueue = next.catch(() => {});
    return next;
  }

  async close(): Promise<void> {
    await this.flush();
    this.store?.close();
    this.db.close();
  }

  /**
   * Raw bytes of the database. sql.js closes and reopens the connection on
   * export, which drops per-connection PRAGMAs, so foreign keys are re-enabled.
   * Never call while a transaction is open: the reopen would discard it.
   */
  exportBytes(): Uint8Array {
    if (this.inTx) throw new Error("cannot export while a transaction is open");
    const bytes = this.db.export();
    this.db.run("PRAGMA foreign_keys = ON");
    return bytes;
  }

  /** Write pending changes to browser storage now. */
  async flush(): Promise<void> {
    if (!this.store) return;
    if (this.saveTimer) clearTimeout(this.saveTimer);
    this.saveTimer = null;
    await this.chain(() => this.save());
  }

  private scheduleSave() {
    if (this.saveTimer) clearTimeout(this.saveTimer);
    this.saveTimer = setTimeout(() => {
      this.saveTimer = null;
      this.chain(() => this.save()).catch((e) => {
        console.error("persist failed", e);
        this.onPersistError?.(e);
      });
    }, 250);
  }

  /** Saving and taking in another tab's copy never overlap. */
  private chain(step: () => Promise<void>): Promise<void> {
    const next = this.saving.then(step);
    this.saving = next.catch(() => {});
    return next;
  }

  private async save(): Promise<void> {
    while (this.unsaved.length) {
      if (this.outdated) throw new Error(OUTDATED);
      while (this.inTx) await this.txQueue;
      const writes = this.unsaved;
      this.unsaved = [];
      let rev: number | null;
      try {
        rev = await this.store!.save(this.exportBytes(), this.rev);
      } catch (e) {
        this.unsaved = [...writes, ...this.unsaved];
        throw e;
      }
      if (rev !== null) this.rev = rev;
      else {
        this.unsaved = [...writes, ...this.unsaved];
        await this.takeStored();
      }
    }
  }

  /**
   * Another tab saved first. Take its file and do this tab's unsaved writes again
   * on top of it, so both sets of changes are kept. A write that no longer fits
   * (its task was deleted over there) is left out and counted.
   */
  private async takeStored(): Promise<void> {
    const file = await this.store!.load();
    while (this.inTx) await this.txQueue;
    const next = new this.SQL.Database(file.bytes ?? undefined);
    const version = (d: Database) => d.exec("PRAGMA user_version")[0].values[0][0];
    if (version(next) !== version(this.db)) {
      next.close();
      this.outdated = true;
      throw new Error(OUTDATED);
    }
    next.run("PRAGMA foreign_keys = ON");
    let lost = 0;
    this.unsaved = this.unsaved.filter((writes) => {
      // The other tab has already done the schema upgrade this one did.
      if (writes.some((w) => w.sql.startsWith("PRAGMA user_version"))) return false;
      next.run("BEGIN");
      try {
        for (const w of writes) next.run(w.sql, w.params.map(normalizeParam) as never);
        next.run("COMMIT");
        return true;
      } catch {
        next.run("ROLLBACK");
        lost++;
        return false;
      }
    });
    this.db.close();
    this.db = next;
    this.rev = file.rev;
    this.onChangedElsewhere?.(lost);
    if (this.unsaved.length) this.scheduleSave();
  }
}
