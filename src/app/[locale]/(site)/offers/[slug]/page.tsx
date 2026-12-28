import { getTranslations as initTranslations } from "@/lib/i18n";
import OfferDetailsView from "@/components/offers/OfferDetailsView";
import {
  buildCanonicalUrl,
  buildLanguageAlternates,
  buildLocalizedSlugAlternates,
  ogLocale,
} from "@/lib/seo";
import { createBreadcrumbSchema, renderJsonLd } from "@/lib/seo/structured-data";
import {
  DEFAULT_OFFER_OG_IMAGE,
  localizedName,
  OFFERS_WEBSITE_BASE_PATH,
  one,
  offerHref,
  offerOgImage,
  safeDecodeUriSlug,
  toAbsoluteUrl,
} from "@/lib/offers";
import { getOfferSlug } from "@/lib/slugs";
import { getOfferBySlug } from "@/lib/cached-api";
import { resolveSocialImage } from "@/lib/seo/social-image";
import type { OfferDetails } from "@/types/offers";
import type { Metadata } from "next";
import { notFound, permanentRedirect } from "next/navigation";


type PageProps = {
  params: Promise<{ locale: string; slug: string }>;
};

export async function generateMetadata({
  params,
}: PageProps): Promise<Metadata> {
  const { locale, slug } = await params;
  const decodedSlug = safeDecodeUriSlug(slug);
  const res = await getOfferBySlug(locale, decodedSlug);
  const offer = one<OfferDetails>(res);
  if (!offer || res?._httpStatus === 404 || res?._httpStatus === 410) {
    notFound();
  }

  const title = offer.meta_title || offer.name;
  const description = offer.meta_description || offer.short_description || "";
  const offerSlug = getOfferSlug(offer, locale) || decodedSlug;
  const path = `${OFFERS_WEBSITE_BASE_PATH}/${encodeURIComponent(offerSlug)}`;
  const canonical =buildCanonicalUrl(locale, path);
  const image = resolveSocialImage(
    toAbsoluteUrl(offerOgImage(offer)) || DEFAULT_OFFER_OG_IMAGE,
  );

  return {
    title,
    description,
    robots: { index: true, follow: true },
    alternates: {
      canonical,
      languages:
        offer.slug && typeof offer.slug === "object"
          ? buildLocalizedSlugAlternates(
              OFFERS_WEBSITE_BASE_PATH,
              offer.slug,
              offerSlug,
            )
          : buildLanguageAlternates(path),
    },
    openGraph: {
      type: "website",
      title,
      description,
      url: canonical,
      siteName: "Home Healers",
      locale: ogLocale(locale),
      images: [{ url: image, width: 1200, height: 630, alt: offer.name }],
    },
    twitter: {
      card: "summary_large_image",
      title,
      description,
      images: [image],
    },
    other: {
      "og:type": "product",
      "og:locale:alternate": locale === "ar" ? "en_SA" : "ar_SA",
      "product:price:amount": String(offer.price ?? ""),
      "product:price:currency": String(offer.currency || "SAR"),
    },
  };
}

export default async function OfferDetailsPage({ params }: PageProps) {
  const { locale, slug } = await params;
  const decodedSlug = safeDecodeUriSlug(slug);
  const res = await getOfferBySlug(locale, decodedSlug);

  if (!res) {
    throw new Error("Failed to load offer");
  }
  if (res._httpStatus === 404 || res._httpStatus === 410) {
    notFound();
  }
  if (res._httpStatus && res._httpStatus >= 500) {
    throw new Error("Offer details unavailable");
  }

  const offer = one<OfferDetails>(res);
  if (!offer) notFound();

  const offerSlug = getOfferSlug(offer, locale);
  if (offerSlug && safeDecodeUriSlug(offerSlug) !== decodedSlug) {
    permanentRedirect(offerHref(locale, offerSlug));
  }

  const { t } = await initTranslations(locale, ["offers"]);
  const path = `${OFFERS_WEBSITE_BASE_PATH}/${encodeURIComponent(offerSlug || decodedSlug)}`;
  const canonical = offer.canonical_url || buildCanonicalUrl(locale, path);
  const category = offer.categories?.[0];
  const categoryName = category ? localizedName(category.name, locale) : "";

  const crumbs = [
    { name: t("breadcrumb.home"), url: buildCanonicalUrl(locale, "/") },
    {
      name: t("breadcrumb.offers"),
      url: buildCanonicalUrl(locale, OFFERS_WEBSITE_BASE_PATH),
    },
  ];
  if (categoryName) {
    crumbs.push({
      name: categoryName,
      url: buildCanonicalUrl(
        locale,
        `${OFFERS_WEBSITE_BASE_PATH}?category_id=${category!.id}`,
      ),
    });
  }
  crumbs.push({ name: offer.name, url: canonical });

  const faqSchema =
    offer.faqs && offer.faqs.length > 0
      ? {
          "@context": "https://schema.org",
          "@type": "FAQPage",
          mainEntity: offer.faqs.map((faq) => ({
            "@type": "Question",
            name: faq.question,
            acceptedAnswer: {
              "@type": "Answer",
              text: faq.answer,
            },
          })),
        }
      : null;

  return (
    <div className="w-full overflow-x-clip bg-[linear-gradient(180deg,#eef4ff_0%,#f7fbff_240px,#ffffff_100%)]">
      {offer.structured_data ? (
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{
            __html: JSON.stringify(offer.structured_data),
          }}
        />
      ) : null}
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: renderJsonLd(createBreadcrumbSchema(crumbs)),
        }}
      />
      {faqSchema ? (
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(faqSchema) }}
        />
      ) : null}
      <OfferDetailsView
        offer={offer}
        locale={locale}
        serverTime={res.server_time}
        canonicalUrl={canonical}
      />
    </div>
  );
}
