"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { createSupportApi, resolveActor, SupportApiError } from "@/lib/support-chat/api";
import { getSupportAuthToken, subscribeSupportAuth } from "@/lib/support-chat/auth";
import {
  POLL_ACTIVE_MS,
  POLL_SAFETY_MS,
  POLL_UNREAD_MS,
  RATE_LIMIT_BACKOFF_MS,
} from "@/lib/support-chat/config";
import { connectRealtime, type RealtimeConnection } from "@/lib/support-chat/realtime";
import {
  clearSessionId,
  getOrCreateSessionId,
  getSessionId,
  newClientMessageId,
  subscribeSession,
} from "@/lib/support-chat/session";
import { ImageError, pickVoiceMime, prepareImage } from "@/lib/support-chat/media";
import type {
  PendingMessage,
  SupportActor,
  SupportMessage,
  SupportRealtimeConfig,
  SupportTicket,
} from "@/lib/support-chat/types";

export type ChatView = "chat" | "form" | "history" | "archive";
export type ChatNotice =
  | "rateLimited"
  | "genericError"
  | "sessionEnded"
  | "earlierChat"
  | "imageUnsupported"
  | "imageTooLarge"
  | "imageFailed"
  | "locationDenied"
  | "micDenied"
  | "closeRequested"
  | null;

export interface FormErrors {
  phone?: string;
  name?: string;
  general?: string;
}

export interface SupportChatState {
  booted: boolean;
  actor: SupportActor | null;
  guest: { name: string | null; phone: string | null } | null;
  ticket: SupportTicket | null;
  messages: SupportMessage[];
  olderCursor: string | null;
  pending: PendingMessage[];
  unread: number;
  view: ChatView;
  history: SupportTicket[];
  historyLoading: boolean;
  archiveTicket: SupportTicket | null;
  archiveMessages: SupportMessage[];
  connected: boolean;
  online: boolean;
  busy: boolean;
  notice: ChatNotice;
}

const INITIAL: SupportChatState = {
  booted: false,
  actor: null,
  guest: null,
  ticket: null,
  messages: [],
  olderCursor: null,
  pending: [],
  unread: 0,
  view: "chat",
  history: [],
  historyLoading: false,
  archiveTicket: null,
  archiveMessages: [],
  connected: false,
  online: true,
  busy: false,
  notice: null,
};

/** Merge by message id, newest last. Never append blindly. */
export function mergeMessages(prev: SupportMessage[], incoming: SupportMessage[]): SupportMessage[] {
  if (incoming.length === 0) return prev;
  const map = new Map<number, SupportMessage>();
  prev.forEach((m) => map.set(m.id, m));
  incoming.forEach((m) => {
    const existing = map.get(m.id);
    // A deleted tombstone must never be overwritten by a stale copy.
    map.set(m.id, existing?.is_deleted && !m.is_deleted ? existing : m);
  });
  return [...map.values()].sort((a, b) => a.id - b.id);
}

function readUtm(): Record<string, string> | undefined {
  try {
    const params = new URLSearchParams(window.location.search);
    const utm: Record<string, string> = {};
    (["source", "medium", "campaign", "term", "content"] as const).forEach((key) => {
      const value = params.get(`utm_${key}`);
      if (value) utm[key] = value.slice(0, 150);
    });
    return Object.keys(utm).length ? utm : undefined;
  } catch {
    return undefined;
  }
}

function httpUrlOrUndefined(value: string | undefined): string | undefined {
  if (!value) return undefined;
  return /^https?:\/\//i.test(value) && value.length <= 2048 ? value : undefined;
}

export function useSupportChat(language: "ar" | "en") {
  const api = useMemo(() => createSupportApi(language), [language]);
  const [state, setState] = useState<SupportChatState>(INITIAL);
  const [open, setOpenState] = useState(false);
  const [draft, setDraft] = useState("");
  const stateRef = useRef(state);
  stateRef.current = state;
  const openRef = useRef(open);
  openRef.current = open;

  const configRef = useRef<SupportRealtimeConfig | null>(null);
  const realtimeRef = useRef<RealtimeConnection | null>(null);
  const backoffUntil = useRef(0);
  const submitting = useRef(false);
  const bootstrapSeq = useRef(0);
  const previousActor = useRef<SupportActor | null>(null);

  const patch = useCallback((next: Partial<SupportChatState>) => setState((prev) => ({ ...prev, ...next })), []);

  const disconnectRealtime = useCallback(() => {
    realtimeRef.current?.disconnect();
    realtimeRef.current = null;
    setState((prev) => (prev.connected ? { ...prev, connected: false } : prev));
  }, []);

  /** Drops every trace of the conversation from memory and the UI. */
  const resetAll = useCallback(
    (notice: ChatNotice = null) => {
      disconnectRealtime();
      configRef.current = null;
      setState((prev) => {
        prev.pending.forEach((p) => p.previewUrl && URL.revokeObjectURL(p.previewUrl));
        return { ...INITIAL, booted: true, online: prev.online, notice };
      });
      setDraft("");
    },
    [disconnectRealtime],
  );

  const handleError = useCallback(
    (error: unknown): "reset" | "handled" => {
      if (error instanceof SupportApiError) {
        if (error.status === 429) {
          backoffUntil.current = Date.now() + RATE_LIMIT_BACKOFF_MS;
          patch({ notice: "rateLimited" });
          return "handled";
        }
        if (error.status === 401) {
          if (error.errorCode === "unauthenticated") {
            // Never fall back to the guest session. The website's login owns the logout.
            resetAll();
            return "reset";
          }
          // session_required / invalid_session / session_expired
          clearSessionId();
          resetAll(error.errorCode === "session_required" ? null : "sessionEnded");
          return "reset";
        }
        if (error.network) return "handled";
      }
      patch({ notice: "genericError" });
      return "handled";
    },
    [patch, resetAll],
  );

  /* ------------------------------ loading ------------------------------ */

  const loadMessages = useCallback(
    async (ticketId: number, mode: "replace" | "merge" = "merge") => {
      const page = await api.messages(ticketId, { limit: 30 });
      setState((prev) => {
        if (prev.ticket?.id !== ticketId) return prev;
        const incoming = page.messages ?? [];
        const confirmed = new Set(incoming.map((m) => m.client_message_id).filter(Boolean));
        const pending = prev.pending.filter((p) => {
          const gone = confirmed.has(p.localId);
          if (gone && p.previewUrl) URL.revokeObjectURL(p.previewUrl);
          return !gone;
        });
        return {
          ...prev,
          messages: mode === "replace" ? mergeMessages([], incoming) : mergeMessages(prev.messages, incoming),
          olderCursor: mode === "replace" || !prev.olderCursor ? page.next_cursor ?? null : prev.olderCursor,
          pending,
        };
      });
    },
    [api],
  );

  const refresh = useCallback(async () => {
    const current = stateRef.current;
    if (!current.ticket || Date.now() < backoffUntil.current) return;
    try {
      const [ticket] = await Promise.all([api.ticket(current.ticket.id), loadMessages(current.ticket.id)]);
      setState((prev) => (prev.ticket?.id === ticket.id ? { ...prev, ticket, unread: ticket.unread_count } : prev));
    } catch (error) {
      if (error instanceof SupportApiError && error.status === 404) {
        void bootstrapRef.current?.();
        return;
      }
      handleError(error);
    }
  }, [api, handleError, loadMessages]);

  const bootstrapRef = useRef<(() => Promise<void>) | null>(null);

  /** `GET me`, then restore the conversation. No request at all for a brand new visitor. */
  const bootstrap = useCallback(async () => {
    const seq = ++bootstrapSeq.current;
    const actorInfo = resolveActor();
    if (!actorInfo.actor) {
      previousActor.current = null;
      setState((prev) => ({ ...INITIAL, booted: true, online: prev.online, view: "form" }));
      return;
    }
    try {
      // After login, `GET me` must use the Bearer token only.
      const me = await api.me(actorInfo.actor === "client" ? "client" : "auto");
      if (seq !== bootstrapSeq.current) return;
      previousActor.current = me.actor;
      let ticket = me.ticket;
      if (!ticket) {
        // `me` returns null when the last ticket is closed: show it again from the list.
        const page = await api.tickets({ limit: 1 }).catch(() => null);
        ticket = page?.tickets?.[0] ?? null;
      }
      setState((prev) => ({
        ...prev,
        booted: true,
        actor: me.actor,
        guest: me.guest,
        ticket,
        unread: ticket?.unread_count ?? me.unread_count ?? 0,
        view: me.actor === "guest" && !ticket && !me.guest?.phone ? "form" : "chat",
      }));
      if (ticket) await loadMessages(ticket.id, "replace");
    } catch (error) {
      if (seq !== bootstrapSeq.current) return;
      if (handleError(error) === "handled") setState((prev) => ({ ...prev, booted: true }));
    }
  }, [api, handleError, loadMessages]);
  bootstrapRef.current = bootstrap;

  /* ------------------------------ lifecycle ------------------------------ */

  useEffect(() => {
    void bootstrap();
    return () => {
      bootstrapSeq.current++;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Online / offline
  useEffect(() => {
    const on = () => {
      patch({ online: true });
      void refresh();
    };
    const off = () => patch({ online: false });
    patch({ online: navigator.onLine });
    window.addEventListener("online", on);
    window.addEventListener("offline", off);
    return () => {
      window.removeEventListener("online", on);
      window.removeEventListener("offline", off);
    };
  }, [patch, refresh]);

  // Another tab ended the chat, started one, or logged out.
  useEffect(
    () =>
      subscribeSession(() => {
        const current = stateRef.current;
        const stored = getSessionId();
        if (current.actor === "guest" && !stored) {
          resetAll();
          return;
        }
        if (!current.actor && stored) void bootstrap();
      }),
    [bootstrap, resetAll],
  );

  // Website login / logout.
  useEffect(
    () =>
      subscribeSupportAuth(() => {
        const token = getSupportAuthToken();
        if (!token) {
          // Logout: nothing may stay on screen or in storage, and no socket stays connected.
          clearSessionId();
          resetAll();
          return;
        }
        void (async () => {
          const sessionId = getSessionId();
          if (sessionId) {
            try {
              await api.link();
              clearSessionId();
            } catch (error) {
              if (error instanceof SupportApiError) {
                if (error.status === 422 && error.errorCode === "phone_mismatch") {
                  await api.endSession().catch(() => undefined);
                  clearSessionId();
                } else if (error.status === 409 && error.errorCode === "client_has_open_ticket") {
                  await api.endSession().catch(() => undefined);
                  clearSessionId();
                  patch({ notice: "earlierChat" });
                } else if (error.status === 401 && (error.errorCode === "invalid_session" || error.errorCode === "session_expired")) {
                  clearSessionId();
                }
                // 401 unauthenticated, network, 5xx: keep the id, it is safe to retry later.
              }
            }
          }
          disconnectRealtime();
          configRef.current = null;
          await bootstrap();
        })();
      }),
    [api, bootstrap, disconnectRealtime, patch, resetAll],
  );

  /* ------------------------------ polling ------------------------------ */

  const isVisible = () => typeof document === "undefined" || document.visibilityState === "visible";

  // Chat open: 5 s polling while the socket is down, a 30 s safety refresh while it is up.
  useEffect(() => {
    if (!open || !state.ticket) return;
    const delay = state.connected ? POLL_SAFETY_MS : POLL_ACTIVE_MS;
    const timer = window.setInterval(() => {
      if (isVisible()) void refresh();
    }, delay);
    const onVisible = () => {
      if (isVisible()) void refresh();
    };
    document.addEventListener("visibilitychange", onVisible);
    return () => {
      window.clearInterval(timer);
      document.removeEventListener("visibilitychange", onVisible);
    };
  }, [open, state.ticket?.id, state.connected, refresh]);

  // Chat closed but a chat exists: unread badge every 45 s. This also keeps the visitor "online" for agents.
  useEffect(() => {
    if (open || !state.actor || (!state.ticket && state.actor === "guest" && !getSessionId())) return;
    const timer = window.setInterval(async () => {
      if (Date.now() < backoffUntil.current) return;
      try {
        const count = await api.unreadCount();
        setState((prev) => ({ ...prev, unread: count }));
      } catch (error) {
        handleError(error);
      }
    }, POLL_UNREAD_MS);
    return () => window.clearInterval(timer);
  }, [open, state.actor, state.ticket?.id, api, handleError]);

  // Realtime
  useEffect(() => {
    const ticketId = state.ticket?.id;
    if (!open || !ticketId || !state.actor) return;
    let cancelled = false;
    (async () => {
      try {
        if (!configRef.current) configRef.current = await api.config();
        if (cancelled || !configRef.current.enabled) return;
        const connection = await connectRealtime(configRef.current, ticketId, {
          onMessage: (message) =>
            setState((prev) => {
              if (prev.ticket?.id !== message.conversation_id) return prev;
              const pending = prev.pending.filter((p) => {
                const gone = p.localId === message.client_message_id;
                if (gone && p.previewUrl) URL.revokeObjectURL(p.previewUrl);
                return !gone;
              });
              return { ...prev, messages: mergeMessages(prev.messages, [message]), pending };
            }),
          onTicket: (ticket) =>
            setState((prev) => (prev.ticket?.id === ticket.id ? { ...prev, ticket: { ...prev.ticket, ...ticket } } : prev)),
          onRead: (payload) => {
            if (payload.reader_role !== "support" || !payload.last_read_message_id) return;
            setState((prev) =>
              prev.ticket
                ? {
                    ...prev,
                    ticket: {
                      ...prev.ticket,
                      counterpart_last_read_message_id: Math.max(
                        prev.ticket.counterpart_last_read_message_id ?? 0,
                        payload.last_read_message_id!,
                      ),
                    },
                  }
                : prev,
            );
          },
          onConnection: (connected) => {
            setState((prev) => (prev.connected === connected ? prev : { ...prev, connected }));
            if (connected) void refresh();
          },
        });
        if (cancelled) {
          connection?.disconnect();
          return;
        }
        realtimeRef.current = connection;
      } catch {
        // Realtime is best effort: polling keeps the chat working.
      }
    })();
    return () => {
      cancelled = true;
      disconnectRealtime();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, state.ticket?.id, state.actor]);

  // Mark support messages read while the thread is open and visible.
  const lastReadSent = useRef(0);
  useEffect(() => {
    const { ticket, messages, view } = state;
    if (!open || view !== "chat" || !ticket || !isVisible()) return;
    const lastSupport = [...messages].reverse().find((m) => m.sender_type === "support");
    if (!lastSupport || lastSupport.id <= lastReadSent.current) return;
    if (ticket.unread_count === 0 && lastSupport.read_at) return;
    lastReadSent.current = lastSupport.id;
    api
      .markRead(ticket.id, lastSupport.id)
      .then((updated) =>
        setState((prev) => (prev.ticket?.id === updated.id ? { ...prev, ticket: { ...prev.ticket, ...updated }, unread: updated.unread_count } : prev)),
      )
      .catch(() => {
        lastReadSent.current = 0;
      });
  }, [open, state.messages, state.ticket?.id, state.view, api]);

  /* ------------------------------ actions ------------------------------ */

  const setOpen = useCallback(
    (value: boolean) => {
      setOpenState(value);
      if (!value) return;
      const current = stateRef.current;
      patch({ notice: null });
      if (!current.booted) void bootstrap();
      // Known visitor or client without a ticket: create (or reuse) the open one now.
      if (current.actor && current.booted && !current.ticket) void startNewChat();
      if (!current.actor) patch({ view: "form" });
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [patch, bootstrap],
  );

  const startNewChat = useCallback(async () => {
    if (submitting.current) return;
    submitting.current = true;
    patch({ busy: true, notice: null });
    try {
      const ticket = await api.createTicket();
      lastReadSent.current = 0;
      setState((prev) => ({ ...prev, ticket, messages: [], olderCursor: null, unread: ticket.unread_count, view: "chat", busy: false }));
      await loadMessages(ticket.id, "replace");
    } catch (error) {
      patch({ busy: false });
      handleError(error);
    } finally {
      submitting.current = false;
    }
  }, [api, handleError, loadMessages, patch]);

  const submitForm = useCallback(
    async (input: { phone: string; name: string; company: string }): Promise<FormErrors | null> => {
      if (submitting.current) return null; // a double click must create one conversation
      submitting.current = true;
      patch({ busy: true, notice: null });
      const base = {
        phone: input.phone,
        name: input.name.trim() || undefined,
        page_url: httpUrlOrUndefined(window.location.href),
        referrer: httpUrlOrUndefined(document.referrer || undefined),
        utm: readUtm(),
        company: input.company,
      };
      // Any bootstrap still in flight belongs to the previous (empty) state: drop its result.
      bootstrapSeq.current++;
      try {
        let result;
        try {
          result = await api.startSession({ ...base, session_id: getOrCreateSessionId() });
        } catch (error) {
          if (error instanceof SupportApiError && error.status === 401 && error.errorCode === "session_expired") {
            clearSessionId();
            result = await api.startSession({ ...base, session_id: getOrCreateSessionId() });
          } else {
            throw error;
          }
        }
        lastReadSent.current = 0;
        previousActor.current = "guest";
        setState((prev) => ({
          ...prev,
          booted: true,
          actor: "guest",
          guest: result.guest,
          ticket: result.ticket,
          unread: result.ticket?.unread_count ?? 0,
          messages: result.ticket && prev.ticket?.id === result.ticket.id ? prev.messages : [],
          view: "chat",
          busy: false,
        }));
        if (result.ticket) await loadMessages(result.ticket.id, "replace");
        return null;
      } catch (error) {
        patch({ busy: false });
        if (error instanceof SupportApiError) {
          if (error.status === 422) {
            return {
              phone: error.errors?.phone?.[0] ?? error.errors?.session_id?.[0],
              name: error.errors?.name?.[0],
              general: error.errors?.company?.[0] ?? (error.errors?.phone || error.errors?.name ? undefined : error.message),
            };
          }
          if (error.status === 429) {
            backoffUntil.current = Date.now() + RATE_LIMIT_BACKOFF_MS;
            return { general: "rateLimited" };
          }
          if (error.network) return { general: "offline" };
        }
        return { general: "genericError" };
      } finally {
        submitting.current = false;
      }
    },
    [api, loadMessages, patch],
  );

  /** Sends one pending message. The same `client_message_id` is reused on every retry. */
  const dispatchPending = useCallback(
    async (pendingMessage: PendingMessage) => {
      const ticket = stateRef.current.ticket;
      if (!ticket) return;
      setState((prev) => ({
        ...prev,
        pending: prev.pending.map((p) => (p.localId === pendingMessage.localId ? { ...p, status: "sending" } : p)),
      }));
      try {
        const message =
          pendingMessage.type === "text" || pendingMessage.type === "location"
            ? await api.sendText(ticket.id, {
                type: pendingMessage.type,
                body: pendingMessage.body ?? "",
                client_message_id: pendingMessage.localId,
              })
            : await api.sendMedia(ticket.id, {
                type: pendingMessage.type,
                client_message_id: pendingMessage.localId,
                file: pendingMessage.file as Blob,
                fileName: pendingMessage.fileName ?? "file",
                metadata: pendingMessage.metadata,
              });
        setState((prev) => {
          if (pendingMessage.previewUrl) URL.revokeObjectURL(pendingMessage.previewUrl);
          return {
            ...prev,
            messages: message ? mergeMessages(prev.messages, [message]) : prev.messages,
            pending: prev.pending.filter((p) => p.localId !== pendingMessage.localId),
          };
        });
      } catch (error) {
        if (error instanceof SupportApiError && error.status === 422 && error.errorCode === "ticket_closed") {
          // Nothing was stored. Keep the typed text so the visitor can start a new chat and send it.
          setState((prev) => ({
            ...prev,
            pending: prev.pending.filter((p) => p.localId !== pendingMessage.localId),
            ticket: prev.ticket ? { ...prev.ticket, status: "closed", can_send: false } : prev.ticket,
          }));
          if (pendingMessage.type === "text" && pendingMessage.body) setDraft((current) => current || pendingMessage.body || "");
          void refresh();
          return;
        }
        if (error instanceof SupportApiError && error.status === 401 && error.errorCode !== "unauthenticated") {
          handleError(error);
          return;
        }
        if (error instanceof SupportApiError && error.status === 429) {
          backoffUntil.current = Date.now() + RATE_LIMIT_BACKOFF_MS;
          patch({ notice: "rateLimited" });
        }
        setState((prev) => ({
          ...prev,
          pending: prev.pending.map((p) => (p.localId === pendingMessage.localId ? { ...p, status: "failed" } : p)),
        }));
      }
    },
    [api, handleError, patch, refresh],
  );

  const enqueue = useCallback(
    (pendingMessage: PendingMessage) => {
      setState((prev) => ({ ...prev, pending: [...prev.pending, pendingMessage] }));
      void dispatchPending(pendingMessage);
    },
    [dispatchPending],
  );

  const sendText = useCallback(
    (text: string) => {
      const body = text.trim();
      if (!body || !stateRef.current.ticket?.can_send) return;
      setDraft("");
      enqueue({ localId: newClientMessageId(), type: "text", body, status: "sending", createdAt: new Date().toISOString() });
    },
    [enqueue],
  );

  const sendLocation = useCallback(() => {
    if (!stateRef.current.ticket?.can_send || !navigator.geolocation) {
      patch({ notice: "locationDenied" });
      return;
    }
    navigator.geolocation.getCurrentPosition(
      (position) => {
        const body = `${position.coords.latitude.toFixed(6)},${position.coords.longitude.toFixed(6)}`;
        enqueue({ localId: newClientMessageId(), type: "location", body, status: "sending", createdAt: new Date().toISOString() });
      },
      () => patch({ notice: "locationDenied" }),
      { enableHighAccuracy: false, timeout: 10_000, maximumAge: 60_000 },
    );
  }, [enqueue, patch]);

  const sendImage = useCallback(
    async (file: File) => {
      if (!stateRef.current.ticket?.can_send) return;
      try {
        const prepared = await prepareImage(file);
        enqueue({
          localId: newClientMessageId(),
          type: "image",
          file: prepared.blob,
          fileName: prepared.fileName,
          previewUrl: URL.createObjectURL(prepared.blob),
          metadata: { width: prepared.width, height: prepared.height },
          status: "sending",
          createdAt: new Date().toISOString(),
        });
      } catch (error) {
        const reason = error instanceof ImageError ? error.reason : "decode_failed";
        patch({ notice: reason === "unsupported" ? "imageUnsupported" : reason === "too_large" ? "imageTooLarge" : "imageFailed" });
      }
    },
    [enqueue, patch],
  );

  const sendVoice = useCallback(
    (blob: Blob, ext: string, seconds: number) => {
      if (!stateRef.current.ticket?.can_send) return;
      enqueue({
        localId: newClientMessageId(),
        type: "voice",
        file: blob,
        fileName: `voice.${ext}`,
        previewUrl: URL.createObjectURL(blob),
        metadata: { duration_seconds: Math.min(300, Math.max(1, Math.ceil(seconds))) },
        status: "sending",
        createdAt: new Date().toISOString(),
      });
    },
    [enqueue],
  );

  const retry = useCallback(
    (localId: string) => {
      const found = stateRef.current.pending.find((p) => p.localId === localId);
      if (found) void dispatchPending(found);
    },
    [dispatchPending],
  );

  const discard = useCallback((localId: string) => {
    setState((prev) => {
      const found = prev.pending.find((p) => p.localId === localId);
      if (found?.previewUrl) URL.revokeObjectURL(found.previewUrl);
      return { ...prev, pending: prev.pending.filter((p) => p.localId !== localId) };
    });
  }, []);

  const deleteMessage = useCallback(
    async (messageId: number) => {
      const ticket = stateRef.current.ticket;
      if (!ticket) return;
      try {
        const tombstone = await api.deleteMessage(ticket.id, messageId);
        if (tombstone?.id) setState((prev) => ({ ...prev, messages: mergeMessages(prev.messages, [tombstone]) }));
        else await loadMessages(ticket.id);
      } catch (error) {
        if (error instanceof SupportApiError && error.status === 422 && error.errorCode === "invalid_message") {
          void loadMessages(ticket.id);
          return;
        }
        handleError(error);
      }
    },
    [api, handleError, loadMessages],
  );

  const requestClose = useCallback(async () => {
    const ticket = stateRef.current.ticket;
    if (!ticket) return;
    try {
      const updated = await api.requestClose(ticket.id);
      setState((prev) => ({ ...prev, ticket: { ...prev.ticket!, ...updated }, notice: "closeRequested" }));
    } catch (error) {
      if (error instanceof SupportApiError && error.status === 422 && error.errorCode === "ticket_closed") void refresh();
      else handleError(error);
    }
  }, [api, handleError, refresh]);

  const loadOlder = useCallback(async () => {
    const { ticket, olderCursor } = stateRef.current;
    if (!ticket || !olderCursor) return;
    try {
      const page = await api.messages(ticket.id, { cursor: olderCursor, limit: 30 });
      setState((prev) => ({ ...prev, messages: mergeMessages(prev.messages, page.messages ?? []), olderCursor: page.next_cursor ?? null }));
    } catch (error) {
      handleError(error);
    }
  }, [api, handleError]);

  /** Visitor "End chat on this device": the ticket stays open for the team. */
  const endOnThisDevice = useCallback(async () => {
    try {
      await api.endSession();
    } catch {
      // The id is deleted locally either way.
    }
    clearSessionId();
    resetAll();
    patch({ view: "form" });
  }, [api, patch, resetAll]);

  const showForm = useCallback(() => patch({ view: "form", notice: null }), [patch]);
  const showChat = useCallback(() => patch({ view: "chat", archiveTicket: null, archiveMessages: [] }), [patch]);

  const showHistory = useCallback(async () => {
    patch({ view: "history", historyLoading: true });
    try {
      const page = await api.tickets({ limit: 50 });
      patch({ history: page.tickets ?? [], historyLoading: false });
    } catch (error) {
      patch({ historyLoading: false });
      handleError(error);
    }
  }, [api, handleError, patch]);

  /** Read-only view of an older ticket. */
  const openArchive = useCallback(
    async (ticket: SupportTicket) => {
      if (stateRef.current.ticket?.id === ticket.id) {
        patch({ view: "chat" });
        return;
      }
      patch({ view: "archive", archiveTicket: ticket, archiveMessages: [] });
      try {
        const page = await api.messages(ticket.id, { limit: 50 });
        patch({ archiveMessages: mergeMessages([], page.messages ?? []) });
      } catch (error) {
        handleError(error);
      }
    },
    [api, handleError, patch],
  );

  const dismissNotice = useCallback(() => patch({ notice: null }), [patch]);

  const voiceMime = useCallback(() => pickVoiceMime(stateRef.current.actor !== "client"), []);

  // Clean up on unmount: no socket may outlive the widget.
  useEffect(() => () => disconnectRealtime(), [disconnectRealtime]);

  const unreadBadge = open && isVisible() && state.view === "chat" ? 0 : state.unread;

  return {
    state,
    open,
    setOpen,
    draft,
    setDraft,
    unreadBadge,
    submitForm,
    startNewChat,
    sendText,
    sendLocation,
    sendImage,
    sendVoice,
    retry,
    discard,
    deleteMessage,
    requestClose,
    loadOlder,
    endOnThisDevice,
    showForm,
    showChat,
    showHistory,
    openArchive,
    dismissNotice,
    voiceMime,
    refresh,
  };
}

export type SupportChatController = ReturnType<typeof useSupportChat>;
