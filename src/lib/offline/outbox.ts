// =====================================================================
// OFFLINE OUTBOX
// Actions made without internet are kept in the browser (IndexedDB) and
// sent automatically when the connection comes back (see PwaProvider).
//
//   import { sendOrQueue } from "@/lib/offline/outbox";
//   const result = await sendOrQueue({ url: "/api/v1/shipment-events/scan", method: "POST",
//                                       body, auth: true, label: "Scan AIL-0001" });
//   if (result.queued) toast("Saved offline, it will be sent automatically");
// =====================================================================

export type OutboxItem = {
  id: string;
  url: string; // path on the API, e.g. /api/v1/quote-requests
  method: "POST" | "PATCH" | "PUT" | "DELETE";
  body?: unknown;
  /** send the login token with it */
  auth: boolean;
  /** who made it: it is only sent with this person's login */
  userId?: string | null;
  /** short text for the list, e.g. "Scan AIL-000001" */
  label: string;
  createdAt: number;
  attempts: number;
  /** set when the server refused it (wrong data): it is kept for review, not retried */
  error?: string | null;
};

const DB_NAME = "cotex-offline";
const STORE = "outbox";
const EVENT = "cotex-outbox-change";

const hasIndexedDb = () =>
  typeof window !== "undefined" && "indexedDB" in window;

const openDb = () =>
  new Promise<IDBDatabase>((resolve, reject) => {
    const request = indexedDB.open(DB_NAME, 1);

    request.onupgradeneeded = () => {
      const db = request.result;
      if (!db.objectStoreNames.contains(STORE))
        db.createObjectStore(STORE, { keyPath: "id" });
    };

    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });

const run = async <T>(
  mode: IDBTransactionMode,
  action: (store: IDBObjectStore) => IDBRequest<T>,
) => {
  const db = await openDb();

  return new Promise<T>((resolve, reject) => {
    const tx = db.transaction(STORE, mode);
    const request = action(tx.objectStore(STORE));

    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
    tx.oncomplete = () => db.close();
  });
};

const notify = () => {
  if (typeof window !== "undefined") window.dispatchEvent(new Event(EVENT));
};

/** Listen for changes (badge counts). Returns the unsubscribe function. */
export const onOutboxChange = (callback: () => void) => {
  window.addEventListener(EVENT, callback);
  return () => window.removeEventListener(EVENT, callback);
};

export const listOutbox = async (): Promise<OutboxItem[]> => {
  if (!hasIndexedDb()) return [];

  try {
    const items = await run<OutboxItem[]>(
      "readonly",
      (store) => store.getAll() as IDBRequest<OutboxItem[]>,
    );
    return items.sort((a, b) => a.createdAt - b.createdAt);
  } catch {
    return [];
  }
};

export const addToOutbox = async (
  item: Omit<OutboxItem, "id" | "createdAt" | "attempts">,
) => {
  const full: OutboxItem = {
    ...item,
    id: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
    createdAt: Date.now(),
    attempts: 0,
    error: null,
  };

  await run("readwrite", (store) => store.put(full));
  notify();

  // ask the service worker to wake us when the connection is back (Chrome / Android)
  try {
    const registration = await navigator.serviceWorker?.ready;
    await (
      registration as ServiceWorkerRegistration & {
        sync?: { register: (tag: string) => Promise<void> };
      }
    )?.sync?.register("cotex-outbox");
  } catch {
    // not supported: PwaProvider retries on the "online" event
  }

  return full;
};

export const removeFromOutbox = async (id: string) => {
  await run("readwrite", (store) => store.delete(id));
  notify();
};

const update = async (item: OutboxItem) => {
  await run("readwrite", (store) => store.put(item));
  notify();
};

export const clearOutbox = async () => {
  if (!hasIndexedDb()) return;
  await run("readwrite", (store) => store.clear());
  notify();
};

const apiBase = () =>
  (process.env.NEXT_PUBLIC_BASE_API || "").replace(/\/$/, "");

// true = no answer from the server at all (offline, DNS, server down)
const isNetworkFailure = (error: unknown) =>
  error instanceof TypeError ||
  (error instanceof DOMException && error.name === "AbortError");

/**
 * Send now; if there is no connection, keep it in the outbox instead.
 * Server errors (400, 409 ...) are NOT queued: they are returned so the form can show them.
 */
export async function sendOrQueue<T = unknown>(options: {
  url: string;
  method?: OutboxItem["method"];
  body?: unknown;
  auth?: boolean;
  token?: string | null;
  userId?: string | null;
  label: string;
}): Promise<
  | { queued: true }
  | { queued: false; ok: boolean; status: number; data: T | null }
> {
  const method = options.method ?? "POST";
  const queue = () =>
    addToOutbox({
      url: options.url,
      method,
      body: options.body,
      auth: !!options.auth,
      userId: options.userId ?? null,
      label: options.label,
    });

  if (
    typeof navigator !== "undefined" &&
    navigator.onLine === false &&
    hasIndexedDb()
  ) {
    await queue();
    return { queued: true };
  }

  try {
    const res = await fetch(`${apiBase()}${options.url}`, {
      method,
      headers: {
        "Content-Type": "application/json",
        ...(options.auth && options.token
          ? { Authorization: `Bearer ${options.token}` }
          : {}),
      },
      body:
        options.body === undefined ? undefined : JSON.stringify(options.body),
      signal: AbortSignal.timeout(20000),
    });

    const data = (await res.json().catch(() => null)) as T | null;
    return { queued: false, ok: res.ok, status: res.status, data };
  } catch (error) {
    if (isNetworkFailure(error) && hasIndexedDb()) {
      await queue();
      return { queued: true };
    }
    throw error;
  }
}

let flushing = false;

/**
 * Send everything waiting. Called by PwaProvider when the connection comes back.
 * `getToken` returns the current login token for items that need it.
 */
export async function flushOutbox(
  getToken: () => string | null | undefined,
  getUserId: () => string | null | undefined = () => null,
) {
  if (flushing || !hasIndexedDb()) return { sent: 0, failed: 0, left: 0 };
  if (typeof navigator !== "undefined" && navigator.onLine === false) {
    return { sent: 0, failed: 0, left: (await listOutbox()).length };
  }

  flushing = true;
  let sent = 0;
  let failed = 0;

  try {
    const items = (await listOutbox()).filter((item) => !item.error);

    for (const item of items) {
      const token = item.auth ? getToken() : null;

      // staff action but nobody (or somebody else) is logged in: wait for that person's login
      if (item.auth && !token) continue;
      if (item.auth && item.userId && item.userId !== getUserId()) continue;

      try {
        const res = await fetch(`${apiBase()}${item.url}`, {
          method: item.method,
          headers: {
            "Content-Type": "application/json",
            ...(token ? { Authorization: `Bearer ${token}` } : {}),
          },
          body: item.body === undefined ? undefined : JSON.stringify(item.body),
          signal: AbortSignal.timeout(20000),
        });

        if (res.ok) {
          await removeFromOutbox(item.id);
          sent += 1;
          continue;
        }

        // logged out / session expired: keep it and try again after the next login
        if (res.status === 401 || res.status === 403) break;

        // too many requests / server trouble: try again later
        if (res.status === 429 || res.status >= 500) {
          await update({ ...item, attempts: item.attempts + 1 });
          break;
        }

        // the server refused the data: keep it for review, never retry it
        const json = await res.json().catch(() => null);
        await update({
          ...item,
          attempts: item.attempts + 1,
          error: json?.message || `Error ${res.status}`,
        });
        failed += 1;
      } catch {
        // still offline
        break;
      }
    }
  } finally {
    flushing = false;
  }

  return { sent, failed, left: (await listOutbox()).length };
}
