import { getTranslations } from "@/lib/i18n";
import ScrollCarousel from "@/components/ScrollCarousel";
import type { OfferCard as OfferCardType } from "@/types/offers";
import { localePath, OFFERS_WEBSITE_BASE_PATH } from "@/lib/offers";
import OfferCard from "./OfferCard";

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
      className="mx-auto mt-16 w-full max-w-[1280px] px-4"
    >
      <div className="mb-6 flex items-end justify-between gap-4">
        <h2
          id="offers-teaser-heading"
          className="text-3xl font-semibold text-gray-900"
        >
          {t("title")}
        </h2>
        <a
          href={localePath(locale, OFFERS_WEBSITE_BASE_PATH)}
          data-gtm-event="offer_click"
          data-gtm-location="homepage_offers_teaser"
          className="text-sm font-semibold text-primary hover:underline"
        >
          {t("viewAll")}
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
