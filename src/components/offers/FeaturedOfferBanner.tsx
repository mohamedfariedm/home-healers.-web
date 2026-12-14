"use client";

import { useTranslation } from "@/lib/i18n/client";
import type { OfferCard as OfferCardType } from "@/types/offers";
import { offerDisplayImage, offerHref, toNumber } from "@/lib/offers";
import Image from "next/image";

type FeaturedOfferBannerProps = {
  offer: OfferCardType;
  locale: string;
  headingId?: string;
};

export default function FeaturedOfferBanner({
  offer,
  locale,
  headingId = "featured-offer-heading",
}: FeaturedOfferBannerProps) {
  const { t } = useTranslation("offers");
  if (!offer.slug) return null;

  const href = offerHref(locale, offer.slug);
  const image = offerDisplayImage(offer);
  const discount = toNumber(offer.discount_percentage);

  return (
    <section
      aria-labelledby={headingId}
      className="w-full overflow-hidden rounded-[28px] border border-line-soft bg-white shadow-[0_18px_50px_rgba(20,48,135,0.08)]"
    >
      <div className="grid w-full lg:grid-cols-[1.15fr_0.85fr]">
        <div className="relative aspect-[16/10] w-full bg-brand-100 sm:aspect-video lg:aspect-auto lg:min-h-[320px]">
          {image ? (
            <Image
              src={image}
              alt={offer.name}
              fill
              priority
              fetchPriority="high"
              sizes="(max-width: 1024px) 100vw, 55vw"
              className="object-cover"
            />
          ) : null}
        </div>
        <div className="flex min-w-0 flex-col justify-center gap-3 bg-[linear-gradient(180deg,#f4f8ff_0%,#ffffff_70%)] px-5 py-6 sm:gap-4 sm:px-8 sm:py-8">
          <p className="w-fit rounded-full bg-sky-100 px-3 py-1 text-xs font-semibold text-brand sm:text-sm">
            {t("featured")}
          </p>
          <h2
            id={headingId}
            className="break-words text-xl font-semibold leading-tight tracking-tight text-brand sm:text-2xl lg:text-3xl"
          >
            {offer.name}
          </h2>
          {offer.short_description ? (
            <p className="max-w-xl text-sm leading-6 text-ink-soft sm:text-base">
              {offer.short_description}
            </p>
          ) : null}
          {discount && discount > 0 ? (
            <span className="w-fit rounded-full bg-white px-3 py-1 text-sm font-semibold text-brand shadow-xs ring-1 ring-line-soft">
              {t("off", { percent: Math.round(discount) })}
            </span>
          ) : null}
          <a
            href={href}
            data-gtm-event="offer_click"
            data-gtm-location="featured_offer"
            data-gtm-label={offer.name}
            className="mt-1 inline-flex h-12 w-full items-center justify-center rounded-2xl bg-brand px-6 font-semibold text-white shadow-cta hover:bg-brand-950 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky sm:mt-2 sm:w-fit"
          >
            {t("bookNow")}
          </a>
        </div>
      </div>
    </section>
  );
}
