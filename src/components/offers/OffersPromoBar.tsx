import Link from "next/link";
import { Sparkles } from "lucide-react";
import ClientAPI from "@/lib/api";
import { getTranslations } from "@/lib/i18n";
import { localePath, offerHref, OFFERS_WEBSITE_BASE_PATH, toNumber } from "@/lib/offers";
import { slimOfferCard } from "@/lib/public-payload";
import type { OfferCard } from "@/types/offers";
import { cn } from "@/lib/utils";

type PromoOffer = {
  id: number;
  name: string;
  href: string;
  discount: number | null;
};

function repeatOffers(offers: PromoOffer[], min = 8): PromoOffer[] {
  if (!offers.length) return [];
  const copies = Math.max(1, Math.ceil(min / offers.length));
  return Array.from({ length: copies }, () => offers).flat();
}

function OfferChip({
  offer,
  discountLabel,
  hidden,
}: {
  offer: PromoOffer;
  discountLabel: string | null;
  hidden?: boolean;
}) {
  return (
    <Link
      href={offer.href}
      tabIndex={hidden ? -1 : undefined}
      data-gtm-event="offer_click"
      data-gtm-location="offers_promo_bar"
      data-gtm-label={offer.name}
      className="inline-flex shrink-0 items-center gap-2 rounded-full px-2 py-0.5 text-[13px] font-semibold text-brand transition-colors hover:bg-brand-100 hover:text-brand-950 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky"
    >
      <span className="max-w-[16rem] truncate sm:max-w-[22rem]">{offer.name}</span>
      {discountLabel ? (
        <span className="rounded-full bg-danger px-2 py-0.5 text-[11px] font-bold text-white">
          {discountLabel}
        </span>
      ) : null}
    </Link>
  );
}

function OfferTrack({
  offers,
  discountText,
  hidden,
  accessibleCount,
  className,
}: {
  offers: PromoOffer[];
  discountText: (percent: number) => string;
  hidden?: boolean;
  accessibleCount?: number;
  className?: string;
}) {
  return (
    <div
      className={cn("flex shrink-0 items-center gap-5 pe-5", className)}
      aria-hidden={hidden || undefined}
    >
      {offers.map((offer, index) => {
        const decorative = Boolean(hidden) || (accessibleCount != null && index >= accessibleCount);
        const discount = offer.discount && offer.discount > 0 ? Math.round(offer.discount) : null;
        return (
          <span
            key={`${offer.id}-${index}`}
            className="inline-flex items-center gap-5"
            aria-hidden={decorative || undefined}
          >
            <OfferChip
              offer={offer}
              discountLabel={discount ? discountText(discount) : null}
              hidden={decorative}
            />
            <span className="size-1 shrink-0 rounded-full bg-brand-300" aria-hidden />
          </span>
        );
      })}
    </div>
  );
}

export default async function OffersPromoBar({ locale }: { locale: string }) {
  const [{ t }, offersRes] = await Promise.all([
    getTranslations(locale, ["common", "offers"]),
    ClientAPI.getPackages(locale, {
      type: "offer",
      sort: "featured",
      limit: 16,
    }).catch(() => null),
  ]);

  const offers = ((offersRes?.data ?? []) as OfferCard[])
    .map(slimOfferCard)
    .filter((offer: OfferCard) => Boolean(offer?.slug && offer?.name))
    .map((offer: OfferCard) => ({
      id: offer.id,
      name: offer.name,
      href: offerHref(locale, offer.slug),
      discount: toNumber(offer.discount_percentage),
    }));

  if (!offers.length) return null;

  const loop = repeatOffers(offers);
  const isRTL = locale === "ar";
  const listingHref = localePath(locale, OFFERS_WEBSITE_BASE_PATH);
  const discountText = (percent: number) => t("off", { percent });
  const trackMotion = cn(
    "motion-safe:group-hover:[animation-play-state:paused] motion-safe:group-focus-within:[animation-play-state:paused]",
    isRTL ? "motion-safe:animate-marquee-rtl" : "motion-safe:animate-marquee",
  );

  return (
    <div
      className="w-full border-b border-line-soft bg-sky-50 text-brand"
      role="region"
      aria-label={t("promoBar.aria")}
    >
      <div className="mx-auto flex h-10 max-w-[1440px] items-center gap-2 px-2 sm:h-11 sm:gap-3 sm:px-4">
        <Link
          href={listingHref}
          data-gtm-event="offer_click"
          data-gtm-location="offers_promo_bar_label"
          className="inline-flex shrink-0 items-center gap-1.5 rounded-full border border-sky/25 bg-sky-100 px-2.5 py-1 text-[11px] font-bold text-sky-700 hover:bg-sky-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky sm:text-xs"
        >
          <Sparkles className="size-3.5" aria-hidden />
          <span>{t("promoBar.label")}</span>
        </Link>

        <div
          className="group relative min-w-0 flex-1 overflow-hidden motion-reduce:overflow-x-auto [mask-image:linear-gradient(to_right,transparent,black_12px,black_calc(100%-12px),transparent)]"
          style={{ ["--duration" as string]: "38s", ["--gap" as string]: "0px" }}
        >
          <div className="flex w-max items-center">
            <OfferTrack
              offers={loop}
              discountText={discountText}
              accessibleCount={offers.length}
              className={trackMotion}
            />
            <OfferTrack
              offers={loop}
              discountText={discountText}
              hidden
              className={cn(trackMotion, "motion-reduce:hidden")}
            />
          </div>
        </div>

        <Link
          href={listingHref}
          data-gtm-event="offer_click"
          data-gtm-location="offers_promo_bar_view_all"
          className="hidden shrink-0 text-xs font-semibold text-brand underline-offset-2 hover:text-brand-950 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky sm:inline"
        >
          {t("promoBar.viewAll")}
        </Link>
      </div>
    </div>
  );
}
