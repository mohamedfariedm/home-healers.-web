"use client";
import Portal from "@/components/Portal";

import React, { useMemo, useState } from "react";
import {
  FaEnvelope,
  FaFacebook,
  FaInstagram,
  FaLink,
  FaTwitter,
} from "react-icons/fa";
import { Share2, X } from "lucide-react";
import { toast } from "sonner";
import Link from "next/link";
import Image from "next/image";
import { demoteH1, normalizeCmsHtml, stripCanonicalLinks } from "@/lib/parse-cms-html";
import {
  blogLinkAnchorProps,
  blogLinkHref,
  formatApiDate,
  getNewsTitle,
} from "@/lib/slugs";
import { getLocalizedImageUrl } from "@/lib/image-url";

// ---- Simple i18n dictionary ----
const dict = {
  ar: {
    relatedTopics: "مواضيع",
    related: "متعلقة",
    tags: "هاشتجات",
    noRelated: "لا توجد مواضيع متعلقة متاحة.",
    noTags: "لا توجد هاشتجات متاحة.",
    shareArticle: "مشاركة المقال",
    shareOn: {
      facebook: "مشاركة عبر فيسبوك",
      twitter: "مشاركة عبر تويتر",
      instagram: "مشاركة عبر إنستغرام",
      email: "مشاركة عبر البريد الإلكتروني",
      copy: "نسخ الرابط",
    },
    toasts: {
      fb: "تم مشاركة المقال على فيسبوك!",
      tw: "تم مشاركة المقال على تويتر!",
      ig: "انسخ الرابط لمشاركته في قصة إنستغرام!",
      mail: "تم مشاركة المقال عبر البريد الإلكتروني!",
      copyOk: "تم نسخ الرابط إلى الحافظة!",
      copyErr: "حدث خطأ أثناء نسخ الرابط.",
    },
    close: "إغلاق",
    fallbackTitle: "مقال جديد",
    fallbackDesc: "تحقق من هذا المقال الرائع!",
  },
  en: {
    relatedTopics: "Related",
    related: "Topics",
    tags: "Tags",
    noRelated: "No related topics available.",
    noTags: "No tags available.",
    shareArticle: "Share Article",
    shareOn: {
      facebook: "Share on Facebook",
      twitter: "Share on X (Twitter)",
      instagram: "Share on Instagram",
      email: "Share via Email",
      copy: "Copy link",
    },
    toasts: {
      fb: "Shared to Facebook!",
      tw: "Shared to X (Twitter)!",
      ig: "Copy the link to share in your Instagram story!",
      mail: "Shared via email!",
      copyOk: "Link copied to clipboard!",
      copyErr: "Failed to copy the link.",
    },
    close: "Close",
    fallbackTitle: "New article",
    fallbackDesc: "Check out this great article!",
  },
};

type Locale = keyof typeof dict;

const FALLBACK_IMAGE = "/assets/images/homehellers/guidance_physical-therapy.svg";

function resolveBlogImage(source: unknown, locale?: string): string {
  return getLocalizedImageUrl(source, locale) || FALLBACK_IMAGE;
}

export default function BlogRelatedSection({
  data,
  locale,
}: {
  data: any;
  locale: Locale;
}) {
  const [isPopupOpen, setIsPopupOpen] = useState(false);

  const t = dict[locale] ?? dict.ar;
  const isRTL = locale === "ar";
  const lang = isRTL ? "ar" : "en";

  // Helper to get localized value from { ar?: string, en?: string } or plain string
  const getLocalized = (value: any, loc: Locale): string => {
    if (typeof value === "string") return value;
    if (value && typeof value === "object") {
      if (loc in value) return value[loc] ?? "";
      if ("en" in value) return value.en ?? "";
      if ("ar" in value) return value.ar ?? "";
    }
    return value ?? "";
  };

  // Localized date — API sends DD-MM-YYYY
  const formatDate = (dateString?: string) => formatApiDate(dateString, locale);

  // Related blogs from data
  const relatedBlogs =
    data?.related_blogs?.map((blog: any) => ({
      title:
        getNewsTitle(blog, locale) ||
        (isRTL ? "عنوان غير متوفر" : "Untitled"),
      date: formatDate(blog.date),
      image: resolveBlogImage(blog.image, locale),
      href: blogLinkHref(locale, blog),
    })) ?? [];

  // Tags (support both plain strings or localized objects)
  const blogTags: string[] =
    data?.tags?.map((tag: any) =>
      typeof tag === "string" ? tag : getLocalized(tag, locale)
    ) ?? [];

  const stripHtml = (html: string) => {
    if (typeof document === "undefined") return html;
    const tmp = document.createElement("DIV");
    tmp.innerHTML = html;
    return tmp.textContent || tmp.innerText || "";
  };

  const shareData = useMemo(() => {
    const title = getNewsTitle(data, locale) || t.fallbackTitle;
    const text = data?.description
      ? stripHtml(data.description)
      : t.fallbackDesc;
    const url = typeof window !== "undefined" ? window.location.href : "";
    return { title, text, url };
  }, [data?.name, data?.description, locale, t]);

  // Share handlers
  const handleFacebookShare = () => {
    const facebookUrl = `https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(
      shareData.url
    )}`;
    window.open(facebookUrl, "_blank", "noopener,noreferrer");
    setIsPopupOpen(false);
    toast.success(t.toasts.fb, { duration: 3000 });
  };

  const handleTwitterShare = () => {
    const twitterUrl = `https://x.com/intent/tweet?text=${encodeURIComponent(
      `${shareData.title}\n${shareData.text}`
    )}&url=${encodeURIComponent(shareData.url)}`;
    window.open(twitterUrl, "_blank", "noopener,noreferrer");
    setIsPopupOpen(false);
    toast.success(t.toasts.tw, { duration: 3000 });
  };

  const handleInstagramShare = () => {
    setIsPopupOpen(false);
    toast.success(t.toasts.ig, { duration: 3000 });
  };

  const handleEmailShare = () => {
    const emailUrl = `mailto:?subject=${encodeURIComponent(
      shareData.title
    )}&body=${encodeURIComponent(shareData.text + "\n" + shareData.url)}`;
    window.open(emailUrl, "_blank");
    setIsPopupOpen(false);
    toast.success(t.toasts.mail, { duration: 3000 });
  };

  const handleCopyLink = async () => {
    try {
      await navigator.clipboard.writeText(shareData.url);
      toast.success(t.toasts.copyOk, { duration: 3000 });
    } catch (err) {
      console.error("Error copying link:", err);
      toast.error(t.toasts.copyErr, { duration: 3000 });
    }
    setIsPopupOpen(false);
  };

  return (
    <div className="section-shell grid gap-6 py-8 sm:gap-8 sm:py-12 lg:grid-cols-[minmax(0,1fr)_22rem] lg:items-start" dir={isRTL ? "rtl" : "ltr"} lang={lang}>
      <article className="min-w-0 overflow-hidden rounded-4xl border border-line-soft bg-white shadow-card reveal">
        <div className="relative aspect-[16/10] w-full bg-sky-50 sm:aspect-[2/1]">
          <Image
            src={resolveBlogImage(data?.image, locale)}
            alt={
              (isRTL ? "صورة المقال " : "Article image ") +
              getNewsTitle(data, locale)
            }
            fill
            priority
            sizes="(max-width: 1024px) 100vw, 800px"
            className="object-cover object-center"
          />
        </div>

        <div className="flex flex-col gap-5 p-5 sm:p-8">
          <div className="flex flex-wrap items-center justify-between gap-3 pe-12 sm:pe-0">
            <span className="inline-flex rounded-full bg-sky-50 px-3 py-1 text-caption font-semibold text-sky-700">
              {formatDate(data?.date)}
            </span>
            <button
              type="button"
              onClick={() => setIsPopupOpen(true)}
              className="inline-flex min-h-10 items-center gap-2 rounded-full border border-line px-4 text-sm font-semibold text-brand transition hover:border-brand hover:bg-brand hover:text-white"
            >
              <Share2 className="size-4" aria-hidden />
              {t.shareArticle}
            </button>
          </div>

          <h1 className="text-balance break-words text-start text-heading font-bold leading-tight text-brand md:text-heading-lg">
            {getNewsTitle(data, locale)}
          </h1>

          <div
            className="editor-content w-full min-w-0 overflow-x-auto text-pretty"
            dangerouslySetInnerHTML={{
              __html: stripCanonicalLinks(
                demoteH1(normalizeCmsHtml(data?.description || "")),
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
                      <span className="relative h-16 w-20 shrink-0 overflow-hidden rounded-xl bg-sky-50">
                        <img
                          src={image}
                          alt=""
                          className="h-full w-full object-cover"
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

      {/* Share Popup */}
      
        {isPopupOpen && (
          <Portal><div className="fixed inset-0 z-[80] flex items-end justify-center bg-brand-950/45 p-0 backdrop-blur-sm sm:items-center sm:p-4" onClick={() => setIsPopupOpen(false)}>
            <div className="w-full max-w-md rounded-t-4xl border border-line-soft bg-white p-5 shadow-lift animate-sheet-up sm:rounded-4xl sm:p-7" onClick={(e) => e.stopPropagation()} dir={isRTL ? "rtl" : "ltr"} lang={lang} role="dialog" aria-modal="true" aria-label={t.shareArticle}>
              <div className="mb-5 flex items-center justify-between gap-3">
                <h3 className="text-start text-heading-sm font-bold text-brand">
                  {t.shareArticle}
                </h3>
                <button
                  type="button"
                  onClick={() => setIsPopupOpen(false)}
                  className="inline-flex size-10 items-center justify-center rounded-full bg-surface-subtle text-brand"
                  aria-label={t.close}
                >
                  <X className="size-4" />
                </button>
              </div>

              <div className="grid grid-cols-1 gap-4">
                <button className={`flex min-h-12 items-center gap-3 rounded-2xl border border-line px-4 py-3 text-start font-semibold text-brand transition-colors duration-300 hover:border-brand hover:bg-brand hover:text-white`} onClick={handleFacebookShare} aria-label={t.shareOn.facebook}>
                  <FaFacebook className="text-xl" />
                  <span className="flex-1">{t.shareOn.facebook}</span>
                </button>

                <button className={`flex min-h-12 items-center gap-3 rounded-2xl border border-line px-4 py-3 text-start font-semibold text-brand transition-colors duration-300 hover:border-brand hover:bg-brand hover:text-white`} onClick={handleTwitterShare} aria-label={t.shareOn.twitter}>
                  <FaTwitter className="text-xl" />
                  <span className="flex-1">{t.shareOn.twitter}</span>
                </button>

                <button className={`flex min-h-12 items-center gap-3 rounded-2xl border border-line px-4 py-3 text-start font-semibold text-brand transition-colors duration-300 hover:border-brand hover:bg-brand hover:text-white`} onClick={handleInstagramShare} aria-label={t.shareOn.instagram}>
                  <FaInstagram className="text-xl" />
                  <span className="flex-1">{t.shareOn.instagram}</span>
                </button>

                <button className={`flex min-h-12 items-center gap-3 rounded-2xl border border-line px-4 py-3 text-start font-semibold text-brand transition-colors duration-300 hover:border-brand hover:bg-brand hover:text-white`} onClick={handleEmailShare} aria-label={t.shareOn.email}>
                  <FaEnvelope className="text-xl" />
                  <span className="flex-1">{t.shareOn.email}</span>
                </button>

                <button className={`flex min-h-12 items-center gap-3 rounded-2xl border border-line px-4 py-3 text-start font-semibold text-brand transition-colors duration-300 hover:border-brand hover:bg-brand hover:text-white`} onClick={handleCopyLink} aria-label={t.shareOn.copy}>
                  <FaLink className="text-xl" />
                  <span className="flex-1">{t.shareOn.copy}</span>
                </button>
              </div>

              <button type="button" className="mt-5 inline-flex min-h-11 w-full items-center justify-center rounded-2xl border border-line font-semibold text-brand" onClick={() => setIsPopupOpen(false)} aria-label={t.close}>
                {t.close}
              </button>
            </div>
          </div></Portal>
        )}
      
    </div>
  );
}
