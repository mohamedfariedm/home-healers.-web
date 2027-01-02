import { getBlogRedirectUrl, unwrapDetail } from "@/lib/slugs";
import {
  isSamePath,
  normalizeRedirectTarget,
  pathnameOf,
  toAbsoluteRedirectUrl,
} from "@/lib/seo/redirects";

function apiBaseUrl(): string {
  return (process.env.NEXT_PUBLIC_API_URL || process.env.API_URL || "").replace(/\/$/, "");
}

function siteUrl(): string {
  return (process.env.NEXT_PUBLIC_WEBSITE_URL || "https://home-healers.com").replace(/\/$/, "");
}
const MAX_HOPS = 3;
const LOOKUP_TIMEOUT_MS = 2_000;
const CACHE_TTL_MS = 60_000;
const CACHE_MAX_ENTRIES = 500;

type BlogRecord = {
  slug?: unknown;
  redirect_url?: { en?: string | null; ar?: string | null } | string | null;
  active?: number | boolean | string;
  date?: unknown;
};

type CacheEntry = {
  expiresAt: number;
  blog: BlogRecord | null;
};

const blogCache = new Map<string, CacheEntry>();
const inflight = new Map<string, Promise<BlogRecord | null>>();

function cacheKey(locale: string, slug: string): string {
  return `${locale}:${slug}`;
}

function readCache(locale: string, slug: string): BlogRecord | null | undefined {
  const entry = blogCache.get(cacheKey(locale, slug));
  if (!entry) return undefined;
  if (entry.expiresAt <= Date.now()) {
    blogCache.delete(cacheKey(locale, slug));
    return undefined;
  }
  return entry.blog;
}

function writeCache(locale: string, slug: string, blog: BlogRecord | null) {
  if (blogCache.size >= CACHE_MAX_ENTRIES) {
    const oldest = blogCache.keys().next().value;
    if (oldest) blogCache.delete(oldest);
  }
  blogCache.set(cacheKey(locale, slug), { expiresAt: Date.now() + CACHE_TTL_MS, blog });
}

/** Test helper: drop the in-memory middleware/page lookup cache. */
export function clearBlogRedirectCache() {
  blogCache.clear();
  inflight.clear();
}

type LookupResult = {
  blog: BlogRecord | null;
  cacheable: boolean;
};

async function fetchBlogUncached(locale: string, slug: string): Promise<LookupResult> {
  const base = apiBaseUrl();
  if (!base || !slug) return { blog: null, cacheable: false };
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), LOOKUP_TIMEOUT_MS);
  try {
    const response = await fetch(`${base}/client/news-slug/${encodeURIComponent(slug)}`, {
      headers: {
        Accept: "application/json",
        "Accept-Language": locale,
        language: locale,
      },
      signal: controller.signal,
      next: { revalidate: 300, tags: ["blogs"] },
    });
    if (response.status === 404) return { blog: null, cacheable: true };
    if (!response.ok) return { blog: null, cacheable: false };
    const json = await response.json().catch(() => null);
    return { blog: unwrapDetail<BlogRecord>(json), cacheable: true };
  } catch {
    return { blog: null, cacheable: false };
  } finally {
    clearTimeout(timer);
  }
}

async function fetchBlog(locale: string, slug: string): Promise<BlogRecord | null> {
  const cached = readCache(locale, slug);
  if (cached !== undefined) return cached;

  const key = cacheKey(locale, slug);
  const pending = inflight.get(key);
  if (pending) return pending;

  const request = fetchBlogUncached(locale, slug)
    .then((result) => {
      if (result.cacheable) writeCache(locale, slug, result.blog);
      return result.blog;
    })
    .finally(() => {
      inflight.delete(key);
    });
  inflight.set(key, request);
  return request;
}

/** Distinguishes a confirmed missing article from a lookup failure. */
export async function lookupBlogRecord(
  locale: string,
  slug: string,
): Promise<{ state: "found" | "missing" | "error"; blog: BlogRecord | null }> {
  const cached = readCache(locale, slug);
  if (cached !== undefined) {
    return cached ? { state: "found", blog: cached } : { state: "missing", blog: null };
  }

  const result = await fetchBlogUncached(locale, slug);
  if (!result.cacheable) return { state: "error", blog: null };
  writeCache(locale, slug, result.blog);
  return result.blog
    ? { state: "found", blog: result.blog }
    : { state: "missing", blog: null };
}

export function blogSlugFromPath(pathname: string): { locale: "ar" | "en"; slug: string } | null {
  const clean = pathname.replace(/\/$/, "") || "/";
  const en = /^\/en\/blog\/([^/]+)$/.exec(clean);
  if (en) return { locale: "en", slug: decodeURIComponent(en[1]) };
  const ar = /^\/blog\/([^/]+)$/.exec(clean);
  if (ar && !/^\d+$/.test(ar[1])) return { locale: "ar", slug: decodeURIComponent(ar[1]) };
  return null;
}

/**
 * Resolve a blog CMS redirect to a single safe destination.
 * Follows internal blog redirect chains up to MAX_HOPS and drops loops.
 * API failures fail open (no redirect) so a timeout cannot take the article offline.
 */
export async function resolveBlogRedirectDestination(
  locale: string,
  slug: string,
  currentPath: string,
): Promise<string | null> {
  const origin = siteUrl();
  const seen = new Set<string>([pathnameOf(currentPath, origin)]);
  let currentSlug = slug;
  let currentLocale = locale;
  let destination: string | null = null;

  for (let hop = 0; hop < MAX_HOPS; hop += 1) {
    const blog = await fetchBlog(currentLocale, currentSlug);
    const raw = getBlogRedirectUrl(
      blog as { redirect_url?: { en: string | null; ar: string | null } | string | null },
      currentLocale,
    );
    const normalized = normalizeRedirectTarget(raw);
    if (!normalized) break;

    const absolute = toAbsoluteRedirectUrl(normalized, origin);
    const path = pathnameOf(absolute, origin);
    if (seen.has(path) || isSamePath(path, currentPath, origin)) {
      return null;
    }
    seen.add(path);
    destination = absolute;

    const nextBlog = blogSlugFromPath(path);
    if (!nextBlog) break;
    currentLocale = nextBlog.locale;
    currentSlug = nextBlog.slug;
  }

  return destination;
}
