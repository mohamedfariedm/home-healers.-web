"use client";

import { useEffect, useRef, useState } from "react";
import { usePathname, useRouter } from "next/navigation";
import { Check, Globe } from "lucide-react";
import { GTM_EVENTS, trackEvent } from "@/lib/gtm";

/** Resolves the translated slug (blog/offer/category/service) lazily, so the API client is not in the initial bundle. */
async function translatedPath(pathWithoutLocale: string, from: string, to: string): Promise<string | null> {
  const parts = pathWithoutLocale.split("/").filter(Boolean);
  if (!["blog", "offers", "categories"].includes(parts[0]) || !parts[1]) return null;

  const [{ default: API }, slugs, offers] = await Promise.all([import("@/lib/api"), import("@/lib/slugs"), import("@/lib/offers")]);
  const dec = (s: string) => decodeURIComponent(s);

  if (parts[0] === "blog") {
    const blog = slugs.unwrapDetail<{ slug?: unknown }>(await API.getSingleBlog(dec(parts[1]), from));
    const s = slugs.getBlogSlug(blog, to);
    return s ? slugs.blogHref(to, s) : null;
  }
  if (parts[0] === "offers") {
    const offer = API.one<{ slug?: unknown }>(await API.getOfferBySlug(offers.safeDecodeUriSlug(parts[1]), from));
    const s = slugs.getOfferSlug(offer, to);
    return s ? offers.offerHref(to, s) : null;
  }
  if (parts.length >= 3) {
    const [c, sv] = await Promise.all([API.getCategory(dec(parts[1]), from), API.getAllServicesSlug(from, dec(parts[2]))]);
    const category = slugs.unwrapDetail<{ slug?: unknown }>(c);
    const service = slugs.unwrapDetail<{ slug?: unknown; category?: { slug?: unknown } }>(sv);
    const cs = slugs.getCategorySlug(category, to) || slugs.getCategorySlug(service?.category, to) || dec(parts[1]);
    const ss = slugs.getServiceSlug(service, to) || dec(parts[2]);
    return cs && ss ? slugs.serviceHref(to, cs, ss) : null;
  }
  const category = slugs.unwrapDetail<{ slug?: unknown }>(await API.getCategory(dec(parts[1]), from));
  const s = slugs.getCategorySlug(category, to);
  return s ? slugs.categoryHref(to, s) : null;
}

export default function LanguageChanger({ locale }: { locale: string }) {
  const router = useRouter();
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const onDown = (e: MouseEvent) => ref.current && !ref.current.contains(e.target as Node) && setOpen(false);
    document.addEventListener("mousedown", onDown);
    return () => document.removeEventListener("mousedown", onDown);
  }, []);

  async function change(next: "ar" | "en") {
    setOpen(false);
    if (next === locale) return;
    trackEvent(GTM_EVENTS.LANGUAGE_SWITCH, { from_locale: locale, to_locale: next, click_location: "language_changer" });
    document.cookie = `NEXT_LOCALE=${next}; path=/; max-age=${30 * 24 * 60 * 60}`;

    const bare = pathname.replace(/^\/en(?=\/|$)/, "") || "/";
    let target: string | null = null;
    try {
      target = await translatedPath(bare, locale, next);
    } catch (err) {
      console.error("Failed to fetch translated slug:", err);
    }
    router.push(target ?? (next === "en" ? `/en${bare === "/" ? "" : bare}` : bare));
  }

  return (
    <div className="relative z-[3]" ref={ref}>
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
      {open && (
        <div role="listbox" className="absolute end-0 top-full z-50 mt-2 w-40 overflow-hidden rounded-2xl border border-line-soft bg-white p-1 shadow-lift animate-fade-up">
          {(
            [
              ["ar", "العربية"],
              ["en", "English"],
            ] as const
          ).map(([code, name]) => (
            <button
              key={code}
              type="button"
              role="option"
              aria-selected={locale === code}
              onClick={() => change(code)}
              className="flex w-full items-center justify-between rounded-xl px-3 py-2.5 text-start text-sm text-ink transition hover:bg-brand-100 aria-selected:font-semibold aria-selected:text-brand"
            >
              {name}
              {locale === code ? <Check className="size-4 text-sky-700" aria-hidden /> : null}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
