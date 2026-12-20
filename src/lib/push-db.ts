import type { PushSyncRecord } from "@/types/push";

/** Shared with `public/sw.js`: keep the names in step */
const DB_NAME = "bazar-push";
const STORE = "kv";
const SYNC_KEY = "sync";

function openDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(DB_NAME, 1);
    request.onupgradeneeded = () => {
      request.result.createObjectStore(STORE);
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}

async function run<T>(mode: IDBTransactionMode, action: (store: IDBObjectStore) => IDBRequest): Promise<T> {
  const db = await openDb();
  try {
    return await new Promise<T>((resolve, reject) => {
      const tx = db.transaction(STORE, mode);
      const request = action(tx.objectStore(STORE));
      tx.oncomplete = () => resolve(request.result as T);
      tx.onerror = () => reject(tx.error);
      tx.onabort = () => reject(tx.error);
    });
  } finally {
    db.close();
  }
}

/** The last sync with the server, or null (never synced, or IndexedDB unavailable) */
export async function readPushSync(): Promise<PushSyncRecord | null> {
  try {
    return (await run<PushSyncRecord | undefined>("readonly", (store) => store.get(SYNC_KEY))) ?? null;
  } catch {
    return null;
  }
}

export async function writePushSync(record: PushSyncRecord): Promise<void> {
  try {
    await run("readwrite", (store) => store.put(record, SYNC_KEY));
  } catch {
    // Private mode and the like: the next launch simply syncs again
  }
}

export async function clearPushSync(): Promise<void> {
  try {
    await run("readwrite", (store) => store.delete(SYNC_KEY));
  } catch {
    // ignore
  }
}
