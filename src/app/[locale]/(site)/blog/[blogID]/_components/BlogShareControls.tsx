"use client";

import { useMemo, useState } from "react";
import {
  FaEnvelope,
  FaFacebook,
  FaInstagram,
  FaLink,
  FaTwitter,
} from "react-icons/fa";
import { Share2, X } from "lucide-react";
import { toast } from "sonner";
import Portal from "@/components/Portal";

type Locale = "ar" | "en";

const dict = {
  ar: {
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
} as const;

export default function BlogShareControls({
  locale,
  title,
  text,
}: {
  locale: Locale;
  title: string;
  text: string;
}) {
  const [isPopupOpen, setIsPopupOpen] = useState(false);
  const t = dict[locale] ?? dict.ar;
  const isRTL = locale === "ar";
  const shareData = useMemo(
    () => ({
      title: title || t.fallbackTitle,
      text: text || t.fallbackDesc,
      url: typeof window !== "undefined" ? window.location.href : "",
    }),
    [title, text, t],
  );

  const handleFacebookShare = () => {
    window.open(
      `https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(shareData.url)}`,
      "_blank",
      "noopener,noreferrer",
    );
    setIsPopupOpen(false);
    toast.success(t.toasts.fb, { duration: 3000 });
  };

  const handleTwitterShare = () => {
    window.open(
      `https://x.com/intent/tweet?text=${encodeURIComponent(`${shareData.title}\n${shareData.text}`)}&url=${encodeURIComponent(shareData.url)}`,
      "_blank",
      "noopener,noreferrer",
    );
    setIsPopupOpen(false);
    toast.success(t.toasts.tw, { duration: 3000 });
  };

  const handleInstagramShare = () => {
    setIsPopupOpen(false);
    toast.success(t.toasts.ig, { duration: 3000 });
  };

  const handleEmailShare = () => {
    window.open(
      `mailto:?subject=${encodeURIComponent(shareData.title)}&body=${encodeURIComponent(`${shareData.text}\n${shareData.url}`)}`,
      "_blank",
    );
    setIsPopupOpen(false);
    toast.success(t.toasts.mail, { duration: 3000 });
  };

  const handleCopyLink = async () => {
    try {
      await navigator.clipboard.writeText(shareData.url);
      toast.success(t.toasts.copyOk, { duration: 3000 });
    } catch {
      toast.error(t.toasts.copyErr, { duration: 3000 });
    }
    setIsPopupOpen(false);
  };

  return (
    <>
      <button
        type="button"
        onClick={() => setIsPopupOpen(true)}
        className="inline-flex min-h-10 items-center gap-2 rounded-full border border-line px-4 text-sm font-semibold text-brand transition hover:border-brand hover:bg-brand hover:text-white"
      >
        <Share2 className="size-4" aria-hidden />
        {t.shareArticle}
      </button>

      {isPopupOpen ? (
        <Portal>
          <div
            className="fixed inset-0 z-[80] flex items-end justify-center bg-brand-950/45 p-0 backdrop-blur-sm sm:items-center sm:p-4"
            onClick={() => setIsPopupOpen(false)}
          >
            <div
              className="w-full max-w-md rounded-t-4xl border border-line-soft bg-white p-5 shadow-lift animate-sheet-up sm:rounded-4xl sm:p-7"
              onClick={(e) => e.stopPropagation()}
              dir={isRTL ? "rtl" : "ltr"}
              lang={locale}
              role="dialog"
              aria-modal="true"
              aria-label={t.shareArticle}
            >
              <div className="mb-5 flex items-center justify-between gap-3">
                <h3 className="text-start text-heading-sm font-bold text-brand">{t.shareArticle}</h3>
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
                <button className="flex min-h-12 items-center gap-3 rounded-2xl border border-line px-4 py-3 text-start font-semibold text-brand transition-colors duration-300 hover:border-brand hover:bg-brand hover:text-white" onClick={handleFacebookShare} aria-label={t.shareOn.facebook}>
                  <FaFacebook className="text-xl" />
                  <span className="flex-1">{t.shareOn.facebook}</span>
                </button>
                <button className="flex min-h-12 items-center gap-3 rounded-2xl border border-line px-4 py-3 text-start font-semibold text-brand transition-colors duration-300 hover:border-brand hover:bg-brand hover:text-white" onClick={handleTwitterShare} aria-label={t.shareOn.twitter}>
                  <FaTwitter className="text-xl" />
                  <span className="flex-1">{t.shareOn.twitter}</span>
                </button>
                <button className="flex min-h-12 items-center gap-3 rounded-2xl border border-line px-4 py-3 text-start font-semibold text-brand transition-colors duration-300 hover:border-brand hover:bg-brand hover:text-white" onClick={handleInstagramShare} aria-label={t.shareOn.instagram}>
                  <FaInstagram className="text-xl" />
                  <span className="flex-1">{t.shareOn.instagram}</span>
                </button>
                <button className="flex min-h-12 items-center gap-3 rounded-2xl border border-line px-4 py-3 text-start font-semibold text-brand transition-colors duration-300 hover:border-brand hover:bg-brand hover:text-white" onClick={handleEmailShare} aria-label={t.shareOn.email}>
                  <FaEnvelope className="text-xl" />
                  <span className="flex-1">{t.shareOn.email}</span>
                </button>
                <button className="flex min-h-12 items-center gap-3 rounded-2xl border border-line px-4 py-3 text-start font-semibold text-brand transition-colors duration-300 hover:border-brand hover:bg-brand hover:text-white" onClick={handleCopyLink} aria-label={t.shareOn.copy}>
                  <FaLink className="text-xl" />
                  <span className="flex-1">{t.shareOn.copy}</span>
                </button>
              </div>

              <button type="button" className="mt-5 inline-flex min-h-11 w-full items-center justify-center rounded-2xl border border-line font-semibold text-brand" onClick={() => setIsPopupOpen(false)} aria-label={t.close}>
                {t.close}
              </button>
            </div>
          </div>
        </Portal>
      ) : null}
    </>
  );
}
