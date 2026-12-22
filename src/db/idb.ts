/**
 * Where the browser edition keeps the database file: one IndexedDB record with
 * the bytes and one with a revision that goes up by one on every save.
 *
 * The revision is what lets two tabs share the file. Each tab holds the whole
 * database in memory, so a tab that saved without looking would put back its own
 * older copy over whatever the other had written.
 */

const IDB_NAME = "studytracker";
const STORE = "db";
const KEY = "main";
const REV_KEY = "main.rev";
/** the file as it was before the last schema upgrade */
const EARLIER_KEY = "main.before-upgrade";

export interface StoredFile {
  bytes: Uint8Array | null;
  rev: number;
}

export interface FileStore {
  load(): Promise<StoredFile>;
  /** Saves only if the stored revision is still `rev`. Returns the new one, or null when another tab was first. */
  save(bytes: Uint8Array, rev: number): Promise<number | null>;
  /** Told the new revision whenever another tab saves. */
  onSavedElsewhere(cb: (rev: number) => void): void;
  keepEarlier(bytes: Uint8Array): Promise<void>;
  close(): void;
}

function open(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(IDB_NAME, 1);
    req.onupgradeneeded = () => req.result.createObjectStore(STORE);
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

/** Run `work` in one IndexedDB transaction and wait until it is really on disk. */
async function within<T>(mode: IDBTransactionMode, work: (s: IDBObjectStore, done: (v: T) => void) => void): Promise<T> {
  const db = await open();
  try {
    return await new Promise<T>((resolve, reject) => {
      const tx = db.transaction(STORE, mode);
      let out: T;
      work(tx.objectStore(STORE), (v) => (out = v));
      tx.oncomplete = () => resolve(out);
      tx.onerror = () => reject(tx.error);
      tx.onabort = () => reject(tx.error ?? new Error("IndexedDB transaction aborted"));
    });
  } finally {
    db.close();
  }
}

const read = <T>(key: string): Promise<T | undefined> => within("readonly", (s, done) => (s.get(key).onsuccess = (e) => done((e.target as IDBRequest).result)));

/** The stored file exactly as it is, for when the app itself cannot open it. */
export const storedFile = () => read<Uint8Array>(KEY);
export const earlierFile = () => read<Uint8Array>(EARLIER_KEY);

export function browserStore(): FileStore {
  const channel = typeof BroadcastChannel === "undefined" ? null : new BroadcastChannel(IDB_NAME);
  return {
    load: () =>
      within("readonly", (s, done) => {
        const out: StoredFile = { bytes: null, rev: 0 };
        s.get(KEY).onsuccess = (e) => (out.bytes = (e.target as IDBRequest).result ?? null);
        s.get(REV_KEY).onsuccess = (e) => (out.rev = (e.target as IDBRequest).result ?? 0);
        done(out);
      }),
    async save(bytes, rev) {
      // Browsers run writing transactions on one store one after the other, across
      // tabs too, so nothing can come between the look and the write.
      const next = await within<number | null>("readwrite", (s, done) => {
        s.get(REV_KEY).onsuccess = (e) => {
          if (((e.target as IDBRequest).result ?? 0) !== rev) return done(null);
          s.put(bytes, KEY);
          s.put(rev + 1, REV_KEY);
          done(rev + 1);
        };
      });
      if (next !== null) channel?.postMessage(next);
      return next;
    },
    onSavedElsewhere(cb) {
      if (channel) channel.onmessage = (e) => cb(Number(e.data));
      // A tab the system had put to sleep misses messages, so it looks on waking.
      if (typeof document !== "undefined") {
        document.addEventListener("visibilitychange", () => {
          if (document.visibilityState === "visible") read<number>(REV_KEY).then((rev) => cb(rev ?? 0), () => {});
        });
      }
    },
    keepEarlier: (bytes) => within<void>("readwrite", (s) => void s.put(bytes, EARLIER_KEY)),
    close: () => channel?.close(),
  };
}
