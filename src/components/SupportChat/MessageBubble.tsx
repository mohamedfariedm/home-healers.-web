"use client";

import { Check, CheckCheck, MapPin, RotateCw, Trash2, X } from "lucide-react";
import { Fragment, type ReactNode } from "react";
import type { PendingMessage, SupportMessage } from "@/lib/support-chat/types";
import { translateSupport, type SupportChatLocale } from "@/translations/support-chat";

const URL_RE = /(https?:\/\/[^\s<>"']+)/gi;

/** Plain text only. Only http(s) links become anchors, everything else stays text. */
function linkify(text: string): ReactNode[] {
  return text.split(URL_RE).map((part, index) => {
    if (index % 2 === 1) {
      let href: string | null = null;
      try {
        const url = new URL(part);
        if (url.protocol === "http:" || url.protocol === "https:") href = url.toString();
      } catch {
        href = null;
      }
      if (href)
        return (
          <a key={index} href={href} target="_blank" rel="noopener noreferrer nofollow" className="underline break-all">
            {part}
          </a>
        );
    }
    return <Fragment key={index}>{part}</Fragment>;
  });
}

function parseLocation(body: string | null): { lat: number; lng: number } | null {
  const match = /^\s*(-?\d{1,3}(?:\.\d+)?)\s*,\s*(-?\d{1,3}(?:\.\d+)?)\s*$/.exec(body ?? "");
  if (!match) return null;
  const lat = Number(match[1]);
  const lng = Number(match[2]);
  return Math.abs(lat) <= 90 && Math.abs(lng) <= 180 ? { lat, lng } : null;
}

function formatTime(iso: string, locale: SupportChatLocale): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "";
  return new Intl.DateTimeFormat(locale === "ar" ? "ar-EG" : "en-US", { hour: "numeric", minute: "2-digit" }).format(date);
}

interface CommonProps {
  locale: SupportChatLocale;
}

export function SystemLine({ message }: { message: SupportMessage }) {
  return (
    <div className="my-2 flex justify-center">
      <span className="max-w-[90%] rounded-full bg-gray-100 px-3 py-1 text-center text-xs text-gray-600">{message.body}</span>
    </div>
  );
}

export function MessageBubble({
  message,
  locale,
  seen,
  canDelete,
  onDelete,
  onMediaError,
}: CommonProps & {
  message: SupportMessage;
  seen: boolean;
  canDelete: boolean;
  onDelete: (id: number) => void;
  onMediaError: () => void;
}) {
  const t = (key: Parameters<typeof translateSupport>[1], vars?: Record<string, string | number>) => translateSupport(locale, key, vars);
  const mine = message.sender_type === "client";
  const systemEvent = (message.metadata as { system_event?: string } | null)?.system_event;
  if (systemEvent && systemEvent !== "welcome") return <SystemLine message={message} />;

  const location = message.type === "location" ? parseLocation(message.body) : null;
  const bubble = mine ? "bg-[#143087] text-white rounded-ee-sm" : "bg-white text-gray-900 border border-gray-200 rounded-es-sm";

  return (
    <div className={`group flex flex-col ${mine ? "items-end" : "items-start"}`}>
      {!mine && <span className="mb-0.5 px-1 text-[11px] text-gray-500">{t("supportName")}</span>}
      <div className="flex max-w-[85%] items-end gap-1">
        {mine && canDelete && !message.is_deleted && (
          <button
            type="button"
            onClick={() => onDelete(message.id)}
            aria-label={t("deleteMessage")}
            className="order-first mb-1 rounded-full p-1 text-gray-400 opacity-0 transition hover:bg-gray-100 hover:text-red-600 focus:opacity-100 group-hover:opacity-100 max-sm:opacity-60"
          >
            <Trash2 className="h-3.5 w-3.5" aria-hidden />
          </button>
        )}
        <div className={`min-w-0 rounded-2xl px-3 py-2 text-sm shadow-sm ${bubble} ${message.is_deleted ? "italic opacity-70" : ""}`}>
          {message.is_deleted ? (
            <span>{t("messageDeleted")}</span>
          ) : message.type === "image" && message.media_url ? (
            <a href={message.media_url} target="_blank" rel="noopener noreferrer nofollow">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={message.media_url}
                alt={t("imageAlt")}
                loading="lazy"
                onError={onMediaError}
                className="max-h-64 w-full rounded-lg object-cover"
              />
            </a>
          ) : message.type === "voice" && message.media_url ? (
            <audio controls preload="none" src={message.media_url} onError={onMediaError} className="h-10 w-56 max-w-full" />
          ) : message.type === "location" ? (
            location ? (
              <a
                href={`https://www.google.com/maps?q=${location.lat},${location.lng}`}
                target="_blank"
                rel="noopener noreferrer nofollow"
                className="flex items-center gap-2 underline"
              >
                <MapPin className="h-4 w-4 shrink-0" aria-hidden />
                <span>{t("locationMessage")}</span>
                <span className="text-xs opacity-80">{t("openMap")}</span>
              </a>
            ) : (
              <span className="whitespace-pre-wrap break-words">{message.body}</span>
            )
          ) : (
            <span className="whitespace-pre-wrap break-words">{linkify(message.body ?? "")}</span>
          )}
          <div className={`mt-1 flex items-center gap-1 text-[10px] ${mine ? "text-[#dbe6ff]" : "text-gray-400"}`}>
            <span>{formatTime(message.created_at, locale)}</span>
            {mine && !message.is_deleted &&
              (seen ? <CheckCheck className="h-3 w-3" aria-label={t("seen")} /> : <Check className="h-3 w-3" aria-hidden />)}
          </div>
        </div>
      </div>
    </div>
  );
}

export function PendingBubble({
  pending,
  locale,
  onRetry,
  onDiscard,
}: CommonProps & { pending: PendingMessage; onRetry: (id: string) => void; onDiscard: (id: string) => void }) {
  const t = (key: Parameters<typeof translateSupport>[1]) => translateSupport(locale, key);
  const failed = pending.status === "failed";
  return (
    <div className="flex flex-col items-end">
      <div className={`flex max-w-[85%] items-end gap-1 ${failed ? "" : "opacity-70"}`}>
        <div className="rounded-2xl rounded-ee-sm bg-[#143087] px-3 py-2 text-sm text-white shadow-sm">
          {pending.type === "image" && pending.previewUrl ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={pending.previewUrl} alt={t("photo")} className="max-h-48 rounded-lg object-cover" />
          ) : pending.type === "voice" ? (
            <span>{t("voice")}</span>
          ) : pending.type === "location" ? (
            <span className="flex items-center gap-2">
              <MapPin className="h-4 w-4" aria-hidden />
              {t("locationMessage")}
            </span>
          ) : (
            <span className="whitespace-pre-wrap break-words">{pending.body}</span>
          )}
        </div>
      </div>
      <div className="mt-0.5 flex items-center gap-2 px-1 text-[11px]">
        {failed ? (
          <>
            <span className="text-red-600">{t("failed")}</span>
            <button type="button" onClick={() => onRetry(pending.localId)} className="inline-flex items-center gap-1 text-[#143087] hover:underline">
              <RotateCw className="h-3 w-3" aria-hidden />
              {t("retry")}
            </button>
            <button type="button" onClick={() => onDiscard(pending.localId)} aria-label={t("discard")} className="text-gray-400 hover:text-gray-700">
              <X className="h-3 w-3" aria-hidden />
            </button>
          </>
        ) : (
          <span className="text-gray-400">{t("sending")}</span>
        )}
      </div>
    </div>
  );
}
