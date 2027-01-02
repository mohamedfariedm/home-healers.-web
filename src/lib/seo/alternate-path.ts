import { getCategory, getOfferBySlug, getServiceBySlug, getSingleBlog } from "@/lib/cached-api";
import { localePath, OFFERS_WEBSITE_BASE_PATH, one, safeDecodeUriSlug } from "@/lib/offers";
import { exactLocaleSlug } from "@/lib/blog-slug-locale";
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

function decode(value: string): string {
  try {
    return decodeURIComponent(value);
  } catch {
    return value;
  }
}

/** Path without locale prefix, query, or hash. */
export function barePath(pathname: string): string {
  const path = pathname.split("?")[0]?.split("#")[0] || "/";
  if (path === "/en" || path.startsWith("/en/")) return path.slice(3) || "/";
  if (path === "/ar" || path.startsWith("/ar/")) return path.slice(3) || "/";
  return path || "/";
}

function searchOf(pathname: string): string {
  const queryIndex = pathname.indexOf("?");
  if (queryIndex === -1) return "";
  return pathname.slice(queryIndex).split("#")[0] || "";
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
      return slug ? blogHref(toLocale, slug) : localePath(toLocale, "/blog");
    }
    if (parts[0] === "offers") {
      const offer = one<OfferDetails>(await getOfferBySlug(fromLocale, safeDecodeUriSlug(parts[1])));
      const slug = getOfferSlug(offer, toLocale);
      return slug ? localePath(toLocale, `${OFFERS_WEBSITE_BASE_PATH}/${encodeURIComponent(slug)}`) : fallback;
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
      return categorySlug && serviceSlug ? serviceHref(toLocale, categorySlug, serviceSlug) : fallback;
    }
    if (parts[0] === "categories") {
      const category = unwrapDetail<{ slug?: unknown }>(await getCategory(fromLocale, decode(parts[1])));
      const slug = getCategorySlug(category, toLocale);
      return slug ? categoryHref(toLocale, slug) : fallback;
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
