"use client";

import { createContext, useContext, type ReactNode } from "react";
import { resolveSupportLocale, type SupportChatLocale } from "@/translations/support-chat";
import { useSupportChat, type SupportChatController } from "./use-support-chat";
import SupportChatPanel from "./SupportChatPanel";

interface ContextValue {
  chat: SupportChatController;
  locale: SupportChatLocale;
}

const SupportChatContext = createContext<ContextValue | null>(null);

export function useSupportChatContext(): ContextValue {
  const value = useContext(SupportChatContext);
  if (!value) throw new Error("useSupportChatContext must be used inside <SupportChatProvider>");
  return value;
}

export default function SupportChatProvider({ locale: rawLocale, children }: { locale?: string; children: ReactNode }) {
  const locale = resolveSupportLocale(rawLocale);
  const chat = useSupportChat(locale);
  return (
    <SupportChatContext.Provider value={{ chat, locale }}>
      {children}
      {chat.open && <SupportChatPanel chat={chat} locale={locale} />}
    </SupportChatContext.Provider>
  );
}
