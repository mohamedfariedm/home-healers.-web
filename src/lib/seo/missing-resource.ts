import { blogSlugMatchesLocale } from "@/lib/blog-slug-locale";
import { isPublishedBlog } from "@/lib/public-payload";
import { splitLocale } from "@/lib/routing";
import { lookupBlogRecord } from "@/lib/seo/blog-redirect-lookup";
import {
  getCategorySlug,
  getServiceSlug,
  isActiveRecord,
} from "@/lib/slugs";

export type MissingResourceKind = "page" | "blog" | "category" | "service" | "offer";

const TOP_LEVEL = new Set([
  "about", "contact", "blog", "offers", "categories", "booking", "claim-offer", "privacy", "terms",
  "doctors-apply", "failed", "success", "canceled", "review", "reservations", "invoice", "invite-doctor",
  "doctor", "home", "reservation", "service", "app", "hh-not-found",
]);

const LOOKUP_TIMEOUT_MS = 2_000;

function apiBaseUrl(): string {
  return (process.env.NEXT_PUBLIC_API_URL || process.env.API_URL || "").replace(/\/$/, "");
}

function decode(value: string): string {
  try {
    return decodeURIComponent(value);
  } catch {
    return value;
  }
}

async function fetchJson(
  path: string,
  locale: string,
): Promise<{ state: "found" | "missing" | "error"; data: unknown }> {
  const base = apiBaseUrl();
  if (!base) return { state: "error", data: null };
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), LOOKUP_TIMEOUT_MS);
  try {
    const response = await fetch(`${base}/${path}`, {
      headers: {
        Accept: "application/json",
        "Accept-Language": locale,
        language: locale,
      },
      signal: controller.signal,
      next: { revalidate: 300 },
    });
    if (response.status === 404 || response.status === 410) {
      return { state: "missing", data: null };
    }
    if (!response.ok) return { state: "error", data: null };
    const json = await response.json().catch(() => null);
    return { state: "found", data: json };
  } catch {
    return { state: "error", data: null };
  } finally {
    clearTimeout(timer);
  }
}

function recordOf(payload: unknown): Record<string, unknown> | null {
  if (!payload || typeof payload !== "object") return null;
  const data = (payload as { data?: unknown }).data;
  if (!data || typeof data !== "object" || Array.isArray(data)) return null;
  return data as Record<string, unknown>;
}

/** Offer detail API returns `data` as an object or a one-item array. */
function offerRecordOf(payload: unknown): Record<string, unknown> | null {
  const objectRecord = recordOf(payload);
  if (objectRecord) return objectRecord;
  if (!payload || typeof payload !== "object") return null;
  const data = (payload as { data?: unknown }).data;
  if (!Array.isArray(data) || data.length === 0) return null;
  const first = data[0];
  if (!first || typeof first !== "object" || Array.isArray(first)) return null;
  return first as Record<string, unknown>;
}

function serviceBelongsToCategory(
  category: Record<string, unknown>,
  service: Record<string, unknown>,
  locale: string,
): boolean {
  const nested = service.category as { id?: number; slug?: unknown } | undefined;
  if (nested?.id != null && category.id != null && nested.id === category.id) return true;
  if (getCategorySlug(nested, locale) && getCategorySlug(nested, locale) === getCategorySlug(category, locale)) {
    return true;
  }
  const services = Array.isArray(category.services) ? category.services : [];
  const serviceSlug = getServiceSlug(service, locale);
  return services.some((item) => getServiceSlug(item, locale) === serviceSlug);
}

/** Confirmed missing public resources only. Lookup failures stay open so pages can still render. */
export async function missingPublicResource(
  pathname: string,
): Promise<MissingResourceKind | null> {
  const { locale, path } = splitLocale(pathname);
  const parts = path.split("/").filter(Boolean).map(decode);
  if (parts.length === 0 || parts[0] === "hh-not-found") return null;

  if (parts[0] === "blog" && parts.length === 2 && !/^\d+$/.test(parts[1])) {
    const lookup = await lookupBlogRecord(locale, parts[1]);
    if (lookup.state === "error") return null;
    const blog = lookup.blog;
    if (
      !blog ||
      !blogSlugMatchesLocale(blog, locale, parts[1]) ||
      !isActiveRecord(blog) ||
      !isPublishedBlog(blog)
    ) {
      return "blog";
    }
    return null;
  }

  if (parts[0] === "categories" && parts.length === 2) {
    const lookup = await fetchJson(`client/categories/${encodeURIComponent(parts[1])}`, locale);
    if (lookup.state === "error") return null;
    const category = recordOf(lookup.data);
    if (lookup.state === "missing" || !category || !isActiveRecord(category)) return "category";
    return null;
  }

  if (parts[0] === "categories" && parts.length === 3) {
    const [categoryLookup, serviceLookup] = await Promise.all([
      fetchJson(`client/categories/${encodeURIComponent(parts[1])}`, locale),
      fetchJson(`client/services-slug/${encodeURIComponent(parts[2])}`, locale),
    ]);
    if (categoryLookup.state === "error" || serviceLookup.state === "error") return null;
    const category = recordOf(categoryLookup.data);
    const service = recordOf(serviceLookup.data);
    if (
      categoryLookup.state === "missing" ||
      serviceLookup.state === "missing" ||
      !category ||
      !service ||
      !isActiveRecord(category) ||
      !isActiveRecord(service) ||
      !serviceBelongsToCategory(category, service, locale)
    ) {
      return "service";
    }
    return null;
  }

  if (parts[0] === "offers" && (parts.length === 2 || (parts.length === 3 && parts[2] === "book"))) {
    const lookup = await fetchJson(`client/offers/${encodeURIComponent(parts[1])}`, locale);
    if (lookup.state === "error") return null;
    const offer = offerRecordOf(lookup.data);
    if (lookup.state === "missing" || !offer) return "offer";
    return null;
  }

  if (parts.length === 1 && !TOP_LEVEL.has(parts[0])) {
    const lookup = await fetchJson("client/settings", locale);
    if (lookup.state !== "found") return null;
    const settings = lookup.data as { data?: Array<{ setting?: { landing_pages?: Array<{ slug?: string }> } }> };
    const landingPages = settings?.data?.[0]?.setting?.landing_pages || [];
    const found = landingPages.some((page) => page.slug === parts[0]);
    return found ? null : "page";
  }

  if (!isKnownPublicPath(parts)) return "page";
  return null;
}

function isKnownPublicPath(parts: string[]): boolean {
  if (parts.length === 0) return true;
  if (parts.length === 1) return TOP_LEVEL.has(parts[0]);
  if (parts[0] === "blog" && parts.length === 2) return true;
  if (parts[0] === "categories" && (parts.length === 2 || parts.length === 3)) return true;
  if (parts[0] === "offers" && (parts.length === 2 || (parts.length === 3 && parts[2] === "book"))) return true;
  if (parts[0] === "booking" && parts.length === 3 && parts[1] === "quick-pay") return true;
  if (parts[0] === "invoice" && parts.length === 2) return true;
  if (parts[0] === "invite-doctor" && parts.length === 2) return true;
  if ((parts[0] === "success" || parts[0] === "failed" || parts[0] === "canceled") && parts.length === 2) return true;
  if (parts[0] === "review" && parts.length === 2) return true;
  if (parts[0] === "reservations" && parts.length === 3 && parts[1] === "review") return true;
  if (["doctor", "home", "reservation", "service", "app"].includes(parts[0])) return true;
  return false;
}

export function internalNotFoundPath(locale: "ar" | "en"): string {
  return locale === "en" ? "/en/hh-not-found" : "/hh-not-found";
}
