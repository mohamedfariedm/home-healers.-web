
import { ArrowLeft, CalendarDays } from "lucide-react";
import Link from "next/link";
import { parseCmsHtml } from "@/lib/parse-cms-html";
import {
  blogLinkAnchorProps,
  blogLinkHref,
  formatApiDate,
  getNewsTitle,
} from "@/lib/slugs";
import { getLocalizedImageUrl } from "@/lib/image-url";
import { selectHomeBlogs } from "@/lib/home-blogs";
import { SectionHeader } from "@/components/Shared/Section";

export default function OurStory({
  locale,
  data,
}: {
  locale: string;
  data: any[];
}) {
  const isRTL = locale === "ar";
  const formatDate = (dateString: string) => formatApiDate(dateString, locale);

  const visibleArticles = selectHomeBlogs(data);
  const featuredArticle = visibleArticles?.[0];
  const otherArticles = visibleArticles?.slice(1);

  const imageOf = (article: any) =>
    getLocalizedImageUrl(article.image, locale) || "/assets/images/placeholder.jpg";

  return (
    <section className="section-shell section-y" dir={isRTL ? "rtl" : "ltr"}>
      <SectionHeader
        align="start"
        eyebrow={isRTL ? "المدونة الطبية" : "Medical blog"}
        title={isRTL ? "استكشف آخر المقالات الطبية" : "Explore the latest medical articles"}
        action={
          <Link
            href={`${isRTL ? "" : "/en"}/blog`}
            data-gtm-event="blog_click"
            data-gtm-location="homepage_articles"
            className="hh-btn border border-line bg-white text-brand hover:border-sky hover:bg-sky-50"
          >
            {isRTL ? "جميع المقالات" : "All Articles"}
            <ArrowLeft className="hh-forward size-4" aria-hidden />
          </Link>
        }
      />

      <div className="grid gap-6 lg:grid-cols-12">
        {featuredArticle && (
          <Link
            className="group lg:col-span-7 reveal"
            {...blogLinkAnchorProps(blogLinkHref(locale, featuredArticle))}
            data-gtm-event="blog_click"
            data-gtm-location="homepage_featured_article"
            data-gtm-label={getNewsTitle(featuredArticle, locale)}
          >
            <article className="hh-card flex h-full flex-col overflow-hidden">
              <div className="relative aspect-[4/3] w-full overflow-hidden bg-sky-50">
                <img
                  src={imageOf(featuredArticle)}
                  alt={getNewsTitle(featuredArticle, locale)}
                  className="h-full w-full object-contain transition-transform duration-700 ease-out-expo group-hover:scale-105"
                />
              </div>
              <div className="flex flex-1 flex-col gap-3 p-6 text-start">
                <span className="inline-flex items-center gap-1.5 text-caption font-medium text-sky-700">
                  <CalendarDays className="size-3.5" aria-hidden />
                  {formatDate(featuredArticle.date)}
                </span>
                <h3 className="text-heading-sm text-ink transition-colors group-hover:text-brand">
                  {getNewsTitle(featuredArticle, locale)}
                </h3>
                <div className="line-clamp-3 text-body-sm text-ink-soft">
                  {parseCmsHtml(featuredArticle.description)}
                </div>
              </div>
            </article>
          </Link>
        )}

        {otherArticles?.length ? (
          <div className="flex flex-col gap-4 lg:col-span-5">
            {otherArticles.map((article) => (
              <Link
                key={article.id}
                className="group reveal"
                {...blogLinkAnchorProps(blogLinkHref(locale, article))}
                data-gtm-event="blog_click"
                data-gtm-location="homepage_article_card"
                data-gtm-label={getNewsTitle(article, locale)}
              >
                <article className="hh-card flex gap-4 overflow-hidden p-3">
                  <div className="relative aspect-[4/3] w-24 shrink-0 self-center overflow-hidden rounded-2xl bg-sky-50 sm:w-28">
                    <img
                      src={imageOf(article)}
                      alt={getNewsTitle(article, locale)}
                      className="h-full w-full object-contain transition-transform duration-700 ease-out-expo group-hover:scale-110"
                    />
                  </div>
                  <div className="flex min-w-0 flex-col justify-center gap-1.5 py-1 pe-2 text-start">
                    <span className="text-caption font-medium text-sky-700">{formatDate(article.date)}</span>
                    <h4 className="line-clamp-2 text-body font-semibold text-ink transition-colors group-hover:text-brand">
                      {getNewsTitle(article, locale)}
                    </h4>
                    <div className="line-clamp-1 text-body-sm text-ink-muted">
                      {parseCmsHtml(article.description)}
                    </div>
                  </div>
                </article>
              </Link>
            ))}
          </div>
        ) : null}
      </div>
    </section>
  );
}
