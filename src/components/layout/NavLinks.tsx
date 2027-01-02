"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { ChevronLeft } from "lucide-react";
import { cn } from "@/lib/utils";

export type NavItem = { label: string; href: string };

export default function NavLinks({
  items,
  locale,
  className,
  location = "header_nav",
  variant = "inline",
}: {
  items: NavItem[];
  locale: string;
  className?: string;
  location?: string;
  variant?: "inline" | "stacked";
}) {
  const pathname = usePathname();
  const normalized = pathname.replace(/^\/(ar|en)(?=\/|$)/, "") || "/";
  const stacked = variant === "stacked";

  return (
    <nav
      className={cn(
        "relative z-[23] flex",
        stacked
          ? "w-full flex-col items-stretch gap-1"
          : "items-center gap-0.5 rounded-full bg-brand-50/70 p-1 ring-1 ring-line-soft xl:gap-1",
        className,
      )}
    >
      {items.map((item) => {
        const isActive = item.href === "/" ? normalized === "/" : normalized === item.href || normalized.startsWith(`${item.href}/`);
        return (
          <Link
            key={item.href}
            href={`${locale === "ar" ? "" : "/en"}${item.href === "/" ? "" : item.href}` || "/"}
            data-gtm-event="nav_click"
            data-gtm-location={location}
            data-gtm-label={item.label}
            aria-current={isActive ? "page" : undefined}
            className={cn(
              "relative flex shrink-0 items-center transition-all duration-200 ease-out-expo focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-sky/30",
              stacked
                ? cn(
                    "h-14 justify-between rounded-2xl px-4 text-heading-sm font-semibold",
                    isActive ? "bg-brand text-white" : "text-ink hover:bg-brand-100",
                  )
                : cn(
                    "h-9 justify-center rounded-full px-3 text-[13px] font-semibold xl:h-10 xl:px-4 xl:text-sm rtl:xl:text-[15px]",
                    isActive ? "bg-white text-brand shadow-xs ring-1 ring-line-soft" : "text-ink-soft hover:bg-white/70 hover:text-brand",
                  ),
            )}
          >
            <span className="whitespace-nowrap">{item.label}</span>
            {stacked ? <ChevronLeft className={cn("hh-forward size-5", isActive ? "text-white/80" : "text-ink-subtle")} aria-hidden /> : null}
          </Link>
        );
      })}
    </nav>
  );
}
