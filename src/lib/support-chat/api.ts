import { SUPPORT_CHAT_BASE } from "./config";
import { getSupportAuthToken } from "./auth";
import { getSessionId } from "./session";
import type {
  MessagesPage,
  SupportActor,
  SupportMe,
  SupportMessage,
  SupportRealtimeConfig,
  SupportTicket,
  TicketsPage,
} from "./types";

export class SupportApiError extends Error {
  status: number;
  errorCode: string | null;
  errors: Record<string, string[]> | null;
  network: boolean;

  constructor(
    message: string,
    status: number,
    errorCode: string | null = null,
    errors: Record<string, string[]> | null = null,
    network = false,
  ) {
    super(message);
    this.name = "SupportApiError";
    this.status = status;
    this.errorCode = errorCode;
    this.errors = errors;
    this.network = network;
  }
}

export type ActorMode =
  /** Bearer if signed in, otherwise the visitor session. Never both. */
  | "auto"
  /** Send both (only for `POST link`). */
  | "both"
  /** Bearer only. */
  | "client";

export interface ActorInfo {
  actor: SupportActor | null;
  token: string | null;
  sessionId: string | null;
}

/** Signed-in client wins. A guest session is only used when there is no token at all. */
export function resolveActor(): ActorInfo {
  const token = getSupportAuthToken();
  if (token) return { actor: "client", token, sessionId: null };
  const sessionId = getSessionId();
  if (sessionId) return { actor: "guest", token: null, sessionId };
  return { actor: null, token: null, sessionId: null };
}

export function actorHeaders(mode: ActorMode = "auto"): Record<string, string> {
  const token = getSupportAuthToken();
  const sessionId = getSessionId();
  const headers: Record<string, string> = {};
  if (mode === "both") {
    if (token) headers.Authorization = `Bearer ${token}`;
    if (sessionId) headers["X-Support-Session"] = sessionId;
    return headers;
  }
  if (token) {
    headers.Authorization = `Bearer ${token}`;
    return headers;
  }
  if (mode === "auto" && sessionId) headers["X-Support-Session"] = sessionId;
  return headers;
}

interface RequestOptions {
  method?: "GET" | "POST" | "DELETE";
  query?: Record<string, string | number | null | undefined>;
  json?: unknown;
  form?: FormData;
  mode?: ActorMode;
  /** Visitor session id to send explicitly (POST/DELETE session). */
  sessionOverride?: string;
  signal?: AbortSignal;
  language: string;
}

async function request<T>(path: string, options: RequestOptions): Promise<{ status: number; data: T; message?: string }> {
  const url = new URL(`${SUPPORT_CHAT_BASE}/${path}`);
  Object.entries(options.query ?? {}).forEach(([key, value]) => {
    if (value === undefined || value === null || value === "") return;
    url.searchParams.set(key, String(value));
  });

  const headers: Record<string, string> = {
    Accept: "application/json",
    language: options.language,
    ...(options.sessionOverride ? { "X-Support-Session": options.sessionOverride } : actorHeaders(options.mode ?? "auto")),
  };
  if (options.json !== undefined) headers["Content-Type"] = "application/json";

  let response: Response;
  try {
    response = await fetch(url.toString(), {
      method: options.method ?? "GET",
      headers,
      body: options.form ?? (options.json !== undefined ? JSON.stringify(options.json) : undefined),
      cache: "no-store",
      credentials: "omit",
      signal: options.signal,
    });
  } catch (error) {
    if ((error as Error)?.name === "AbortError") throw error;
    throw new SupportApiError("network", 0, "network_error", null, true);
  }

  const payload = await response.json().catch(() => ({}));
  if (!response.ok) {
    throw new SupportApiError(
      typeof payload?.message === "string" ? payload.message : `HTTP ${response.status}`,
      response.status,
      typeof payload?.error_code === "string" ? payload.error_code : null,
      payload?.errors && typeof payload.errors === "object" ? payload.errors : null,
    );
  }
  return { status: response.status, data: (payload?.data ?? payload) as T, message: payload?.message };
}

export function createSupportApi(language: string) {
  const base = { language };
  return {
    me: (mode: ActorMode = "auto", signal?: AbortSignal) =>
      request<SupportMe>("me", { ...base, mode, signal }).then((r) => r.data),

    config: (signal?: AbortSignal) =>
      request<SupportRealtimeConfig>("config", { ...base, signal }).then((r) => r.data),

    unreadCount: (signal?: AbortSignal) =>
      request<{ unread_count: number }>("unread-count", { ...base, signal }).then((r) => r.data.unread_count ?? 0),

    startSession: (input: {
      session_id: string;
      phone: string;
      name?: string;
      page_url?: string;
      referrer?: string;
      utm?: Record<string, string>;
      company?: string;
    }) =>
      request<{ guest: { name: string | null; phone: string | null }; ticket: SupportTicket | null }>("session", {
        ...base,
        method: "POST",
        json: input,
        sessionOverride: input.session_id,
        mode: "auto",
      }).then((r) => r.data),

    // DELETE needs the visitor header even when a Bearer token is present (doc 4.3).
    endSession: () => {
      const sessionOverride = getSessionId();
      if (!sessionOverride) return Promise.resolve(null);
      return request<unknown>("session", { ...base, method: "DELETE", sessionOverride });
    },

    link: () =>
      request<{ linked_tickets: number; ticket: SupportTicket | null }>("link", {
        ...base,
        method: "POST",
        json: {},
        mode: "both",
      }).then((r) => r.data),

    tickets: (query: { cursor?: string | null; limit?: number } = {}, signal?: AbortSignal) =>
      request<TicketsPage>("tickets", { ...base, query, signal }).then((r) => r.data),

    activeTicket: (signal?: AbortSignal) =>
      request<{ ticket: SupportTicket | null }>("tickets/active", { ...base, signal }).then((r) => r.data.ticket),

    createTicket: () =>
      request<{ ticket: SupportTicket } | SupportTicket>("tickets", { ...base, method: "POST", json: {} }).then((r) => {
        const data = r.data as { ticket?: SupportTicket } & SupportTicket;
        return (data.ticket ?? data) as SupportTicket;
      }),

    ticket: (id: number, signal?: AbortSignal) =>
      request<{ ticket: SupportTicket } | SupportTicket>(`tickets/${id}`, { ...base, signal }).then((r) => {
        const data = r.data as { ticket?: SupportTicket } & SupportTicket;
        return (data.ticket ?? data) as SupportTicket;
      }),

    messages: (id: number, query: { cursor?: string | null; limit?: number } = {}, signal?: AbortSignal) =>
      request<MessagesPage>(`tickets/${id}/messages`, { ...base, query: { limit: 30, ...query }, signal }).then((r) => r.data),

    markRead: (id: number, lastReadMessageId: number) =>
      request<{ ticket: SupportTicket } | SupportTicket>(`tickets/${id}/read`, {
        ...base,
        method: "POST",
        json: { last_read_message_id: lastReadMessageId },
      }).then((r) => {
        const data = r.data as { ticket?: SupportTicket } & SupportTicket;
        return (data.ticket ?? data) as SupportTicket;
      }),

    requestClose: (id: number) =>
      request<{ ticket: SupportTicket } | SupportTicket>(`tickets/${id}/close-request`, { ...base, method: "POST", json: {} }).then(
        (r) => {
          const data = r.data as { ticket?: SupportTicket } & SupportTicket;
          return (data.ticket ?? data) as SupportTicket;
        },
      ),

    sendText: (id: number, input: { type: "text" | "location"; body: string; client_message_id: string }) =>
      request<{ message: SupportMessage } | SupportMessage>(`tickets/${id}/messages`, { ...base, method: "POST", json: input }).then(
        (r) => unwrapMessage(r.data),
      ),

    sendMedia: (
      id: number,
      input: {
        type: "image" | "voice";
        client_message_id: string;
        file: Blob;
        fileName: string;
        metadata?: Record<string, string | number>;
      },
    ) => {
      const form = new FormData();
      form.append("type", input.type);
      form.append("client_message_id", input.client_message_id);
      form.append("file", input.file, input.fileName);
      Object.entries(input.metadata ?? {}).forEach(([key, value]) => form.append(`metadata[${key}]`, String(value)));
      // No Content-Type header: the browser sets the multipart boundary.
      return request<{ message: SupportMessage } | SupportMessage>(`tickets/${id}/messages/media`, {
        ...base,
        method: "POST",
        form,
      }).then((r) => unwrapMessage(r.data));
    },

    deleteMessage: (ticketId: number, messageId: number) =>
      request<{ message?: SupportMessage } | SupportMessage>(`tickets/${ticketId}/messages/${messageId}`, {
        ...base,
        method: "DELETE",
      }).then((r) => unwrapMessage(r.data)),
  };
}

function unwrapMessage(data: unknown): SupportMessage {
  const value = data as Partial<SupportMessage> & { message?: SupportMessage };
  return (value && typeof value.id === "number" ? value : value?.message) as SupportMessage;
}

export type SupportApi = ReturnType<typeof createSupportApi>;
