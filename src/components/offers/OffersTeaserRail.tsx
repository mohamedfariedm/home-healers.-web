import { getTranslations } from "@/lib/i18n";
import ScrollCarousel from "@/components/ScrollCarousel";
import type { OfferCard as OfferCardType } from "@/types/offers";
import { localePath, OFFERS_WEBSITE_BASE_PATH } from "@/lib/offers";
import OfferCard from "./OfferCard";
import { ArrowLeft, Sparkles } from "lucide-react";

type OffersTeaserRailProps = {
  offers: OfferCardType[];
  locale: string;
  serverTime?: string;
};

export default async function OffersTeaserRail({
  offers,
  locale,
  serverTime,
}: OffersTeaserRailProps) {
  const { t } = await getTranslations(locale, ["offers"]);
  if (!offers.length) return null;

  const items = offers.slice(0, 8);

  return (
    <section
      aria-labelledby="offers-teaser-heading"
      className="section-shell section-y"
    >
      <div className="mb-6 flex items-end justify-between gap-4 sm:mb-8">
        <div className="flex flex-col gap-3">
          <span className="hh-eyebrow w-fit border-warning/30 bg-warning-soft text-[#b45f06]">
            <Sparkles className="size-3.5" aria-hidden />
            {locale === "ar" ? "عروض لفترة محدودة" : "Limited-time offers"}
          </span>
          <h2 id="offers-teaser-heading" className="text-heading-lg text-brand">
            {t("title")}
          </h2>
        </div>
        <a
          href={localePath(locale, OFFERS_WEBSITE_BASE_PATH)}
          data-gtm-event="offer_click"
          data-gtm-location="homepage_offers_teaser"
          className="hh-btn shrink-0 border border-line bg-white text-brand hover:border-sky hover:bg-sky-50"
        >
          {t("viewAll")}
          <ArrowLeft className="hh-forward size-4" aria-hidden />
        </a>
      </div>

      <div className="md:hidden">
        <ScrollCarousel perView="[--spv:1.15] min-[480px]:[--spv:1.25] sm:[--spv:1.6]" gap={16} autoplayMs={0} dotsVariant="pill" label={t("title")}>
          {items.map((offer, index) => (
            <div key={offer.id} className="h-full pb-2 pt-3">
              <OfferCard offer={offer} locale={locale} serverTime={serverTime} priority={index < 2} headingLevel="h3" compact />
            </div>
          ))}
        </ScrollCarousel>
      </div>

      <div className="hidden gap-4 pt-3 md:grid md:grid-cols-2 lg:grid-cols-4">
        {items.map((offer, index) => (
          <OfferCard
            key={offer.id}
            offer={offer}
            locale={locale}
            serverTime={serverTime}
            priority={index < 4}
            headingLevel="h3"
            compact
          />
        ))}
      </div>
    </section>
  );
}
