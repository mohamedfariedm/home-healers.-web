import { getCategory, getOfferBySlug, getServiceBySlug, getSingleBlog } from "@/lib/cached-api";
import { localePath, OFFERS_WEBSITE_BASE_PATH, one, safeDecodeUriSlug } from "@/lib/offers";
import { exactLocaleSlug } from "@/lib/blog-slug-locale";
import { barePath, searchOf } from "@/lib/seo/language-path";
import {
  blogHref,
  categoryHref,
  getCategorySlug,
  getOfferSlug,
  getServiceSlug,
  serviceHref,
  unwrapDetail,
} from "@/lib/slugs";
import type { OfferDetails } from "@/types/offers";

export { barePath };

function decode(value: string): string {
  try {
    return decodeURIComponent(value);
  } catch {
    return value;
  }
}

export async function translatedLocalePath(
  pathname: string,
  fromLocale: string,
  toLocale: string,
): Promise<string> {
  const bare = barePath(pathname);
  const search = searchOf(pathname);
  const fallback = `${localePath(toLocale, bare === "/" ? "" : bare)}${search}`;
  const parts = bare.split("/").filter(Boolean);
  if (!parts[0] || !parts[1]) return fallback;

  try {
    if (parts[0] === "blog") {
      const blog = unwrapDetail<{ slug?: unknown }>(await getSingleBlog(fromLocale, decode(parts[1])));
      const slug = exactLocaleSlug(blog?.slug, toLocale);
      return slug ? `${blogHref(toLocale, slug)}${search}` : `${localePath(toLocale, "/blog")}${search}`;
    }
    if (parts[0] === "offers") {
      const offer = one<OfferDetails>(await getOfferBySlug(fromLocale, safeDecodeUriSlug(parts[1])));
      const slug = getOfferSlug(offer, toLocale);
      if (!slug) return fallback;
      const book = parts[2] === "book" ? "/book" : "";
      return `${localePath(toLocale, `${OFFERS_WEBSITE_BASE_PATH}/${encodeURIComponent(slug)}${book}`)}${search}`;
    }
    if (parts[0] === "categories" && parts[2]) {
      const [categoryRes, serviceRes] = await Promise.all([
        getCategory(fromLocale, decode(parts[1])),
        getServiceBySlug(fromLocale, decode(parts[2])),
      ]);
      const category = unwrapDetail<{ slug?: unknown }>(categoryRes);
      const service = unwrapDetail<{ slug?: unknown; category?: { slug?: unknown } }>(serviceRes);
      const categorySlug = getCategorySlug(category, toLocale) || getCategorySlug(service?.category, toLocale);
      const serviceSlug = getServiceSlug(service, toLocale);
      return categorySlug && serviceSlug ? `${serviceHref(toLocale, categorySlug, serviceSlug)}${search}` : fallback;
    }
    if (parts[0] === "categories") {
      const category = unwrapDetail<{ slug?: unknown }>(await getCategory(fromLocale, decode(parts[1])));
      const slug = getCategorySlug(category, toLocale);
      return slug ? `${categoryHref(toLocale, slug)}${search}` : fallback;
    }
  } catch {
    return fallback;
  }

  return fallback;
}

export async function languageHrefs(locale: string, pathname: string) {
  const other = locale === "en" ? "ar" : "en";
  const search = searchOf(pathname);
  const current = `${localePath(locale, barePath(pathname) === "/" ? "" : barePath(pathname))}${search}`;
  const alternate = await translatedLocalePath(pathname, locale, other);
  return locale === "ar"
    ? { ar: current, en: alternate }
    : { ar: alternate, en: current };
}
