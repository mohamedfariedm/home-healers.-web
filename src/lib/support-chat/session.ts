import { SUPPORT_SESSION_KEY } from "./config";

/**
 * The visitor's chat session id is their only credential.
 * Rules: dedicated UUID v4, kept in localStorage (memory fallback), sent only in
 * the `X-Support-Session` header or the `POST session` body. Never log it, put it
 * in a URL, an analytics event or an error report.
 */
let memoryId: string | null = null;
const listeners = new Set<() => void>();

const UUID_V4 = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

function readStorage(): string | null {
  try {
    return window.localStorage.getItem(SUPPORT_SESSION_KEY);
  } catch {
    return null;
  }
}

function emit() {
  listeners.forEach((fn) => fn());
}

export function getSessionId(): string | null {
  if (typeof window === "undefined") return null;
  const stored = readStorage();
  if (stored && UUID_V4.test(stored)) return stored;
  return memoryId;
}

export function getOrCreateSessionId(): string {
  const existing = getSessionId();
  if (existing) return existing;
  const id = crypto.randomUUID();
  memoryId = id;
  try {
    // Persist BEFORE the first request so a retry after a timeout reuses it.
    window.localStorage.setItem(SUPPORT_SESSION_KEY, id);
  } catch {
    // storage unavailable: the chat works for this tab only
  }
  // No emit: this tab is the one creating the id. Other tabs learn about it from the
  // `storage` event, and an in-tab emit would trigger a premature `GET me` for an id the
  // server has not seen yet (its late 401 would then wipe the freshly created session).
  return id;
}

export function clearSessionId(): void {
  memoryId = null;
  try {
    window.localStorage.removeItem(SUPPORT_SESSION_KEY);
  } catch {
    // ignore
  }
  emit();
}

/** Notifies when the id changes in this tab or (via the `storage` event) in another tab. */
export function subscribeSession(fn: () => void): () => void {
  listeners.add(fn);
  const onStorage = (event: StorageEvent) => {
    if (event.key === null || event.key === SUPPORT_SESSION_KEY) fn();
  };
  window.addEventListener("storage", onStorage);
  return () => {
    listeners.delete(fn);
    window.removeEventListener("storage", onStorage);
  };
}

export function newClientMessageId(): string {
  return crypto.randomUUID();
}
