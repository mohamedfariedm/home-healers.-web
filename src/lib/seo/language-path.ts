import { localePath } from "@/lib/offers";

/** Path without locale prefix, query, or hash. */
export function barePath(pathname: string): string {
  const path = pathname.split("?")[0]?.split("#")[0] || "/";
  if (path === "/en" || path.startsWith("/en/")) return path.slice(3) || "/";
  if (path === "/ar" || path.startsWith("/ar/")) return path.slice(3) || "/";
  return path || "/";
}

export function searchOf(pathname: string): string {
  const queryIndex = pathname.indexOf("?");
  if (queryIndex === -1) return "";
  return pathname.slice(queryIndex).split("#")[0] || "";
}

/** Same-path language URLs, used immediately after client navigation. */
export function fallbackLanguageHrefs(pathname: string): { ar: string; en: string } {
  const bare = barePath(pathname);
  const search = searchOf(pathname);
  const path = bare === "/" ? "" : bare;
  return {
    ar: `${localePath("ar", path)}${search}`,
    en: `${localePath("en", path)}${search}`,
  };
}

/** Blog, offer, category, and service URLs can use different slugs per locale. */
export function needsTranslatedLocalePath(pathname: string): boolean {
  const parts = barePath(pathname).split("/").filter(Boolean);
  return Boolean(
    (parts[0] === "blog" && parts[1]) ||
      (parts[0] === "offers" && parts[1]) ||
      (parts[0] === "categories" && parts[1]),
  );
}

function normalizeHref(href: string): string {
  try {
    const url = new URL(href, "https://hh.local");
    return `${decodeURI(url.pathname)}${url.search}`;
  } catch {
    return href;
  }
}

/** True when server-rendered hrefs still describe the page currently on screen. */
export function languageHrefsMatchPage(
  hrefs: { ar: string; en: string },
  locale: string,
  pathname: string,
): boolean {
  const fallback = fallbackLanguageHrefs(pathname);
  const current = locale === "en" ? hrefs.en : hrefs.ar;
  const expected = locale === "en" ? fallback.en : fallback.ar;
  return normalizeHref(current) === normalizeHref(expected);
}
