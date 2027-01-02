import { getTranslations as initTranslations } from "@/lib/i18n";
import BlogRelatedSection from "./_components/BlogSection";
import BlogLeadForm from "./_components/BlogLeadForm";
import { blogSlugMatchesLocale } from "@/lib/blog-slug-locale";
import {
  buildCanonicalUrl,
  buildExactSlugAlternates,
  createMetadata,
} from "@/lib/seo";
import { toIso8601Date } from "@/lib/seo/dates";
import { resolveBlogRedirectDestination } from "@/lib/seo/blog-redirect-lookup";
import { resolveSocialImage } from "@/lib/seo/social-image";
import {
  createArticleSchema,
  createBreadcrumbSchema,
  renderJsonLd,
} from "@/lib/seo/structured-data";
import { getBlogs, getSettings, getSingleBlog } from "@/lib/cached-api";
import { fillRelatedBlogs, isPublishedBlog } from "@/lib/public-payload";
import { getLocalizedImageUrl } from "@/lib/image-url";
import { getBlogRedirectUrl, getNewsTitle, isActiveRecord, unwrapDetail } from "@/lib/slugs";
import {
  isSamePath,
  normalizeRedirectTarget,
  toAbsoluteRedirectUrl,
} from "@/lib/seo/redirects";
import { PageHero } from "@/components/Shared/PageHero";
import { localePath } from "@/lib/offers";
import { notFound, permanentRedirect } from "next/navigation";


async function loadBlog(locale: string, param: string) {
  const decoded = decodeURIComponent(param);
  if (/^\d+$/.test(decoded)) return null;

  const bySlug = await getSingleBlog(locale, decoded);
  const slugData = unwrapDetail<Record<string, unknown>>(bySlug);
  if (!slugData || !blogSlugMatchesLocale(slugData, locale, decoded)) return null;
  if (!isActiveRecord(slugData as { active?: number | boolean | string })) return null;
  if (!isPublishedBlog(slugData)) return null;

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
  if (!loaded) notFound();

  const data = loaded.data;
  const requestedSlug = decodeURIComponent(blogID);
  const path = `/blog/${encodeURIComponent(requestedSlug)}`;
  const canonical = buildCanonicalUrl(locale, path);
  const title =
    localizedMeta(data?.meta_title, locale) ||
    getNewsTitle(data, locale) ||
    "Home Healers";
  const description = localizedMeta(data?.meta_description, locale);

  const image = resolveSocialImage(
    getLocalizedImageUrl(data?.image, locale) || undefined,
  );
  const publishedRaw =
    localizedMeta(data?.date, locale) ||
    localizedMeta(data?.created_at, locale);
  const modifiedRaw =
    localizedMeta(data?.updated_at, locale) || publishedRaw;
  const datePublished = toIso8601Date(publishedRaw);
  const dateModified = toIso8601Date(modifiedRaw) || datePublished;
  const languages = buildExactSlugAlternates("/blog", data?.slug);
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
      ...(languages ? { languages } : {}),
    },
    openGraph: {
      ...baseMeta.openGraph,
      type: "article",
      title,
      description: description || baseMeta.description,
      url: canonical,
      ...(datePublished ? { publishedTime: datePublished } : {}),
      ...(dateModified ? { modifiedTime: dateModified } : {}),
      images: [{ url: image, alt: title }],
    },
    twitter: {
      ...baseMeta.twitter,
      title,
      description: description || baseMeta.description,
      images: [image],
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

  const blogSlug = loaded.requested;
  const currentPath = localePath(locale, `/blog/${encodeURIComponent(blogSlug)}`);
  const resolved = await resolveBlogRedirectDestination(locale, blogSlug, currentPath);
  const fallbackRaw = normalizeRedirectTarget(getBlogRedirectUrl(loaded.data, locale));
  const fallback = fallbackRaw ? toAbsoluteRedirectUrl(fallbackRaw) : null;
  const redirectTarget =
    resolved ||
    (fallback && !isSamePath(fallback, currentPath) ? fallback : null);
  if (redirectTarget) {
    permanentRedirect(redirectTarget);
  }

  const articleTitle = getNewsTitle(loaded.data, locale);
  const articleImage = resolveSocialImage(
    getLocalizedImageUrl(loaded.data?.image, locale) || undefined,
  );
  const publishedRaw =
    localizedMeta(loaded.data?.date, locale) ||
    localizedMeta(loaded.data?.created_at, locale);
  const modifiedRaw =
    localizedMeta(loaded.data?.updated_at, locale) || publishedRaw;
  const datePublished = toIso8601Date(publishedRaw);
  const dateModified = toIso8601Date(modifiedRaw) || datePublished;
  const canonical = buildCanonicalUrl(
    locale,
    `/blog/${encodeURIComponent(blogSlug || decodeURIComponent(blogID))}`,
  );
  const articleSchema = createArticleSchema({
    headline: articleTitle || "Home Healers",
    description: localizedMeta(loaded.data?.meta_description, locale),
    image: articleImage,
    datePublished,
    dateModified,
    url: canonical,
    inLanguage: locale === "en" ? "en-SA" : "ar-SA",
  });
  const breadcrumbSchema = createBreadcrumbSchema([
    { name: t("hero.home", { ns: "blog" }), url: buildCanonicalUrl(locale, "/") },
    { name: t("hero.breadcrumb", { ns: "blog" }), url: buildCanonicalUrl(locale, "/blog") },
    { name: articleTitle || t("hero.breadcrumb", { ns: "blog" }), url: canonical },
  ]);

  return (
    <div className="relative w-full bg-ice-gradient pb-24 sm:pb-12">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: renderJsonLd(articleSchema) }}
      />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: renderJsonLd(breadcrumbSchema) }}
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
          related_blogs: fillRelatedBlogs(
            loaded.data,
            loaded.data.related_blogs,
            (blogsRes as any)?.data || [],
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
