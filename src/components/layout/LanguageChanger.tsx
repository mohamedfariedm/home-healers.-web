"use client";

import { useEffect, useRef, useState } from "react";
import { usePathname, useRouter } from "next/navigation";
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
        className="flex items-center gap-1.5 rounded-full border border-[#d7e4f8] bg-white/80 px-2.5 py-1.5 backdrop-blur-sm transition hover:border-[#62a0f6] hover:bg-white"
      >
        <span aria-hidden className="h-5 w-5 shrink-0 bg-[url(/assets/images/shared/language-globe.png)] bg-cover bg-no-repeat" />
        <span className="whitespace-nowrap text-sm font-medium leading-5 text-[#1e1e1e]">{locale === "ar" ? "Eng" : "عربى"}</span>
      </button>
      {open && (
        <div role="listbox" className="absolute end-0 top-full z-50 mt-2 w-[120px] overflow-hidden rounded-2xl border border-[#d7e4f8] bg-white shadow-[0_16px_40px_rgba(20,48,135,0.12)]">
          <button type="button" role="option" aria-selected={locale === "en"} onClick={() => change("en")} className="block w-full px-3 py-2.5 text-start text-sm text-[#1e1e1e] hover:bg-[#eff6fe]">English</button>
          <button type="button" role="option" aria-selected={locale === "ar"} onClick={() => change("ar")} className="block w-full px-3 py-2.5 text-start text-sm text-[#1e1e1e] hover:bg-[#eff6fe]">العربية</button>
        </div>
      )}
    </div>
  );
}
