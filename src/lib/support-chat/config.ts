const RAW_API = (process.env.NEXT_PUBLIC_API_URL || "").replace(/\/+$/, "");

/** `https://host/api` -> `https://host/api/client/support-chat` */
export const SUPPORT_CHAT_BASE = `${RAW_API}/client/support-chat`;

/** `https://host` (used for the broadcasting auth endpoint, which is returned as an absolute path). */
export const SUPPORT_API_ORIGIN = (() => {
  try {
    return new URL(RAW_API).origin;
  } catch {
    return "";
  }
})();

export const SUPPORT_SESSION_KEY = "hh_support_session";

export const POLL_ACTIVE_MS = 5_000;
export const POLL_SAFETY_MS = 30_000;
export const POLL_UNREAD_MS = 45_000;
export const RATE_LIMIT_BACKOFF_MS = 60_000;

export const MAX_IMAGE_BYTES = 10 * 1024 * 1024;
export const MAX_IMAGE_SIDE = 4096;
export const MAX_VOICE_SECONDS = 300;
export const MAX_VOICE_BYTES = 15 * 1024 * 1024;
export const MAX_TEXT_LENGTH = 5000;
