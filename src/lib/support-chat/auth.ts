/**
 * Bridge between the website's customer login (when there is one) and the support chat.
 *
 * The website does not ship a customer sign-in yet. When it does, register it once:
 *
 *   registerSupportAuth({ getToken: () => token | null, subscribe: (cb) => unsubscribe });
 *
 * and call the `cb` subscribers on login and on logout. The chat then:
 *  - uses the Bearer token for every request while it is set (never mixes it with the guest id),
 *  - links an existing visitor chat to the account right after login (`POST link`),
 *  - clears every trace of the chat on logout.
 */
export interface SupportAuthProvider {
  /** The signed-in client's API token, or null when signed out. */
  getToken: () => string | null;
  /** Calls `onChange` on login, logout and token refresh. Returns an unsubscribe. */
  subscribe: (onChange: () => void) => () => void;
}

let provider: SupportAuthProvider | null = null;
const listeners = new Set<() => void>();
let providerUnsubscribe: (() => void) | null = null;

export function registerSupportAuth(next: SupportAuthProvider | null): void {
  providerUnsubscribe?.();
  providerUnsubscribe = null;
  provider = next;
  if (next) providerUnsubscribe = next.subscribe(() => listeners.forEach((fn) => fn()));
  listeners.forEach((fn) => fn());
}

export function getSupportAuthToken(): string | null {
  try {
    return provider?.getToken() || null;
  } catch {
    return null;
  }
}

export function subscribeSupportAuth(fn: () => void): () => void {
  listeners.add(fn);
  return () => listeners.delete(fn);
}
