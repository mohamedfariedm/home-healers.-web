"use client";

import { useEffect, useState } from "react";
import { useTranslation } from "@/lib/i18n/client";
import ClientAPI from "@/lib/api";
import type { OfferCard as OfferCardType } from "@/types/offers";
import { offerDisplayImage, offerHref, offerBookHref, formatOfferPrice } from "@/lib/offers";
import Image from "next/image";
import { OfferCardSkeleton } from "./OfferCard";

type RelatedOffersProps = {
  locale: string;
  offerId: number;
  embedded?: OfferCardType[] | null;
};

export default function RelatedOffers({
  locale,
  offerId,
  embedded,
}: RelatedOffersProps) {
  const { t } = useTranslation("offers");
  const [offers, setOffers] = useState<OfferCardType[]>(embedded ?? []);
  const [loading, setLoading] = useState(!embedded?.length);

  useEffect(() => {
    if (embedded?.length) return;
    let cancelled = false;
    const observer = new IntersectionObserver(
      (entries) => {
        if (!entries[0]?.isIntersecting) return;
        observer.disconnect();
        ClientAPI.getRelatedPackages(offerId, locale)
          .then((res) => {
            if (!cancelled) setOffers(res?.data ?? []);
          })
          .catch(() => {
            if (!cancelled) setOffers([]);
          })
          .finally(() => {
            if (!cancelled) setLoading(false);
          });
      },
      { rootMargin: "200px" },
    );
    const node = document.getElementById("related-offers");
    if (node) observer.observe(node);
    else setLoading(false);
    return () => {
      cancelled = true;
      observer.disconnect();
    };
  }, [embedded, locale, offerId]);

  if (!loading && !offers.length) return null;

  return (
    <section id="related-offers">
      <h2 className="mb-4 text-xl font-semibold text-brand sm:text-2xl">
        {t("related")}
      </h2>
      {loading ? (
        <div className="flex gap-4 overflow-hidden">
          {Array.from({ length: 3 }).map((_, index) => (
            <div key={index} className="min-w-[240px] flex-1">
              <OfferCardSkeleton />
            </div>
          ))}
        </div>
      ) : (
        <div className="-mx-4 flex snap-x snap-mandatory gap-3 overflow-x-auto px-4 pb-2 sm:mx-0 sm:gap-4 sm:px-0">
          {offers.map((offer) => {
            if (!offer.slug) return null;
            const href = offerHref(locale, offer.slug);
            const bookHref = offerBookHref(locale, offer.slug, offer.id);
            const image = offerDisplayImage(offer);
            return (
              <article
                key={offer.id}
                className="min-w-[78%] snap-start overflow-hidden rounded-2xl border border-line-soft bg-white sm:min-w-[240px]"
              >
                <a
                  href={href}
                  data-gtm-event="offer_click"
                  data-gtm-location="related_offers"
                  data-gtm-label={offer.name}
                  className="block"
                >
                  <div className="relative aspect-[4/3] bg-brand-100">
                    {image ? (
                      <Image
                        src={image}
                        alt={offer.name}
                        fill
                        sizes="240px"
                        className="object-cover"
                        loading="lazy"
                      />
                    ) : null}
                  </div>
                  <div className="p-3 pb-0">
                    <p className="line-clamp-2 font-semibold text-ink">
                      {offer.name}
                    </p>
                    <p className="mt-1 text-sm font-bold text-brand">
                      {formatOfferPrice(offer.price, offer.currency, locale)}
                    </p>
                  </div>
                </a>
                <div className="p-3 pt-2">
                  <a
                    href={bookHref}
                    data-gtm-event="offer_book_click"
                    data-gtm-location="related_offers"
                    data-gtm-label={offer.name}
                    className="inline-flex h-10 w-full items-center justify-center rounded-2xl bg-brand shadow-cta transition hover:bg-brand-950 text-sm font-semibold text-white"
                  >
                    {t("bookNow")}
                  </a>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </section>
  );
}
