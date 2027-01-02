"use client";

import { Suspense, useEffect, useRef, useState } from "react";
import { usePathname, useSearchParams } from "next/navigation";
import { Check, Globe } from "lucide-react";
import { GTM_EVENTS, trackEvent } from "@/lib/gtm";
import {
  fallbackLanguageHrefs,
  languageHrefsMatchPage,
  needsTranslatedLocalePath,
} from "@/lib/seo/language-path";

type LanguageHrefs = { ar: string; en: string };

function livePath(pathname: string, search: string) {
  return search ? `${pathname}?${search}` : pathname;
}

function LanguageChangerView({
  locale,
  hrefs,
}: {
  locale: string;
  hrefs: LanguageHrefs;
}) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  const other = locale === "ar" ? "en" : "ar";

  useEffect(() => {
    const onDown = (e: MouseEvent) => ref.current && !ref.current.contains(e.target as Node) && setOpen(false);
    document.addEventListener("mousedown", onDown);
    return () => document.removeEventListener("mousedown", onDown);
  }, []);

  function remember(next: "ar" | "en") {
    if (next === locale) return;
    trackEvent(GTM_EVENTS.LANGUAGE_SWITCH, { from_locale: locale, to_locale: next, click_location: "language_changer" });
    document.cookie = `NEXT_LOCALE=${next}; path=/; max-age=${30 * 24 * 60 * 60}`;
  }

  return (
    <div className="relative z-[3]" ref={ref}>
      <nav className="sr-only" aria-label={locale === "ar" ? "اللغة" : "Language"}>
        <a href={hrefs.ar} hrefLang="ar-SA">العربية</a>
        <a href={hrefs.en} hrefLang="en-SA">English</a>
      </nav>
      <button
        type="button"
        aria-haspopup="listbox"
        aria-expanded={open}
        onClick={() => setOpen((p) => !p)}
        data-gtm-event="language_menu_toggle"
        data-gtm-location="header"
        className="flex h-11 items-center gap-1.5 rounded-2xl border border-line bg-white px-3 text-brand transition hover:border-sky hover:bg-sky-50 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-sky/30"
      >
        <Globe className="size-4 shrink-0 text-sky-700" aria-hidden />
        <span className="whitespace-nowrap text-sm font-semibold leading-5">{locale === "ar" ? "EN" : "عربي"}</span>
      </button>
      <div
        role="listbox"
        hidden={!open}
        className="absolute end-0 top-full z-50 mt-2 w-40 overflow-hidden rounded-2xl border border-line-soft bg-white p-1 shadow-lift animate-fade-up"
      >
        {(
          [
            ["ar", "العربية"],
            ["en", "English"],
          ] as const
        ).map(([code, name]) => (
          <a
            key={code}
            href={hrefs[code]}
            hrefLang={code === "ar" ? "ar-SA" : "en-SA"}
            role="option"
            aria-selected={locale === code}
            onClick={() => {
              setOpen(false);
              remember(code);
            }}
            className="flex w-full items-center justify-between rounded-xl px-3 py-2.5 text-start text-sm text-ink transition hover:bg-brand-100 aria-selected:font-semibold aria-selected:text-brand"
          >
            {name}
            {locale === code ? <Check className="size-4 text-sky-700" aria-hidden /> : null}
          </a>
        ))}
      </div>
      <a href={hrefs[other]} hrefLang={other === "ar" ? "ar-SA" : "en-SA"} className="sr-only">
        {other === "ar" ? "العربية" : "English"}
      </a>
    </div>
  );
}

function LanguageChangerLive({
  locale,
  hrefs: serverHrefs,
}: {
  locale: string;
  hrefs: LanguageHrefs;
}) {
  const pathname = usePathname() || "/";
  const searchParams = useSearchParams();
  const search = searchParams?.toString() ?? "";
  const currentPath = livePath(pathname, search);
  const [ready, setReady] = useState(false);
  const [translated, setTranslated] = useState<{ path: string; hrefs: LanguageHrefs } | null>(null);

  useEffect(() => {
    setReady(true);
  }, []);

  useEffect(() => {
    if (!ready) return;
    if (!needsTranslatedLocalePath(pathname)) {
      setTranslated(null);
      return;
    }

    let cancelled = false;
    const params = new URLSearchParams({ locale, path: currentPath });
    fetch(`/api/language-hrefs?${params.toString()}`)
      .then((response) => (response.ok ? response.json() : null))
      .then((data: LanguageHrefs | null) => {
        if (cancelled || !data?.ar || !data?.en) return;
        setTranslated({ path: currentPath, hrefs: { ar: data.ar, en: data.en } });
      })
      .catch(() => {});

    return () => {
      cancelled = true;
    };
  }, [ready, locale, pathname, currentPath]);

  const hrefs = !ready
    ? serverHrefs
    : translated?.path === currentPath
      ? translated.hrefs
      : languageHrefsMatchPage(serverHrefs, locale, currentPath)
        ? serverHrefs
        : fallbackLanguageHrefs(currentPath);

  return <LanguageChangerView locale={locale} hrefs={hrefs} />;
}

export default function LanguageChanger({
  locale,
  hrefs,
}: {
  locale: string;
  hrefs: LanguageHrefs;
}) {
  return (
    <Suspense fallback={<LanguageChangerView locale={locale} hrefs={hrefs} />}>
      <LanguageChangerLive locale={locale} hrefs={hrefs} />
    </Suspense>
  );
}
