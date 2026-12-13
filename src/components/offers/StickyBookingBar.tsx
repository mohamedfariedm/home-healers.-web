"use client";

import { useTranslation } from "@/lib/i18n/client";
import { formatOfferPrice } from "@/lib/offers";
import { cn } from "@/lib/utils";

type StickyBookingBarProps = {
  name: string;
  price: string | number;
  currency?: string | null;
  locale: string;
  href: string;
  ended?: boolean;
};

export default function StickyBookingBar({
  name,
  price,
  currency,
  locale,
  href,
  ended = false,
}: StickyBookingBarProps) {
  const { t } = useTranslation("offers");

  return (
    <div
      className={cn(
        "fixed inset-x-0 bottom-0 z-30 px-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] sm:px-4 lg:hidden",
      )}
    >
      <div className="hh-glass mx-auto flex max-w-[1440px] items-center justify-between gap-3 rounded-3xl p-2.5 ps-4">
        <div className="min-w-0">
          <p className="truncate text-xs font-semibold text-ink-muted">{name}</p>
          <p className="text-lg font-bold leading-6 text-brand">
            {formatOfferPrice(price, currency, locale)}
          </p>
        </div>
        {ended ? (
          <span className="shrink-0 rounded-2xl bg-surface-subtle px-4 py-3 text-sm font-semibold text-ink-muted">
            {t("ended")}
          </span>
        ) : (
          <a
            href={href}
            data-gtm-event="offer_book_click"
            data-gtm-location="sticky_booking_bar"
            data-gtm-label={name}
            className="inline-flex min-h-12 shrink-0 items-center rounded-2xl bg-brand px-6 text-sm font-bold text-white shadow-cta transition hover:bg-brand-950 active:scale-[0.98]"
          >
            {t("bookNow")}
          </a>
        )}
      </div>
    </div>
  );
}
