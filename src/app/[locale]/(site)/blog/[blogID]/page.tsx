import { getTranslations as initTranslations } from "@/lib/i18n";
import BlogRelatedSection from "./_components/BlogSection";
import BlogLeadForm from "./_components/BlogLeadForm";
import BlogRedirect from "./_components/BlogRedirect";
import { blogSlugMatchesLocale } from "@/lib/blog-slug-locale";
import {
  buildCanonicalUrl,
  buildLocalizedSlugAlternates,
  createMetadata,
} from "@/lib/seo";
import { createArticleSchema, renderJsonLd } from "@/lib/seo/structured-data";
import { getBlogs, getSettings, getSingleBlog } from "@/lib/cached-api";
import { hydrateRelatedBlogs } from "@/lib/public-payload";
import { getLocalizedImageUrl } from "@/lib/image-url";
import {
  getBlogRedirectUrl,
  getNewsTitle,
  unwrapDetail,
} from "@/lib/slugs";
import { PageHero } from "@/components/Shared/PageHero";
import { localePath } from "@/lib/offers";
import { notFound } from "next/navigation";


async function loadBlog(locale: string, param: string) {
  const decoded = decodeURIComponent(param);
  if (/^\d+$/.test(decoded)) return null;

  const bySlug = await getSingleBlog(locale, decoded);
  const slugData = unwrapDetail<Record<string, unknown>>(bySlug);
  if (!slugData || !blogSlugMatchesLocale(slugData, locale, decoded)) return null;

  return { data: slugData, requested: decoded };
}

function localizedMeta(
  value: unknown,
  locale: string,
): string {
  if (typeof value === "string") return value;
  if (value && typeof value === "object") {
    const record = value as Record<string, string>;
    return record[locale] || record.en || record.ar || "";
  }
  return "";
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string; blogID: string }>;
}) {
  const { locale, blogID } = await params;
  const settings = await getSettings(locale);
  const seo = settings?.data?.[0]?.setting?.seo?.["blogs"];
  const loaded = await loadBlog(locale, blogID);
  const data = loaded?.data;
  const requestedSlug = decodeURIComponent(blogID);
  const path = `/blog/${encodeURIComponent(requestedSlug)}`;
  const canonical = buildCanonicalUrl(locale, path);
  const title =
    localizedMeta(data?.meta_title, locale) ||
    getNewsTitle(data, locale) ||
    "Home Healers";
  const description = localizedMeta(data?.meta_description, locale);

  const image = getLocalizedImageUrl(data?.image, locale) || undefined;
  const baseMeta = createMetadata(
    seo,
    locale,
    path,
    { title, description, ogType: "article" },
    { preferPathCanonical: true },
  );

  return {
    ...baseMeta,
    title: title || baseMeta.title,
    description: description || baseMeta.description,
    alternates: {
      canonical,
      languages: buildLocalizedSlugAlternates("/blog", data?.slug, requestedSlug),
    },
    openGraph: {
      ...baseMeta.openGraph,
      type: "article",
      title,
      description: description || baseMeta.description,
      url: canonical,
      images: image
        ? [{ url: image, width: 800, height: 600, alt: title }]
        : baseMeta.openGraph?.images,
    },
    twitter: {
      ...baseMeta.twitter,
      title,
      description: description || baseMeta.description,
      images: image ? [image] : baseMeta.twitter?.images,
    },
  };
}

async function page({
  params,
}: {
  params: Promise<{ locale: "ar" | "en"; blogID: string }>;
}) {
  const { locale, blogID } = await params;
  const [{ t }, loaded, blogsRes] = await Promise.all([
    initTranslations(locale, ["blog"]),
    loadBlog(locale, blogID),
    getBlogs(locale).catch(() => ({ data: [] as any[] })),
  ]);

  if (!loaded) {
    notFound();
  }

  const redirectTarget = getBlogRedirectUrl(loaded.data, locale);
  const blogSlug = loaded.requested;

  const articleTitle = getNewsTitle(loaded.data, locale);
  const articleImage = getLocalizedImageUrl(loaded.data?.image, locale) || undefined;
  const publisher = loaded.data?.publisher as { name?: string } | undefined;
  const articleSchema = createArticleSchema({
    headline: articleTitle || "Home Healers",
    description: localizedMeta(loaded.data?.meta_description, locale),
    image: articleImage,
    datePublished: localizedMeta(loaded.data?.date, locale) || localizedMeta(loaded.data?.created_at, locale),
    dateModified: localizedMeta(loaded.data?.updated_at, locale) || localizedMeta(loaded.data?.date, locale),
    authorName: publisher?.name || "Home Healers",
    url: buildCanonicalUrl(
      locale,
      `/blog/${encodeURIComponent(blogSlug || decodeURIComponent(blogID))}`,
    ),
  });

  return (
    <div className="relative w-full bg-ice-gradient pb-24 sm:pb-12">
      {redirectTarget ? <BlogRedirect to={redirectTarget} /> : null}
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: renderJsonLd(articleSchema) }}
      />
      <PageHero
        titleAs="p"
        title={t("hero.title", { ns: "blog" })}
        breadcrumbItems={[
          {
            label: t("hero.home", { ns: "blog" }),
            href: localePath(locale, "/"),
          },
          {
            label: t("hero.breadcrumb", { ns: "blog" }),
            href: localePath(locale, "/blog"),
          },
          {
            label: articleTitle || t("hero.breadcrumb", { ns: "blog" }),
            isActive: true,
          },
        ]}
      />

      <BlogRelatedSection
        data={{
          ...loaded.data,
          related_blogs: hydrateRelatedBlogs(
            loaded.data.related_blogs,
            (blogsRes as any)?.catalog || blogsRes?.data || [],
            locale,
          ),
        }}
        locale={locale}
      />
      <BlogLeadForm
        locale={locale}
        blogTitle={getNewsTitle(loaded.data, locale)}
      />
    </div>
  );
}

export default page;
