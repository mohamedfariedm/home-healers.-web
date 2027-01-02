"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { ArrowLeft, CalendarCheck } from "lucide-react";
import { cn } from "@/lib/utils";
import { hasStickyCta } from "@/lib/sticky-cta";

const SHOW_AFTER_PX = 480;

export default function StickyCta({
  locale,
  label,
  title,
  subtitle,
}: {
  locale: string;
  label: string;
  title: string;
  subtitle: string;
}) {
  const pathname = usePathname();
  const enabled = hasStickyCta(pathname);
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    if (!enabled) return;
    const onScroll = () => setVisible(window.scrollY > SHOW_AFTER_PX);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, [enabled]);

  if (!enabled) return null;

  return (
    <>
      <div aria-hidden className="h-24 lg:hidden" />
      <div
        className={cn(
          "fixed inset-x-0 bottom-0 z-[55] px-3 pb-3 pb-safe transition-all duration-500 ease-out-expo lg:hidden",
          visible ? "translate-y-0 opacity-100" : "pointer-events-none translate-y-full opacity-0",
        )}
      >
        <div className="hh-glass mx-auto flex max-w-xl items-center gap-3 rounded-3xl p-2.5 ps-4">
          <span className="hidden size-10 shrink-0 items-center justify-center rounded-2xl bg-sky-100 text-sky-700 xs:inline-flex" aria-hidden>
            <CalendarCheck className="size-5" />
          </span>
          <div className="min-w-0 flex-1">
            <p className="truncate text-body-sm font-semibold text-ink">{title}</p>
            <p className="truncate text-caption text-ink-muted">{subtitle}</p>
          </div>
          <Link
            href={`${locale === "ar" ? "" : "/en"}/booking`}
            data-gtm-event="booking_click"
            data-gtm-location="sticky_mobile_cta"
            tabIndex={visible ? 0 : -1}
            className="hh-btn shrink-0 bg-brand px-4 text-white shadow-cta hover:bg-brand-950"
          >
            {label}
            <ArrowLeft className="hh-forward size-4" aria-hidden />
          </Link>
        </div>
      </div>
    </>
  );
}
