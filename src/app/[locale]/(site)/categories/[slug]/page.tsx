import { getTranslations as initTranslations } from "@/lib/i18n";
import CategoryDetailSection from "@/components/Categories/CategoryDetailSection";
import Bannar from "@/components/home/Bannar";
import { getCategory, getSettings } from "@/lib/cached-api";
import { slimBanner, slimCategoryForDetail } from "@/lib/public-payload";
import { PageHero } from "@/components/Shared/PageHero";
import { localePath } from "@/lib/offers";
import { getPlainTextFromHtml } from "@/lib/parse-cms-html";
import {
  buildCanonicalUrl,
  buildExactSlugAlternates,
  createMetadata,
  getLocalizedValue,
} from "@/lib/seo";
import { resolveSocialImage } from "@/lib/seo/social-image";
import { createBreadcrumbSchema, renderJsonLd } from "@/lib/seo/structured-data";
import {
  categoryHref,
  getActiveServices,
  getCategorySlug,
  isActiveRecord,
  unwrapDetail,
} from "@/lib/slugs";
import type { Category } from "@/types/booking";
import { Metadata } from "next";
import { notFound, permanentRedirect } from "next/navigation";


async function loadCategory(locale: string, key: string) {
  const decoded = decodeURIComponent(key);
  const res = await getCategory(locale, decoded);
  const category = unwrapDetail<Category>(res);
  if (!category || !isActiveRecord(category)) return null;

  return {
    category: { ...category, services: getActiveServices(category.services) },
    requestedSlug: decoded,
  };
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string; slug: string }>;
}): Promise<Metadata> {
  const { locale, slug } = await params;
  const loaded = await loadCategory(locale, slug);

  if (!loaded) {
    return createMetadata(null, locale, `/categories/${slug}`, {
      title: "Home Healers | Category",
    });
  }

  const categorySlug =
    getCategorySlug(loaded.category, locale) || loaded.requestedSlug;
  const path = `/categories/${encodeURIComponent(categorySlug)}`;
  const canonical = buildCanonicalUrl(locale, path);
  const title =
    getLocalizedValue(loaded.category.meta_title, locale) ||
    (loaded.category.name
      ? `${loaded.category.name} | Home Healers`
      : "Home Healers | Category");
  const description =
    getLocalizedValue(loaded.category.meta_description, locale) ||
    getPlainTextFromHtml(
      getLocalizedValue(loaded.category.description, locale),
    ).slice(0, 160) ||
    (loaded.category.name
      ? `Services in ${loaded.category.name}`
      : "Category details");
  const ogTitle =
    getLocalizedValue(loaded.category.og_title, locale) || title;
  const ogDescription =
    getLocalizedValue(loaded.category.og_description, locale) || description;
  const image = resolveSocialImage(
    loaded.category.image?.[0]?.original ||
      loaded.category.icon?.[0]?.original,
  );

  const baseMeta = createMetadata(
    null,
    locale,
    path,
    { title, description },
    { preferPathCanonical: true },
  );

  return {
    ...baseMeta,
    title,
    description,
    alternates: {
      canonical,
      languages: buildExactSlugAlternates("/categories", loaded.category.slug),
    },
    openGraph: {
      ...baseMeta.openGraph,
      title: ogTitle,
      description: ogDescription,
      url: canonical,
      images: [{ url: image, width: 1200, height: 630 }],
    },
    twitter: {
      ...baseMeta.twitter,
      title: ogTitle,
      description: ogDescription,
      images: [image],
    },
  };
}

export default async function CategoryDetailPage({
  params,
}: {
  params: Promise<{ locale: string; slug: string }>;
}) {
  const { locale, slug } = await params;
  const { t } = await initTranslations(locale, ["common"]);
  const loaded = await loadCategory(locale, slug);

  if (!loaded) {
    notFound();
  }

  const categorySlug = getCategorySlug(loaded.category, locale);
  if (categorySlug && categorySlug !== loaded.requestedSlug) {
    permanentRedirect(categoryHref(locale, categorySlug));
  }

  const settings = await getSettings(locale);
  const homeBanners = settings?.data?.[0]?.setting?.banners?.filter(
    (b: { page: string }) => b.page === "categories",
  );

  const categoryUrl = buildCanonicalUrl(
    locale,
    `/categories/${encodeURIComponent(categorySlug || loaded.requestedSlug)}`,
  );

  return (
    <div className="page-shell bg-ice-gradient pb-24 sm:pb-12">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: renderJsonLd(
            createBreadcrumbSchema([
              { name: t("categories.hero.home", { ns: "common" }), url: buildCanonicalUrl(locale, "/") },
              { name: t("categories.hero.breadcrumb", { ns: "common" }), url: buildCanonicalUrl(locale, "/categories") },
              { name: loaded.category.name, url: categoryUrl },
            ]),
          ),
        }}
      />
      <PageHero
        title={loaded.category.name}
        breadcrumbItems={[
          {
            label: t("categories.hero.home", { ns: "common" }),
            href: localePath(locale, "/"),
          },
          {
            label: t("categories.hero.breadcrumb", { ns: "common" }),
            href: localePath(locale, "/categories"),
          },
          {
            label: loaded.category.name,
            isActive: true,
          },
        ]}
      />

      <CategoryDetailSection
        locale={locale}
        category={slimCategoryForDetail(loaded.category)}
      />

      {homeBanners?.length > 0 &&
        homeBanners.map((banner: { id?: number }, index: number) => (
          <Bannar key={banner.id ?? index} banner={slimBanner(banner)} />
        ))}
    </div>
  );
}
