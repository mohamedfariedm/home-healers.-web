"use client";

import { ImagePlus, MapPin, Mic, Send, Square, X } from "lucide-react";
import { useCallback, useEffect, useRef, useState } from "react";
import { MAX_TEXT_LENGTH, MAX_VOICE_BYTES, MAX_VOICE_SECONDS } from "@/lib/support-chat/config";
import { translateSupport, type SupportChatKey, type SupportChatLocale } from "@/translations/support-chat";
import type { SupportChatController } from "./use-support-chat";

export default function Composer({ chat, locale }: { chat: SupportChatController; locale: SupportChatLocale }) {
  const t = (key: SupportChatKey, vars?: Record<string, string | number>) => translateSupport(locale, key, vars);
  const fileRef = useRef<HTMLInputElement>(null);
  const recorderRef = useRef<MediaRecorder | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const chunksRef = useRef<Blob[]>([]);
  const startedAt = useRef(0);
  const cancelled = useRef(false);
  const [recording, setRecording] = useState(false);
  const [seconds, setSeconds] = useState(0);
  const [micError, setMicError] = useState(false);

  const releaseStream = useCallback(() => {
    streamRef.current?.getTracks().forEach((track) => track.stop());
    streamRef.current = null;
  }, []);

  useEffect(
    () => () => {
      cancelled.current = true;
      if (recorderRef.current?.state === "recording") recorderRef.current.stop();
      releaseStream();
    },
    [releaseStream],
  );

  useEffect(() => {
    if (!recording) return;
    const timer = window.setInterval(() => {
      const elapsed = Math.floor((Date.now() - startedAt.current) / 1000);
      setSeconds(elapsed);
      if (elapsed >= MAX_VOICE_SECONDS) recorderRef.current?.stop();
    }, 250);
    return () => window.clearInterval(timer);
  }, [recording]);

  // No supported format, or the microphone was denied: hide the mic button (text still works).
  const mimeInfo = micError ? null : chat.voiceMime();

  const startRecording = async () => {
    const picked = chat.voiceMime();
    if (!picked) return;
    setMicError(false);
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      streamRef.current = stream;
      const recorder = new MediaRecorder(stream, { mimeType: picked.mime });
      chunksRef.current = [];
      cancelled.current = false;
      recorder.ondataavailable = (event) => event.data.size && chunksRef.current.push(event.data);
      recorder.onstop = () => {
        const duration = (Date.now() - startedAt.current) / 1000;
        const blob = new Blob(chunksRef.current, { type: picked.mime.split(";")[0] });
        releaseStream();
        setRecording(false);
        setSeconds(0);
        if (!cancelled.current && blob.size > 0 && blob.size <= MAX_VOICE_BYTES) chat.sendVoice(blob, picked.ext, duration);
      };
      recorderRef.current = recorder;
      startedAt.current = Date.now();
      recorder.start();
      setRecording(true);
    } catch {
      releaseStream();
      setMicError(true);
    }
  };

  const stopRecording = (cancel: boolean) => {
    cancelled.current = cancel;
    if (recorderRef.current?.state === "recording") recorderRef.current.stop();
  };

  const canSend = !!chat.state.ticket?.can_send;
  const text = chat.draft;
  const submit = () => chat.sendText(text);

  const mm = String(Math.floor(seconds / 60)).padStart(2, "0");
  const ss = String(seconds % 60).padStart(2, "0");
  const iconBtn =
    "flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-gray-500 transition hover:bg-gray-100 hover:text-[#143087] disabled:opacity-40 disabled:hover:bg-transparent";

  if (recording) {
    return (
      <div className="flex items-center gap-3 border-t border-gray-200 bg-white p-3">
        <span className="h-2.5 w-2.5 animate-pulse rounded-full bg-red-600" aria-hidden />
        <span className="flex-1 text-sm text-gray-700" role="status">
          {t("recording")} {mm}:{ss}
        </span>
        <button type="button" onClick={() => stopRecording(true)} aria-label={t("cancelRecording")} className={iconBtn}>
          <X className="h-5 w-5" aria-hidden />
        </button>
        <button
          type="button"
          onClick={() => stopRecording(false)}
          aria-label={t("stopRecording")}
          className="flex h-9 w-9 items-center justify-center rounded-full bg-[#143087] text-white hover:bg-[#0f2468]"
        >
          <Square className="h-4 w-4" aria-hidden />
        </button>
      </div>
    );
  }

  return (
    <div className="border-t border-gray-200 bg-white p-2 pb-[max(0.5rem,env(safe-area-inset-bottom))]">
      {micError && <p role="alert" className="px-2 pb-1 text-xs text-red-600">{t("micDenied")}</p>}
      <div className="flex items-end gap-1">
        <input
          ref={fileRef}
          type="file"
          accept="image/jpeg,image/png,image/webp,image/heic,image/heif"
          className="hidden"
          onChange={(event) => {
            const file = event.target.files?.[0];
            event.target.value = "";
            if (file) void chat.sendImage(file);
          }}
        />
        <button type="button" disabled={!canSend} onClick={() => fileRef.current?.click()} aria-label={t("attachImage")} className={iconBtn}>
          <ImagePlus className="h-5 w-5" aria-hidden />
        </button>
        <button type="button" disabled={!canSend} onClick={chat.sendLocation} aria-label={t("sendLocation")} className={iconBtn}>
          <MapPin className="h-5 w-5" aria-hidden />
        </button>
        <textarea
          value={text}
          onChange={(event) => chat.setDraft(event.target.value.slice(0, MAX_TEXT_LENGTH))}
          onKeyDown={(event) => {
            if (event.key === "Enter" && !event.shiftKey && !event.nativeEvent.isComposing) {
              event.preventDefault();
              submit();
            }
          }}
          rows={1}
          disabled={!canSend}
          placeholder={t("composerPlaceholder")}
          aria-label={t("composerPlaceholder")}
          className="max-h-28 min-h-[2.25rem] flex-1 resize-none rounded-2xl border border-gray-300 px-3 py-2 text-sm focus:border-[#2f6fd6] focus:outline-none focus:ring-2 focus:ring-[#2f6fd6]/30 disabled:bg-gray-50"
        />
        {text.trim() ? (
          <button
            type="button"
            onClick={submit}
            disabled={!canSend}
            aria-label={t("send")}
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#143087] text-white hover:bg-[#0f2468] disabled:opacity-40"
          >
            <Send className="h-4 w-4 rtl:-scale-x-100" aria-hidden />
          </button>
        ) : (
          mimeInfo && (
            <button type="button" disabled={!canSend} onClick={startRecording} aria-label={t("recordVoice")} className={iconBtn}>
              <Mic className="h-5 w-5" aria-hidden />
            </button>
          )
        )}
      </div>
    </div>
  );
}
