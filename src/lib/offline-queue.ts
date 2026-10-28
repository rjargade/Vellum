"use client";

const DB_NAME = "spendwise_offline_db";
const DB_VERSION = 1;
const STORE_NAME = "pending_transactions";

export interface QueuedTransaction {
  id: string; // Idempotency key (UUID)
  accountId: string;
  categoryId?: string | null;
  date: string;
  type: string;
  amount: string;
  person?: string | null;
  note?: string | null;
  source: string;
  timestamp: number;
}

function openDB(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    if (typeof window === "undefined" || !window.indexedDB) {
      return reject(new Error("IndexedDB is not supported in this environment"));
    }

    const request = window.indexedDB.open(DB_NAME, DB_VERSION);

    request.onupgradeneeded = (event) => {
      const db = (event.target as IDBOpenDBRequest).result;
      if (!db.objectStoreNames.contains(STORE_NAME)) {
        db.createObjectStore(STORE_NAME, { keyPath: "id" });
      }
    };

    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}

/**
 * Enqueues a transaction into IndexedDB for offline resilience.
 */
export async function enqueueOfflineTransaction(
  tx: Omit<QueuedTransaction, "id" | "timestamp">
): Promise<string> {
  const id = crypto.randomUUID();
  const item: QueuedTransaction = {
    ...tx,
    id,
    timestamp: Date.now(),
  };

  const db = await openDB();
  return new Promise((resolve, reject) => {
    const txObject = db.transaction(STORE_NAME, "readwrite");
    const store = txObject.objectStore(STORE_NAME);
    const request = store.add(item);

    request.onsuccess = () => resolve(id);
    request.onerror = () => reject(request.error);
  });
}

/**
 * Retrieves all pending offline transactions.
 */
export async function getPendingOfflineTransactions(): Promise<QueuedTransaction[]> {
  try {
    const db = await openDB();
    return new Promise((resolve, reject) => {
      const txObject = db.transaction(STORE_NAME, "readonly");
      const store = txObject.objectStore(STORE_NAME);
      const request = store.getAll();

      request.onsuccess = () => resolve(request.result || []);
      request.onerror = () => reject(request.error);
    });
  } catch {
    return [];
  }
}

/**
 * Removes a flushed transaction from the offline store.
 */
export async function removeFlushedTransaction(id: string): Promise<void> {
  try {
    const db = await openDB();
    return new Promise((resolve, reject) => {
      const txObject = db.transaction(STORE_NAME, "readwrite");
      const store = txObject.objectStore(STORE_NAME);
      const request = store.delete(id);

      request.onsuccess = () => resolve();
      request.onerror = () => reject(request.error);
    });
  } catch (err) {
    console.error("Error removing flushed offline tx:", err);
  }
}

/**
 * Flushes all pending offline transactions to the server when network is restored.
 */
export async function flushOfflineQueue(
  onFlushedItem?: (tx: QueuedTransaction) => void
): Promise<{ flushed: number; failed: number }> {
  if (typeof navigator !== "undefined" && !navigator.onLine) {
    return { flushed: 0, failed: 0 };
  }

  const items = await getPendingOfflineTransactions();
  if (items.length === 0) {
    return { flushed: 0, failed: 0 };
  }

  let flushed = 0;
  let failed = 0;

  for (const item of items) {
    try {
      const res = await fetch("/api/transactions", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "X-Idempotency-Key": item.id,
        },
        body: JSON.stringify({
          accountId: item.accountId,
          categoryId: item.categoryId,
          date: item.date,
          type: item.type,
          amount: item.amount,
          person: item.person,
          note: item.note,
          source: item.source,
        }),
      });

      if (res.ok) {
        await removeFlushedTransaction(item.id);
        flushed += 1;
        onFlushedItem?.(item);
      } else {
        failed += 1;
      }
    } catch {
      failed += 1;
    }
  }

  return { flushed, failed };
}

/**
 * Initializes automatic sync when device reconnects to internet.
 */
export function initOnlineSyncListener(
  onFlushed?: (count: number) => void
): () => void {
  if (typeof window === "undefined") return () => {};

  const handleOnline = async () => {
    console.log("[Offline Queue] Back online, flushing pending transactions...");
    const result = await flushOfflineQueue();
    if (result.flushed > 0) {
      onFlushed?.(result.flushed);
    }
  };

  window.addEventListener("online", handleOnline);
  return () => window.removeEventListener("online", handleOnline);
}
