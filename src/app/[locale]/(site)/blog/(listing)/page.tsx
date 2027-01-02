import { getTranslations as initTranslations } from "@/lib/i18n";
import BlogAnimationSection from "@/components/Blog/BlogAnimationSection";
import Bannar from "@/components/home/Bannar";
import { buildCanonicalUrl, createMetadata } from "@/lib/seo";
import { createBreadcrumbSchema, createCollectionPageSchema, renderJsonLd } from "@/lib/seo/structured-data";
import { getBlogs, getSettings } from "@/lib/cached-api";
import { slimBanner, slimBlogForHome } from "@/lib/public-payload";
import { PageHero } from "@/components/Shared/PageHero";
import { localePath } from "@/lib/offers";
import {
  BLOG_ITEMS_PER_PAGE,
  isBlogPageOutOfRange,
  paginateBlogArticles,
  parseBlogPage,
} from "@/lib/seo/blog-pagination";
import { notFound } from "next/navigation";

export async function generateMetadata({
  params,
  searchParams,
}: {
  params: Promise<{ locale: string }>;
  searchParams: Promise<{ page?: string | string[] }>;
}) {
  const { locale } = await params;
  const page = parseBlogPage((await searchParams).page);
  const settings = await getSettings(locale);
  const seo = settings?.data[0]?.setting?.seo["blogs"];
  const path = page > 1 ? `/blog?page=${page}` : "/blog";

  const meta = createMetadata(
    seo,
    locale,
    path,
    {
      title: "Home Healers | Blog",
      description: "Health articles and physiotherapy tips from Home Healers",
    },
    { preferPathCanonical: page > 1 },
  );

  if (page <= 1) return meta;

  return {
    ...meta,
    alternates: {
      ...meta.alternates,
      canonical: buildCanonicalUrl(locale, path),
    },
  };
}

async function page({
  params,
  searchParams,
}: {
  params: Promise<{ locale: string }>;
  searchParams: Promise<{ page?: string | string[] }>;
}) {
  const { locale } = await params;
  const currentPage = parseBlogPage((await searchParams).page);
  const { t } = await initTranslations(locale, ["blog"]);
  const [{ data }, settings] = await Promise.all([
    getBlogs(locale).catch(() => ({ data: [] })),
    getSettings(locale),
  ]);

  const articles = (data || []).map(slimBlogForHome);
  if (isBlogPageOutOfRange(articles.length, currentPage, BLOG_ITEMS_PER_PAGE)) notFound();
  const { pageArticles, totalPages } = paginateBlogArticles(articles, currentPage);

  const homeBanners = settings?.data?.[0]?.setting?.banners?.filter(
    (banner: any) => banner.page === "blogs"&& banner.type === "web"
  );

  const pageHref = (page: number) =>
    localePath(locale, page > 1 ? `/blog?page=${page}` : "/blog");

  const listingUrl = buildCanonicalUrl(locale, currentPage > 1 ? `/blog?page=${currentPage}` : "/blog");

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: renderJsonLd(
            createCollectionPageSchema({
              name: t("hero.title"),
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
              { name: t("hero.home"), url: buildCanonicalUrl(locale, "/") },
              { name: t("hero.breadcrumb"), url: listingUrl },
            ]),
          ),
        }}
      />
      <div className="page-shell bg-ice-gradient pb-24 sm:pb-12">
        {currentPage > 1 ? <link rel="prev" href={pageHref(currentPage - 1)} /> : null}
        {currentPage < totalPages ? <link rel="next" href={pageHref(currentPage + 1)} /> : null}
        <PageHero
          title={t("hero.title")}
          breadcrumbItems={[
            {
              label: t("hero.home"),
              href: localePath(locale, "/"),
            },
            {
              label: t("hero.breadcrumb"),
              isActive: true,
            },
          ]}
        />

        <BlogAnimationSection
          data={pageArticles}
          locale={locale}
          currentPage={currentPage}
          totalPages={totalPages}
        />

        {homeBanners?.length > 0 &&
          homeBanners.map((banner: any, index: number) => (
            <div key={index} className="section-shell pb-8">
              <Bannar banner={slimBanner(banner)} />
            </div>
          ))}
      </div>
    </>
  );
}

export default page;
