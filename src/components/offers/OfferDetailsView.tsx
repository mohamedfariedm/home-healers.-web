"use client";

import { useCallback, useState } from "react";
import { useTranslation } from "@/lib/i18n/client";
import type { OfferDetails } from "@/types/offers";
import RichText from "@/components/ui/RichText";
import {
  offerBookHref,
  formatOfferNumber,
  isListEmpty,
  isRichTextEmpty,
  localePath,
  localizedName,
  OFFERS_WEBSITE_BASE_PATH,
  resolveOfferImageUrl,
  toNumber,
} from "@/lib/offers";
import OfferGallery from "./OfferGallery";
import OfferRating from "./OfferRating";
import OfferPriceBlock from "./OfferPriceBlock";
import OfferCountdown from "./OfferCountdown";
import OfferShare from "./OfferShare";
import OfferFaqAccordion from "./OfferFaq";
import OfferReviews from "./OfferReviews";
import RelatedOffers from "./RelatedOffers";
import StickyBookingBar from "./StickyBookingBar";
import OfferPaymentMethods from "./OfferPaymentMethods";
import { Check, ChevronLeft } from "lucide-react";

type OfferDetailsViewProps = {
  offer: OfferDetails;
  locale: string;
  serverTime?: string;
  canonicalUrl: string;
};

function ChipList({ items, title }: { items: string[]; title: string }) {
  return (
    <section>
      <h2 className="mb-3 text-heading-sm font-bold text-brand">{title}</h2>
      <ul className="flex flex-wrap gap-2">
        {items.map((item) => (
          <li
            key={item}
            className="max-w-full break-words rounded-full border border-sky-100 bg-sky-50 px-3.5 py-1.5 text-sm font-medium text-brand"
          >
            {item}
          </li>
        ))}
      </ul>
    </section>
  );
}

function CheckList({ items, title }: { items: string[]; title: string }) {
  return (
    <section>
      <h2 className="mb-3 text-heading-sm font-bold text-brand">{title}</h2>
      <ul className="flex flex-col gap-2">
        {items.map((item) => (
          <li key={item} className="flex items-start gap-2 text-ink">
            <span className="mt-0.5 flex size-5 shrink-0 items-center justify-center rounded-full bg-success-soft"><Check className="size-3 text-success-strong" aria-hidden /></span>
            <span className="min-w-0 break-words">{item}</span>
          </li>
        ))}
      </ul>
    </section>
  );
}

export default function OfferDetailsView({
  offer,
  locale,
  serverTime,
  canonicalUrl,
}: OfferDetailsViewProps) {
  const { t } = useTranslation("offers");
  const [ended, setEnded] = useState(false);
  const onEnded = useCallback((value: boolean) => setEnded(value), []);
  const bookHref = offerBookHref(locale, offer.slug, offer.id);
  const discount = toNumber(offer.discount_percentage);
  const sessions = toNumber(offer.sessions_count);
  const booked = toNumber(offer.booked_count);
  const gallery = [
    resolveOfferImageUrl(offer.cover_image) || resolveOfferImageUrl(offer.image),
    ...(offer.gallery_images || [])
      .map((image) => resolveOfferImageUrl(image))
      .filter(Boolean),
  ].filter((src, index, arr) => src && arr.indexOf(src) === index);

  const category = offer.categories?.[0];
  const categoryName = category
    ? localizedName(category.name, locale)
    : "";

  const infoCards = [
    sessions ? { label: t("sessions", { count: sessions }), value: true } : null,
    offer.visit_duration
      ? { label: t("visitDuration"), value: offer.visit_duration }
      : null,
    offer.location_type
      ? { label: t("locationType"), value: offer.location_type }
      : null,
    toNumber(offer.validity_days)
      ? {
          label: t("validityDays", { count: toNumber(offer.validity_days) as number }),
          value: true,
        }
      : null,
  ].filter(Boolean) as { label: string; value: string | true }[];

  const ctaClass =
    "inline-flex min-h-12 items-center justify-center rounded-2xl px-6 font-bold transition focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-sky/40";

  return (
    <div className="mx-auto w-full min-w-0 max-w-[1440px] overflow-x-clip px-4 pb-28 sm:px-6 lg:pb-16">
      <nav aria-label="Breadcrumb" className="py-5 sm:py-6">
        <ol className="inline-flex max-w-full flex-wrap items-center gap-1 rounded-full bg-white px-2 py-1 shadow-[0_8px_24px_rgba(20,48,135,0.06)] ring-1 ring-line-soft">
          <li>
            <a href={localePath(locale, "/")} className="rounded-full px-2.5 py-1 text-sm font-medium text-ink-muted transition hover:text-brand">
              {t("breadcrumb.home")}
            </a>
          </li>
          <li aria-hidden className="text-ink-subtle">
            <ChevronLeft className="hh-forward size-3.5" />
          </li>
          <li>
            <a href={localePath(locale, OFFERS_WEBSITE_BASE_PATH)} className="rounded-full px-2.5 py-1 text-sm font-medium text-ink-muted transition hover:text-brand">
              {t("breadcrumb.offers")}
            </a>
          </li>
          {categoryName && category ? (
            <>
              <li aria-hidden className="text-ink-subtle">
                <ChevronLeft className="hh-forward size-3.5" />
              </li>
              <li>
                <a
                  href={`${localePath(locale, OFFERS_WEBSITE_BASE_PATH)}?category_id=${category.id}`}
                  className="rounded-full px-2.5 py-1 text-sm font-medium text-ink-muted transition hover:text-brand"
                >
                  {categoryName}
                </a>
              </li>
            </>
          ) : null}
          <li aria-hidden className="text-ink-subtle">
            <ChevronLeft className="hh-forward size-3.5" />
          </li>
          <li
            aria-current="page"
            className="min-w-0 max-w-[min(100%,16rem)] truncate rounded-full bg-brand px-2.5 py-1 text-sm font-semibold text-white sm:max-w-[28rem]"
          >
            {offer.name}
          </li>
        </ol>
      </nav>

      <div className="grid min-w-0 items-start gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(300px,380px)] lg:gap-8">
        <div className="flex min-w-0 flex-col gap-6 sm:gap-8 lg:gap-10">
          <OfferGallery
            images={gallery}
            alt={offer.name}
            label={t("gallery")}
          />

          {!ended ? <OfferPaymentMethods /> : null}

          <div className="rounded-[28px] border border-line-soft bg-white p-5 shadow-[0_18px_50px_rgba(20,48,135,0.08)] lg:hidden">
            <OfferSummary
              offer={offer}
              locale={locale}
              t={t}
              discount={discount}
              booked={booked}
              ended={ended}
              onEnded={onEnded}
              serverTime={serverTime}
              bookHref={bookHref}
              canonicalUrl={canonicalUrl}
              ctaClass={ctaClass}
              isPageHeading
            />
          </div>

          <RelatedOffers
            locale={locale}
            offerId={offer.id}
            embedded={offer.related_offers}
            className="lg:hidden"
            sectionId="related-offers-mobile"
          />

          <div className="flex flex-col gap-8 rounded-[28px] border border-line-soft bg-white p-5 shadow-[0_12px_40px_rgba(20,48,135,0.06)] sm:p-8">
          {!isListEmpty(offer.highlights) ? (
            <ChipList items={offer.highlights!} title={t("highlights")} />
          ) : null}
          {!isListEmpty(offer.package_includes) ? (
            <CheckList items={offer.package_includes!} title={t("includes")} />
          ) : null}
          {!isListEmpty(offer.suitable_conditions) ? (
            <ChipList items={offer.suitable_conditions!} title={t("suitable")} />
          ) : null}

          {infoCards.length > 0 || !isRichTextEmpty(offer.cancellation_policy) ? (
            <section>
              {infoCards.length > 0 ? (
                <div className="grid grid-cols-1 gap-2 xs:grid-cols-2 sm:gap-3 md:grid-cols-4">
                  {infoCards.map((card) => (
                    <div
                      key={card.label}
                      className="break-words rounded-2xl border border-sky-100 bg-sky-50 p-3 text-xs font-bold text-brand sm:p-4 sm:text-sm"
                    >
                      {card.value === true ? card.label : (
                        <>
                          <p className="mb-1 text-xs font-medium text-ink-muted">{card.label}</p>
                          <p>{card.value}</p>
                        </>
                      )}
                    </div>
                  ))}
                </div>
              ) : null}
              {!isRichTextEmpty(offer.cancellation_policy) ? (
                <div className="mt-4">
                  <h3 className="mb-2 text-lg font-semibold text-brand">
                    {t("cancellation")}
                  </h3>
                  <RichText html={offer.cancellation_policy} />
                </div>
              ) : null}
            </section>
          ) : null}

          {!isRichTextEmpty(offer.why_choose_home_healers) ? (
            <section>
              <h2 className="mb-3 text-heading-sm font-bold text-brand">
                {t("whyChoose")}
              </h2>
              <RichText html={offer.why_choose_home_healers} />
            </section>
          ) : null}

          {!isListEmpty(offer.patient_journey) ? (
            <section>
              <h2 className="mb-4 text-heading-sm font-bold text-brand">
                {t("journey")}
              </h2>
              <ol className="relative flex flex-col gap-5 before:absolute before:inset-y-4 before:start-[1.1rem] before:w-0.5 before:bg-sky-100">
                {offer.patient_journey!.map((step, index) => (
                  <li key={step} className="relative flex gap-4">
                    <span className="flex size-9 shrink-0 items-center justify-center rounded-full bg-brand text-sm font-bold text-white ring-4 ring-white">
                      {formatOfferNumber(index + 1, locale)}
                    </span>
                    <p className="flex-1 rounded-2xl bg-surface-subtle px-4 py-2.5 text-ink">{step}</p>
                  </li>
                ))}
              </ol>
            </section>
          ) : null}

          {!isRichTextEmpty(offer.before_treatment) ||
          !isRichTextEmpty(offer.after_treatment) ? (
            <section className="grid gap-6 md:grid-cols-2">
              {!isRichTextEmpty(offer.before_treatment) ? (
                <div>
                  <h2 className="mb-3 text-heading-sm font-bold text-brand">
                    {t("before")}
                  </h2>
                  <RichText html={offer.before_treatment} />
                </div>
              ) : null}
              {!isRichTextEmpty(offer.after_treatment) ? (
                <div>
                  <h2 className="mb-3 text-heading-sm font-bold text-brand">
                    {t("after")}
                  </h2>
                  <RichText html={offer.after_treatment} />
                </div>
              ) : null}
            </section>
          ) : null}

          {!isRichTextEmpty(offer.benefits) ? (
            <section>
              <h2 className="mb-3 text-heading-sm font-bold text-brand">
                {t("benefits")}
              </h2>
              <RichText html={offer.benefits} />
            </section>
          ) : null}

          {!isRichTextEmpty(offer.description) ? (
            <section>
              <h2 className="mb-3 text-heading-sm font-bold text-brand">
                {t("description")}
              </h2>
              <RichText html={offer.description} />
            </section>
          ) : null}

          {!isRichTextEmpty(offer.terms_conditions) ? (
            <section>
              <h2 className="mb-3 text-heading-sm font-bold text-brand">
                {t("terms")}
              </h2>
              <RichText html={offer.terms_conditions} />
            </section>
          ) : null}

          {!isListEmpty(offer.faqs) ? (
            <OfferFaqAccordion faqs={offer.faqs!} title={t("faq")} />
          ) : null}

          {!isListEmpty(offer.reviews) ? (
            <OfferReviews reviews={offer.reviews!} locale={locale} />
          ) : null}

          </div>
        </div>

        <aside className="hidden w-full lg:sticky lg:top-28 lg:z-20 lg:flex lg:max-h-[calc(100dvh-7.5rem)] lg:flex-col lg:gap-4 lg:self-start lg:overflow-hidden">
          <div className="shrink-0 rounded-[28px] border border-line-soft bg-white p-5 shadow-[0_18px_50px_rgba(20,48,135,0.08)]">
            <OfferSummary
              offer={offer}
              locale={locale}
              t={t}
              discount={discount}
              booked={booked}
              ended={ended}
              onEnded={onEnded}
              serverTime={serverTime}
              bookHref={bookHref}
              canonicalUrl={canonicalUrl}
              ctaClass={ctaClass}
              showTitle
              dense
            />
          </div>
          <RelatedOffers
            locale={locale}
            offerId={offer.id}
            embedded={offer.related_offers}
            layout="sidebar"
            sectionId="related-offers"
            className="min-h-0 flex-1 overflow-y-auto"
          />
        </aside>
      </div>

      <StickyBookingBar
        name={offer.name}
        price={offer.price}
        currency={offer.currency}
        locale={locale}
        href={bookHref}
        ended={ended}
      />
    </div>
  );
}

function OfferSummary({
  offer,
  locale,
  t,
  discount,
  booked,
  ended,
  onEnded,
  serverTime,
  bookHref,
  canonicalUrl,
  ctaClass,
  showTitle = true,
  isPageHeading = false,
  dense = false,
}: {
  offer: OfferDetails;
  locale: string;
  t: (key: string, opts?: Record<string, unknown>) => string;
  discount: number | null;
  booked: number | null;
  ended: boolean;
  onEnded: (ended: boolean) => void;
  serverTime?: string;
  bookHref: string;
  canonicalUrl: string;
  ctaClass: string;
  showTitle?: boolean;
  isPageHeading?: boolean;
  dense?: boolean;
}) {
  const titleClassName = dense
    ? "line-clamp-2 break-words text-xl font-bold leading-tight text-brand"
    : "break-words text-heading font-bold leading-tight text-brand";

  return (
    <div className={`relative flex flex-col ${dense ? "gap-3" : "gap-4"}`}>
      {discount && discount > 0 ? (
        <span className="w-fit rounded-full bg-danger px-3 py-1 text-sm font-bold text-white shadow-soft">
          {t("off", { percent: Math.round(discount) })}
        </span>
      ) : null}
      {showTitle ? (
        isPageHeading ? (
          <h1 className={titleClassName}>{offer.name}</h1>
        ) : (
          <p className={titleClassName}>{offer.name}</p>
        )
      ) : null}
      <div className="flex flex-wrap items-center gap-3">
        <OfferRating
          rating={offer.display_rating}
          count={offer.display_reviews_count}
          locale={locale}
        />
        {booked ? (
          <span className="text-sm text-ink-soft">
            {t("booked", { count: booked })}
          </span>
        ) : null}
      </div>
      <OfferPriceBlock
        price={offer.price}
        oldPrice={offer.old_price}
        savingsAmount={offer.savings_amount}
        currency={offer.currency}
        locale={locale}
        saveLabel={t("save")}
      />
      {offer.ends_at && serverTime ? (
        <OfferCountdown
          endsAt={offer.ends_at}
          serverTime={serverTime}
          label={(time) => t("endsIn", { time })}
          endedLabel={t("ended")}
          onEndedChange={onEnded}
        />
      ) : null}
      <div id="book" className="flex flex-wrap gap-3">
        {ended ? (
          <span className={`${ctaClass} w-full bg-surface-subtle text-ink-muted`}>
            {t("ended")}
          </span>
        ) : (
          <a
            href={bookHref}
            data-gtm-event="offer_book_click"
            data-gtm-location="offer_details"
            data-gtm-label={offer.name}
            className={`${ctaClass} w-full bg-brand text-white shadow-cta hover:bg-brand-950`}
          >
            {t("bookNow")}
          </a>
        )}
      </div>
      <OfferShare url={canonicalUrl} title={offer.name} compact={dense} />
    </div>
  );
}
