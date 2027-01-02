import { getTranslations as initTranslations } from "@/lib/i18n";
import CategoriesGrid from "@/components/Categories/CategoriesGrid";
import Bannar from "@/components/home/Bannar";
import { buildCanonicalUrl, createMetadata } from "@/lib/seo";
import { createBreadcrumbSchema, createCollectionPageSchema, renderJsonLd } from "@/lib/seo/structured-data";
import { getCategories, getSettings } from "@/lib/cached-api";
import { slimBanner, slimCategoryCard } from "@/lib/public-payload";
import { PageHero } from "@/components/Shared/PageHero";
import { localePath } from "@/lib/offers";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  const settings = await getSettings(locale);
  const seo = settings?.data[0]?.setting?.seo?.["categories"];

  return createMetadata(seo, locale, "/categories", {
    title: "Home Healers | Categories",
    description: "Browse our medical specialties and categories",
  });
}

export default async function CategoriesPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  const { t } = await initTranslations(locale, ["common"]);
  const [categoriesData, settings] = await Promise.all([
    getCategories(locale),
    getSettings(locale),
  ]);

  const homeBanners = settings?.data?.[0]?.setting?.banners?.filter(
    (b: { page: string }) => b.page === "categories",
  );

  const listingUrl = buildCanonicalUrl(locale, "/categories");

  return (
    <div className="page-shell bg-ice-gradient pb-24 sm:pb-12">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: renderJsonLd(
            createCollectionPageSchema({
              name: t("categories.hero.title", { ns: "common" }),
              url: listingUrl,
            }),
          ),
        }}
      />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: renderJsonLd(
            createBreadcrumbSchema([
              { name: t("categories.hero.home", { ns: "common" }), url: buildCanonicalUrl(locale, "/") },
              { name: t("categories.hero.breadcrumb", { ns: "common" }), url: listingUrl },
            ]),
          ),
        }}
      />
      <PageHero
        title={t("categories.hero.title", { ns: "common" })}
        breadcrumbItems={[
          {
            label: t("categories.hero.home", { ns: "common" }),
            href: localePath(locale, "/"),
          },
          {
            label: t("categories.hero.breadcrumb", { ns: "common" }),
            isActive: true,
          },
        ]}
      />

      <div className="section-shell py-8 sm:py-12 lg:py-14">
        <CategoriesGrid
          locale={locale}
          categories={(categoriesData?.data || []).map(slimCategoryCard)}
        />
      </div>

      {homeBanners?.length > 0 &&
        homeBanners.map((banner: { id?: number }, index: number) => (
          <div key={banner.id ?? index} className="section-shell pb-8">
            <Bannar banner={slimBanner(banner)} />
          </div>
        ))}
    </div>
  );
}
