"use client";

import { useEffect, useState, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { Menu, X } from "lucide-react";
import { cn } from "@/lib/utils";

/**
 * Drawer is pure CSS (transform transition) — no animation library. Content is server-rendered
 * and passed as children so the nav links are in the initial HTML (good for crawlers).
 */
export default function MobileMenu({
  children,
  isRTL,
  openLabel,
  closeLabel,
}: {
  children: ReactNode;
  isRTL: boolean;
  openLabel: string;
  closeLabel: string;
}) {
  const [open, setOpen] = useState(false);

  useEffect(() => {
    if (!open) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    const mq = window.matchMedia("(min-width: 1024px)");
    const onMq = () => mq.matches && setOpen(false);
    window.addEventListener("keydown", onKey);
    mq.addEventListener("change", onMq);
    return () => {
      document.body.style.overflow = prev;
      window.removeEventListener("keydown", onKey);
      mq.removeEventListener("change", onMq);
    };
  }, [open]);

  return (
    <>
      <div className="relative z-50 flex items-center justify-center lg:hidden">
        <button
          type="button"
          className="flex h-11 w-11 items-center justify-center rounded-xl border border-[#d7e4f8] bg-white text-[#143087] shadow-sm"
          onClick={() => setOpen((p) => !p)}
          aria-expanded={open}
          aria-controls={open ? "mobile-drawer" : undefined}
          aria-label={open ? closeLabel : openLabel}
          data-gtm-event={open ? "mobile_menu_close" : "mobile_menu_open"}
          data-gtm-location="header"
        >
          {open ? <X className="h-6 w-6" /> : <Menu className="h-6 w-6" />}
        </button>
      </div>

      {open &&
        createPortal(
          <>
            {/* Portalled to <body>: the header's backdrop-filter would otherwise become the containing block of this fixed panel. */}
            <button
              type="button"
              tabIndex={-1}
              aria-label={closeLabel}
              onClick={() => setOpen(false)}
              className="fixed inset-0 z-[1090] animate-[fade-in_.3s_ease-out] bg-[#0b1638]/40 backdrop-blur-sm lg:hidden"
            />
            <div
              id="mobile-drawer"
              dir={isRTL ? "rtl" : "ltr"}
              onClick={(e) => (e.target as HTMLElement).closest("a") && setOpen(false)}
              className={cn(
                "fixed inset-y-0 z-[1100] h-dvh w-full max-w-md overflow-y-auto bg-white/95 p-6 pt-24 shadow-2xl backdrop-blur-xl sm:max-w-sm lg:hidden",
                isRTL ? "left-0 animate-[slide-in-rtl_.3s_ease-out]" : "right-0 animate-[slide-in-ltr_.3s_ease-out]",
              )}
            >
              {children}
            </div>
          </>,
          document.body,
        )}
    </>
  );
}
