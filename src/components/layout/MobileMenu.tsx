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
  footer,
  isRTL,
  openLabel,
  closeLabel,
}: {
  children: ReactNode;
  footer?: ReactNode;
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
          className="flex size-11 items-center justify-center rounded-2xl bg-brand text-white shadow-cta transition active:scale-95"
          onClick={() => setOpen((p) => !p)}
          aria-expanded={open}
          aria-controls={open ? "mobile-drawer" : undefined}
          aria-label={open ? closeLabel : openLabel}
          data-gtm-event={open ? "mobile_menu_close" : "mobile_menu_open"}
          data-gtm-location="header"
        >
          {open ? <X className="size-5" /> : <Menu className="size-5" />}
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
              className="fixed inset-0 z-[1090] animate-[fade-in_.3s_ease-out] bg-brand-950/40 backdrop-blur-sm lg:hidden"
            />
            <div
              id="mobile-drawer"
              role="dialog"
              aria-modal="true"
              aria-label={openLabel}
              dir={isRTL ? "rtl" : "ltr"}
              onClick={(e) => (e.target as HTMLElement).closest("a") && setOpen(false)}
              className={cn(
                "fixed inset-y-0 z-[1100] flex h-dvh w-full flex-col bg-white shadow-lift sm:max-w-sm lg:hidden",
                isRTL ? "left-0 animate-[slide-in-rtl_.35s_cubic-bezier(0.22,1,0.36,1)]" : "right-0 animate-[slide-in-ltr_.35s_cubic-bezier(0.22,1,0.36,1)]",
              )}
            >
              <div className="flex items-center justify-between border-b border-line-soft px-5 py-4">
                <span className="flex items-center gap-2" aria-hidden>
                  <span className="h-10 w-[28px] bg-[url(/assets/images/layout/header-logo-symbol.svg)] bg-[length:100%_100%] bg-no-repeat" />
                  <span className="h-9 w-[36px] bg-[url(/assets/images/layout/header-logo-text.svg)] bg-[length:100%_100%] bg-no-repeat" />
                </span>
                <button
                  type="button"
                  onClick={() => setOpen(false)}
                  aria-label={closeLabel}
                  className="flex size-11 items-center justify-center rounded-2xl bg-brand-100 text-brand transition hover:bg-brand-200"
                >
                  <X className="size-5" />
                </button>
              </div>
              <div className="flex-1 overflow-y-auto px-4 py-5">{children}</div>
              {footer ? <div className="border-t border-line-soft bg-surface-subtle px-4 pt-4 pb-[max(1rem,env(safe-area-inset-bottom))]">{footer}</div> : null}
            </div>
          </>,
          document.body,
        )}
    </>
  );
}
