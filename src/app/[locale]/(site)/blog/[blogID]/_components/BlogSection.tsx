import Link from "next/link";
import Image from "next/image";
import { demoteH1, enhanceArticleHtml, normalizeCmsHtml, stripCanonicalLinks } from "@/lib/parse-cms-html";
import { toIso8601Date } from "@/lib/seo/dates";
import {
  blogLinkAnchorProps,
  blogLinkHref,
  formatApiDate,
  getNewsTitle,
} from "@/lib/slugs";
import { getLocalizedImageUrl } from "@/lib/image-url";
import { canOptimizeImageSrc } from "@/lib/safe-image";
import BlogShareControls from "./BlogShareControls";

const dict = {
  ar: {
    relatedTopics: "مواضيع",
    related: "متعلقة",
    tags: "هاشتجات",
    noRelated: "لا توجد مواضيع متعلقة متاحة.",
    noTags: "لا توجد هاشتجات متاحة.",
  },
  en: {
    relatedTopics: "Related",
    related: "Topics",
    tags: "Tags",
    noRelated: "No related topics available.",
    noTags: "No tags available.",
  },
};

type Locale = keyof typeof dict;

const FALLBACK_IMAGE = "/assets/images/homehellers/guidance_physical-therapy.svg";

function resolveBlogImage(source: unknown, locale?: string): string {
  return getLocalizedImageUrl(source, locale) || FALLBACK_IMAGE;
}

function plainText(html: string): string {
  return html.replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").trim();
}

export default function BlogRelatedSection({
  data,
  locale,
}: {
  data: any;
  locale: Locale;
}) {
  const t = dict[locale] ?? dict.ar;
  const isRTL = locale === "ar";
  const lang = isRTL ? "ar" : "en";

  const getLocalized = (value: any, loc: Locale): string => {
    if (typeof value === "string") return value;
    if (value && typeof value === "object") {
      if (loc in value) return value[loc] ?? "";
      if ("en" in value) return value.en ?? "";
      if ("ar" in value) return value.ar ?? "";
    }
    return value ?? "";
  };

  const formatDate = (dateString?: string) => formatApiDate(dateString, locale);
  const articleTitle = getNewsTitle(data, locale);
  const articleImage = resolveBlogImage(data?.image, locale);

  const relatedBlogs =
    data?.related_blogs?.map((blog: any) => ({
      title: getNewsTitle(blog, locale) || (isRTL ? "عنوان غير متوفر" : "Untitled"),
      date: formatDate(blog.date),
      image: resolveBlogImage(blog.image, locale),
      href: blogLinkHref(locale, blog),
    })) ?? [];

  const blogTags: string[] =
    data?.tags?.map((tag: any) => (typeof tag === "string" ? tag : getLocalized(tag, locale))) ?? [];

  return (
    <div className="section-shell grid gap-6 py-8 sm:gap-8 sm:py-12 lg:grid-cols-[minmax(0,1fr)_22rem] lg:items-start" dir={isRTL ? "rtl" : "ltr"} lang={lang}>
      <article className="min-w-0 overflow-hidden rounded-4xl border border-line-soft bg-white shadow-card reveal">
        <div className="w-full bg-sky-50">
          {canOptimizeImageSrc(articleImage) ? (
            <Image
              src={articleImage}
              alt={(isRTL ? "صورة المقال " : "Article image ") + articleTitle}
              width={1600}
              height={1000}
              priority
              sizes="(max-width: 1024px) 100vw, 800px"
              className="h-auto w-full"
            />
          ) : (
            <img
              src={articleImage}
              alt={(isRTL ? "صورة المقال " : "Article image ") + articleTitle}
              width={1600}
              height={1000}
              className="h-auto w-full"
            />
          )}
        </div>

        <div className="flex flex-col gap-5 p-5 sm:p-8">
          <div className="flex flex-wrap items-center justify-between gap-3 pe-12 sm:pe-0">
            <time
              dateTime={toIso8601Date(data?.date) || undefined}
              className="inline-flex rounded-full bg-sky-50 px-3 py-1 text-caption font-semibold text-sky-700"
            >
              {formatDate(data?.date)}
            </time>
            <BlogShareControls
              locale={locale}
              title={articleTitle}
              text={plainText(data?.description || "")}
            />
          </div>

          <h1 className="text-balance break-words text-start text-heading font-bold leading-tight text-brand md:text-heading-lg">
            {articleTitle}
          </h1>

          <div
            className="blog-cms-content w-full min-w-0 overflow-x-auto"
            dangerouslySetInnerHTML={{
              __html: enhanceArticleHtml(
                stripCanonicalLinks(
                  demoteH1(normalizeCmsHtml(data?.description || "")),
                ),
              ),
            }}
          />
        </div>
      </article>

      <aside className="flex w-full min-w-0 flex-col gap-4 lg:sticky lg:top-28">
        <div className="rounded-4xl border border-line-soft bg-white p-4 shadow-card sm:p-5">
          <h2 className="mb-4 text-start text-heading-sm font-bold text-brand">
            {t.relatedTopics} <span className="text-sky-700">{t.related}</span>
          </h2>

          {relatedBlogs.length > 0 ? (
            <div className="flex flex-col gap-2">
              {relatedBlogs.map(
                (
                  {
                    title,
                    date,
                    image,
                    href,
                  }: { title: string; date: string; image: string; href: string },
                  index: number,
                ) => (
                  <Link
                    {...blogLinkAnchorProps(href)}
                    key={`${href}-${index}`}
                    className="block min-w-0 rounded-2xl p-2 transition hover:bg-surface-subtle"
                  >
                    <span className="flex min-w-0 items-center gap-3">
                      <span className="relative aspect-[4/3] w-20 shrink-0 overflow-hidden rounded-xl bg-sky-50">
                        <img
                          src={image}
                          alt={title}
                          loading="lazy"
                          decoding="async"
                          className="h-full w-full object-contain"
                        />
                      </span>
                      <span className="min-w-0">
                        <span className="line-clamp-2 text-sm font-semibold leading-6 text-ink">
                          {title}
                        </span>
                        <span className="mt-1 block text-caption text-sky-700">{date}</span>
                      </span>
                    </span>
                  </Link>
                ),
              )}
            </div>
          ) : (
            <p className="text-start text-sm text-ink-soft">{t.noRelated}</p>
          )}
        </div>

        <div className="rounded-4xl border border-line-soft bg-white p-4 shadow-card sm:p-5">
          <h2 className="mb-3 text-start text-heading-sm font-bold text-brand">
            {t.tags}
          </h2>
          <div className="flex flex-wrap gap-2">
            {blogTags.length > 0 ? (
              blogTags.map((tag: string, i: number) => (
                <span
                  key={`${tag}-${i}`}
                  className="rounded-full border border-sky-100 bg-sky-50 px-3 py-1.5 text-sm font-medium text-brand"
                >
                  {tag}
                </span>
              ))
            ) : (
              <p className="text-start text-sm text-ink-soft">{t.noTags}</p>
            )}
          </div>
        </div>
      </aside>
    </div>
  );
}
