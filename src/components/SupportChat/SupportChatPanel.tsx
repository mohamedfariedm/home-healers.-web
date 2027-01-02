"use client";

import { ArrowLeft, ChevronDown, History, Maximize2, MoreVertical, Minimize2, Pencil, LogOut, MessageSquareX, X } from "lucide-react";
import { useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { MessageBubble, PendingBubble } from "./MessageBubble";
import Composer from "./Composer";
import PhoneForm from "./PhoneForm";
import type { SupportChatController } from "./use-support-chat";
import type { SupportMessage, SupportTicket } from "@/lib/support-chat/types";
import { translateSupport, type SupportChatKey, type SupportChatLocale } from "@/translations/support-chat";

const NOTICE_KEY: Record<string, SupportChatKey> = {
  rateLimited: "rateLimited",
  genericError: "genericError",
  sessionEnded: "sessionEnded",
  earlierChat: "earlierChat",
  imageUnsupported: "imageUnsupported",
  imageTooLarge: "imageTooLarge",
  imageFailed: "imageFailed",
  locationDenied: "locationDenied",
  micDenied: "micDenied",
  closeRequested: "closeRequested",
};

function Thread({
  chat,
  locale,
  messages,
  ticket,
  readOnly,
}: {
  chat: SupportChatController;
  locale: SupportChatLocale;
  messages: SupportMessage[];
  ticket: SupportTicket | null;
  readOnly: boolean;
}) {
  const t = (key: SupportChatKey) => translateSupport(locale, key);
  const scroller = useRef<HTMLDivElement>(null);
  const stick = useRef(true);
  const { pending, olderCursor } = chat.state;
  const shownPending = readOnly ? [] : pending;
  const lastId = messages[messages.length - 1]?.id;

  useLayoutEffect(() => {
    const el = scroller.current;
    if (el && stick.current) el.scrollTop = el.scrollHeight;
  }, [lastId, shownPending.length, ticket?.id]);

  const readUpTo = ticket?.counterpart_last_read_message_id ?? 0;

  return (
    <div
      ref={scroller}
      onScroll={(event) => {
        const el = event.currentTarget;
        stick.current = el.scrollHeight - el.scrollTop - el.clientHeight < 80;
      }}
      className="flex flex-1 flex-col gap-3 overflow-y-auto bg-surface-subtle px-3 py-4"
      role="log"
      aria-live="polite"
    >
      {!readOnly && olderCursor && (
        <button
          type="button"
          onClick={() => {
            stick.current = false;
            void chat.loadOlder();
          }}
          className="mx-auto rounded-full border border-line bg-white px-3 py-1 text-xs text-ink-soft hover:bg-brand-50"
        >
          {t("loadOlder")}
        </button>
      )}
      {messages.map((message) => (
        <MessageBubble
          key={message.id}
          message={message}
          locale={locale}
          seen={message.sender_type === "client" && message.id <= readUpTo}
          canDelete={!readOnly && ticket?.status === "open"}
          onDelete={(id) => void chat.deleteMessage(id)}
          onMediaError={() => void chat.refresh()}
        />
      ))}
      {shownPending.map((p) => (
        <PendingBubble key={p.localId} pending={p} locale={locale} onRetry={chat.retry} onDiscard={chat.discard} />
      ))}
    </div>
  );
}

function ConfirmDialog({
  title,
  body,
  confirm,
  cancel,
  onConfirm,
  onCancel,
}: {
  title: string;
  body: string;
  confirm: string;
  cancel: string;
  onConfirm: () => void;
  onCancel: () => void;
}) {
  return (
    <div className="absolute inset-0 z-10 flex items-center justify-center bg-black/40 p-4" role="alertdialog" aria-modal="true" aria-label={title}>
      <div className="w-full max-w-xs rounded-2xl bg-white p-4 shadow-lift">
        <h3 className="text-base font-semibold text-ink">{title}</h3>
        <p className="mt-2 text-sm text-ink-soft">{body}</p>
        <div className="mt-4 flex gap-2">
          <button type="button" onClick={onCancel} className="flex-1 rounded-lg border border-line px-3 py-2 text-sm text-ink-soft hover:bg-surface-subtle">
            {cancel}
          </button>
          <button type="button" onClick={onConfirm} className="flex-1 rounded-lg bg-danger px-3 py-2 text-sm font-semibold text-white hover:bg-danger-strong">
            {confirm}
          </button>
        </div>
      </div>
    </div>
  );
}

function previewOf(ticket: SupportTicket, t: (k: SupportChatKey) => string): string {
  const last = ticket.last_message;
  if (!last) return "";
  if (last.is_deleted) return t("deletedPreview");
  if (last.type === "image") return t("photo");
  if (last.type === "voice") return t("voice");
  if (last.type === "location") return t("locationMessage");
  return last.preview;
}

export default function SupportChatPanel({ chat, locale }: { chat: SupportChatController; locale: SupportChatLocale }) {
  const t = (key: SupportChatKey, vars?: Record<string, string | number>) => translateSupport(locale, key, vars);
  const { state } = chat;
  const { ticket } = state;
  // Without a chat identity there is nothing to show but the phone form.
  const view = state.actor ? state.view : "form";
  const [expanded, setExpanded] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [confirmEnd, setConfirmEnd] = useState(false);
  const panelRef = useRef<HTMLDivElement>(null);
  const isGuest = state.actor === "guest";
  const closed = !!ticket && (ticket.status === "closed" || !ticket.can_send);

  useEffect(() => {
    panelRef.current?.focus();
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") chat.setOpen(false);
    };
    window.addEventListener("keydown", onKey);
    // Keep the page behind a full-screen mobile chat from scrolling.
    const mobile = window.matchMedia("(max-width: 639px)").matches;
    const previous = document.body.style.overflow;
    if (mobile) document.body.style.overflow = "hidden";
    return () => {
      window.removeEventListener("keydown", onKey);
      document.body.style.overflow = previous;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const notice = state.notice ? NOTICE_KEY[state.notice] : null;
  const subtitle = view === "history" ? t("previous") : view === "archive" && state.archiveTicket ? t("ticketNo", { number: state.archiveTicket.number }) : t("subtitle");

  const menuItems = useMemo(() => {
    const items: { key: string; label: string; icon: React.ReactNode; onClick: () => void }[] = [
      { key: "history", label: t("previous"), icon: <History className="h-4 w-4" aria-hidden />, onClick: () => void chat.showHistory() },
    ];
    if (isGuest) items.push({ key: "edit", label: t("editNumber"), icon: <Pencil className="h-4 w-4" aria-hidden />, onClick: chat.showForm });
    if (ticket?.can_request_close && !ticket.close_requested && ticket.status === "open")
      items.push({ key: "close", label: t("requestClose"), icon: <MessageSquareX className="h-4 w-4" aria-hidden />, onClick: () => void chat.requestClose() });
    if (isGuest) items.push({ key: "end", label: t("endHere"), icon: <LogOut className="h-4 w-4" aria-hidden />, onClick: () => setConfirmEnd(true) });
    return items;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [locale, isGuest, ticket?.can_request_close, ticket?.close_requested, ticket?.status]);

  const showBack = view === "history" || view === "archive" || (view === "form" && !!state.actor);
  const onBack = () => {
    if (view === "archive") void chat.showHistory();
    else chat.showChat();
  };

  return (
    <div
      ref={panelRef}
      tabIndex={-1}
      role="dialog"
      aria-label={t("title")}
      dir={locale === "ar" ? "rtl" : "ltr"}
      lang={locale}
      className={`fixed inset-0 z-[70] flex h-[100dvh] w-full flex-col overflow-hidden bg-white shadow-lift outline-none sm:inset-auto sm:bottom-4 sm:end-20 sm:h-[600px] sm:max-h-[calc(100dvh-2rem)] sm:rounded-2xl sm:border sm:border-line-soft ${
        expanded ? "sm:w-[560px] sm:h-[calc(100dvh-2rem)]" : "sm:w-[380px]"
      }`}
    >
      <header className="flex items-center gap-2 bg-[linear-gradient(135deg,#62a0f6_0%,#2f6fd6_55%,#143087_100%)] px-3 py-3 text-white pt-[max(0.75rem,env(safe-area-inset-top))]">
        {showBack && (
          <button type="button" onClick={onBack} aria-label={t("back")} className="rounded-full p-1.5 hover:bg-white/15">
            <ArrowLeft className="h-5 w-5 rtl:-scale-x-100" aria-hidden />
          </button>
        )}
        <div className="min-w-0 flex-1">
          <h2 className="truncate text-sm font-semibold">{t("title")}</h2>
          <p className="truncate text-xs text-brand-200">{subtitle}</p>
        </div>
        <div className="relative flex items-center gap-0.5">
          {state.actor && view === "chat" && (
            <button type="button" onClick={() => setMenuOpen((v) => !v)} aria-label={t("menu")} aria-expanded={menuOpen} className="rounded-full p-1.5 hover:bg-white/15">
              <MoreVertical className="h-5 w-5" aria-hidden />
            </button>
          )}
          <button
            type="button"
            onClick={() => setExpanded((v) => !v)}
            aria-label={expanded ? t("collapse") : t("expand")}
            className="hidden rounded-full p-1.5 hover:bg-white/15 sm:block"
          >
            {expanded ? <Minimize2 className="h-4 w-4" aria-hidden /> : <Maximize2 className="h-4 w-4" aria-hidden />}
          </button>
          <button type="button" onClick={() => chat.setOpen(false)} aria-label={t("minimize")} className="rounded-full p-1.5 hover:bg-white/15 sm:hidden">
            <X className="h-5 w-5" aria-hidden />
          </button>
          <button type="button" onClick={() => chat.setOpen(false)} aria-label={t("minimize")} className="hidden rounded-full p-1.5 hover:bg-white/15 sm:block">
            <ChevronDown className="h-5 w-5" aria-hidden />
          </button>
          {menuOpen && (
            <ul
              role="menu"
              className="absolute end-0 top-full z-20 mt-2 w-60 overflow-hidden rounded-xl border border-line-soft bg-white py-1 text-sm text-ink shadow-lift"
            >
              {menuItems.map((item) => (
                <li key={item.key} role="none">
                  <button
                    type="button"
                    role="menuitem"
                    onClick={() => {
                      setMenuOpen(false);
                      item.onClick();
                    }}
                    className="flex w-full items-center gap-2 px-3 py-2.5 text-start hover:bg-surface-subtle"
                  >
                    {item.icon}
                    {item.label}
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>
      </header>

      {!state.online && <div role="status" className="bg-warning-soft px-3 py-1.5 text-xs text-warning-strong">{t("offline")}</div>}
      {notice && (
        <div role="status" className="flex items-start gap-2 bg-brand-50 px-3 py-2 text-xs text-ink-soft">
          <span className="flex-1">{t(notice)}</span>
          <button type="button" onClick={chat.dismissNotice} aria-label={t("cancel")} className="text-ink-muted hover:text-ink">
            <X className="h-3.5 w-3.5" aria-hidden />
          </button>
        </div>
      )}

      {view === "form" ? (
        <PhoneForm
          locale={locale}
          busy={state.busy}
          initialPhone={state.guest?.phone}
          initialName={state.guest?.name}
          submitLabel={state.actor ? "saveNumber" : "startChat"}
          onSubmit={chat.submitForm}
          onCancel={state.actor ? chat.showChat : undefined}
        />
      ) : view === "history" ? (
        <div className="flex-1 overflow-y-auto bg-surface-subtle">
          {state.historyLoading ? (
            <p className="p-4 text-center text-sm text-ink-muted">{t("loading")}</p>
          ) : state.history.length === 0 ? (
            <p className="p-4 text-center text-sm text-ink-muted">{t("noPrevious")}</p>
          ) : (
            <ul className="divide-y divide-line-soft">
              {state.history.map((item) => (
                <li key={item.id}>
                  <button type="button" onClick={() => void chat.openArchive(item)} className="flex w-full flex-col gap-1 px-4 py-3 text-start hover:bg-white">
                    <span className="flex items-center justify-between gap-2">
                      <span className="text-sm font-medium text-ink">{t("ticketNo", { number: item.number })}</span>
                      <span className={`rounded-full px-2 py-0.5 text-[11px] ${item.status === "open" ? "bg-sky-100 text-brand" : "bg-brand-100 text-ink-soft"}`}>
                        {item.status === "open" ? t("statusOpen") : t("statusClosed")}
                      </span>
                    </span>
                    <span className="truncate text-xs text-ink-muted">{previewOf(item, t)}</span>
                    <span className="text-[11px] text-ink-subtle">
                      {new Intl.DateTimeFormat(locale === "ar" ? "ar-EG" : "en-US", { dateStyle: "medium" }).format(new Date(item.updated_at))}
                    </span>
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>
      ) : view === "archive" ? (
        <Thread chat={chat} locale={locale} messages={state.archiveMessages} ticket={state.archiveTicket} readOnly />
      ) : !ticket ? (
        <p className="flex flex-1 items-center justify-center bg-surface-subtle text-sm text-ink-muted">{t("loading")}</p>
      ) : (
        <>
          <Thread chat={chat} locale={locale} messages={state.messages} ticket={ticket} readOnly={false} />
          {closed ? (
            <div className="flex flex-col items-center gap-2 border-t border-line-soft bg-white p-4 pb-[max(1rem,env(safe-area-inset-bottom))]">
              <p className="text-sm text-ink-soft">{t("closedNotice")}</p>
              <button
                type="button"
                onClick={() => void chat.startNewChat()}
                disabled={state.busy}
                className="w-full rounded-lg bg-brand px-4 py-2.5 text-sm font-semibold text-white hover:bg-brand-950 disabled:opacity-60"
              >
                {t("startNew")}
              </button>
            </div>
          ) : (
            <>
              {ticket.close_requested && <p className="bg-surface-subtle px-3 py-1 text-center text-xs text-ink-muted">{t("eventCloseRequested")}</p>}
              <Composer chat={chat} locale={locale} />
            </>
          )}
        </>
      )}

      {confirmEnd && (
        <ConfirmDialog
          title={t("endHereTitle")}
          body={t("endHereBody")}
          confirm={t("endHereConfirm")}
          cancel={t("cancel")}
          onCancel={() => setConfirmEnd(false)}
          onConfirm={() => {
            setConfirmEnd(false);
            void chat.endOnThisDevice();
          }}
        />
      )}
    </div>
  );
}
