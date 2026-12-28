import { getTranslations as initTranslations } from "@/lib/i18n";
import CategoryServicesSection from "@/components/Categories/CategoryServicesSection";
import Bannar from "@/components/home/Bannar";
import { slimBanner, slimCategoryForServicePage } from "@/lib/public-payload";
import {
  buildCanonicalUrl,
  buildCategoryServiceAlternates,
  createMetadata,
} from "@/lib/seo";
import { resolveSocialImage } from "@/lib/seo/social-image";
import {
  createBreadcrumbSchema,
  createServiceSchema,
  renderJsonLd,
} from "@/lib/seo/structured-data";
import {
  getCategory,
  getServiceBySlug,
  getSettings,
} from "@/lib/cached-api";
import { PageHero } from "@/components/Shared/PageHero";
import { localePath } from "@/lib/offers";
import {
  categoryHref,
  getActiveServices,
  getCategorySlug,
  getServiceSlug,
  isActiveRecord,
  serviceHref,
  unwrapDetail,
} from "@/lib/slugs";
import { Metadata } from "next";
import { notFound, permanentRedirect } from "next/navigation";
import type { Category, Service } from "@/types/booking";


async function loadCategoryService(
  locale: string,
  categoryKey: string,
  serviceKey: string,
) {
  const decodedCategory = decodeURIComponent(categoryKey);
  const decodedService = decodeURIComponent(serviceKey);

  const [categoryRes, serviceRes] = await Promise.all([
    getCategory(locale, decodedCategory),
    getServiceBySlug(locale, decodedService),
  ]);

  const category = unwrapDetail<Category>(categoryRes);
  const service = unwrapDetail<Service>(serviceRes);

  if (!category || !isActiveRecord(category)) return null;
  if (!service || !isActiveRecord(service)) return null;

  const activeServices = getActiveServices(category.services);
  const belongsToCategory =
    (service.category?.id != null && service.category.id === category.id) ||
    getCategorySlug(service.category, locale) ===
      getCategorySlug(category, locale) ||
    activeServices.some(
      (item) =>
        getServiceSlug(item, locale) === getServiceSlug(service, locale),
    );

  if (!belongsToCategory) return null;

  return {
    category: { ...category, services: activeServices },
    service,
    requestedCategory: decodedCategory,
    requestedService: decodedService,
  };
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string; slug: string; serviceSlug: string }>;
}): Promise<Metadata> {
  const { locale, slug, serviceSlug } = await params;
  const fallbackPath = `/categories/${slug}/${serviceSlug}`;

  try {
    const loaded = await loadCategoryService(locale, slug, serviceSlug);
    if (!loaded) {
      return createMetadata(
        null,
        locale,
        fallbackPath,
        { title: "Home Healers" },
        { preferPathCanonical: true },
      );
    }

    const categorySlug =
      getCategorySlug(loaded.category, locale) || loaded.requestedCategory;
    const localizedServiceSlug =
      getServiceSlug(loaded.service, locale) || loaded.requestedService;
    const path = `/categories/${encodeURIComponent(categorySlug)}/${encodeURIComponent(localizedServiceSlug)}`;
    const canonical = buildCanonicalUrl(locale, path);

    const title =
      (typeof loaded.service.meta_title === "object"
        ? loaded.service.meta_title?.[locale]
        : loaded.service.meta_title) ||
      loaded.service.name ||
      loaded.category.name ||
      "Home Healers";

    const description =
      (typeof loaded.service.meta_description === "object"
        ? loaded.service.meta_description?.[locale]
        : loaded.service.meta_description) ||
      (typeof loaded.service.description === "string"
        ? loaded.service.description.replace(/<[^>]+>/g, "").slice(0, 160)
        : "") ||
      `Services in ${loaded.category.name}`;

    const image = resolveSocialImage(loaded.service.image?.[0]?.original);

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
        languages: buildCategoryServiceAlternates(
          loaded.category.slug,
          loaded.service.slug,
          localizedServiceSlug,
          categorySlug,
        ),
      },
      openGraph: {
        ...baseMeta.openGraph,
        title,
        description,
        url: canonical,
        images: [{ url: image }],
      },
      twitter: {
        ...baseMeta.twitter,
        title,
        description,
        images: [image],
      },
    };
  } catch (error) {
    console.error("Error generating category service metadata:", error);
    return createMetadata(
      null,
      locale,
      fallbackPath,
      { title: "Home Healers" },
      { preferPathCanonical: true },
    );
  }
}

export default async function CategoryServicePage({
  params,
}: {
  params: Promise<{ locale: string; slug: string; serviceSlug: string }>;
}) {
  const { locale, slug, serviceSlug } = await params;
  const { t } = await initTranslations(locale, ["common"]);
  const loaded = await loadCategoryService(locale, slug, serviceSlug);

  if (!loaded) {
    notFound();
  }

  const categorySlug = getCategorySlug(loaded.category, locale);
  const canonicalServiceSlug = getServiceSlug(loaded.service, locale);
  const nestedCategorySlug = getCategorySlug(loaded.service.category, locale);

  if (nestedCategorySlug && categorySlug && nestedCategorySlug !== categorySlug) {
    permanentRedirect(
      serviceHref(locale, nestedCategorySlug, canonicalServiceSlug),
    );
  }

  if (
    (categorySlug && categorySlug !== loaded.requestedCategory) ||
    (canonicalServiceSlug && canonicalServiceSlug !== loaded.requestedService)
  ) {
    permanentRedirect(
      serviceHref(
        locale,
        categorySlug || loaded.requestedCategory,
        canonicalServiceSlug || loaded.requestedService,
      ),
    );
  }

  const settings = await getSettings(locale);
  const homeBanners = settings?.data?.[0]?.setting?.banners?.filter(
    (b: { page: string }) => b.page === "categories",
  );

  const serviceName = loaded.service.name || loaded.category.name || "Home Healers";
  const serviceDescription =
    (typeof loaded.service.meta_description === "object"
      ? loaded.service.meta_description?.[locale]
      : loaded.service.meta_description) ||
    (typeof loaded.service.description === "string"
      ? loaded.service.description.replace(/<[^>]+>/g, "").slice(0, 160)
      : `Services in ${loaded.category.name}`);
  const serviceUrl = buildCanonicalUrl(
    locale,
    `/categories/${encodeURIComponent(categorySlug || loaded.requestedCategory)}/${encodeURIComponent(canonicalServiceSlug || loaded.requestedService)}`,
  );

  return (
    <div className="page-shell bg-ice-gradient pb-24 sm:pb-12">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: renderJsonLd(
            createServiceSchema({
              name: serviceName,
              description: String(serviceDescription || serviceName),
              provider: {
                name: "Home Healers",
                url: "https://home-healers.com",
              },
              areaServed: "Saudi Arabia",
              serviceType: loaded.category.name,
            }),
          ),
        }}
      />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: renderJsonLd(
            createBreadcrumbSchema([
              { name: "Home", url: buildCanonicalUrl(locale, "") },
              {
                name: loaded.category.name || "Categories",
                url: buildCanonicalUrl(
                  locale,
                  `/categories/${encodeURIComponent(categorySlug || loaded.requestedCategory)}`,
                ),
              },
              { name: serviceName, url: serviceUrl },
            ]),
          ),
        }}
      />
      <PageHero
        title={loaded.service.name || loaded.category.name}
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
            href: categoryHref(
              locale,
              categorySlug || loaded.requestedCategory,
            ),
          },
          {
            label: loaded.service.name || loaded.category.name,
            isActive: true,
          },
        ]}
      />

      <CategoryServicesSection
        locale={locale}
        category={slimCategoryForServicePage(
          loaded.category,
          canonicalServiceSlug || loaded.requestedService,
          locale,
        )}
        activeServiceSlug={canonicalServiceSlug || loaded.requestedService}
      />

      {homeBanners?.length > 0 &&
        homeBanners.map((banner: { id?: number }, index: number) => (
          <Bannar key={banner.id ?? index} banner={slimBanner(banner)} />
        ))}
    </div>
  );
}
