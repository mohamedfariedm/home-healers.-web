import { cache } from "react";
import { unstable_cache } from "next/cache";
import ClientAPI from "@/lib/api";
import { filterPublishedBlogs, slimBlogForHome } from "@/lib/public-payload";

const settingsCached = (locale: string) =>
  unstable_cache(
    async () => {
      const res = await ClientAPI.getSettings(locale);
      if (!res) throw new Error("Failed to load settings");
      return res;
    },
    ["settings", locale],
    { revalidate: 300, tags: ["settings"] },
  )();

const homeCached = (locale: string) =>
  unstable_cache(
    async () => {
      const res = await ClientAPI.getHomeData(locale);
      if (!res) throw new Error("Failed to load home data");
      return res;
    },
    ["home", locale],
    { revalidate: 300, tags: ["home"] },
  )();

const categoriesCached = (locale: string) =>
  unstable_cache(
    async () => {
      const res = await ClientAPI.getCategories(locale);
      if (!res) throw new Error("Failed to load categories");
      return res;
    },
    ["categories", locale],
    { revalidate: 300, tags: ["categories"] },
  )();

export const getSettings = cache(async (locale: string) => {
  try {
    return await settingsCached(locale);
  } catch {
    return ClientAPI.getSettings(locale);
  }
});
export const getHomeData = cache(async (locale: string) => {
  try {
    return await homeCached(locale);
  } catch {
    return ClientAPI.getHomeData(locale);
  }
});
export const getCategories = cache(async (locale: string) => {
  try {
    return await categoriesCached(locale);
  } catch {
    return ClientAPI.getCategories(locale);
  }
});
export const getCategory = cache((locale: string, key: string) => ClientAPI.getCategory(key, locale));
export const getServiceBySlug = cache((locale: string, slug: string) => ClientAPI.getAllServicesSlug(locale, slug));
export const getServices = cache((locale: string) => ClientAPI.getAllServices(locale));
export const getSingleBlog = cache((locale: string, slug: string) => ClientAPI.getSingleBlog(slug, locale));
export const getOfferBySlug = cache((locale: string, slug: string) => ClientAPI.getOfferBySlug(slug, locale));

/**
 * The backend returns full article bodies in list endpoints (1-5 MB), which is over Next's 2 MB fetch-cache
 * limit and would be re-downloaded on every render. We skip the fetch cache for those calls and cache the
 * already-slimmed result instead (a few kB) with unstable_cache.
 */
const slimBlogsCached = (locale: string, params: { page: number; limit: number; show_in_home_page?: 0 | 1 }, take?: number, revalidate = 300) =>
  unstable_cache(
    async () => {
      const res = await ClientAPI.getAllBlogs(locale, params, { noCache: true });
      if (!res?.data) throw new Error("Failed to load blogs");
      const items = filterPublishedBlogs(res.data).map(slimBlogForHome);
      // `catalog` keeps every item (incl. not-yet-published) so related-article thumbnails can still be resolved.
      return { ...res, data: take ? items.slice(0, take) : items, catalog: (res.data as any[]).map(slimBlogForHome) };
    },
    ["blogs", locale, String(params.limit), String(params.page), String(params.show_in_home_page ?? "")],
    { revalidate, tags: ["blogs"] },
  )();

export const getBlogs = cache((locale: string) => slimBlogsCached(locale, { page: 1, limit: 100 }));
// Home section = every post flagged "show on home page" (no cap). The backend ignores `show_home`; the filter that
// works is `show_in_home_page=1`. Short cache (60s) so CMS flag changes show up quickly.
export const getHomeBlogs = cache((locale: string) =>
  slimBlogsCached(locale, { page: 1, limit: 100, show_in_home_page: 1 }, undefined, 60));

export const getAboutUs = cache((locale: string) => ClientAPI.getAboutUs(locale));
export const getDoctors = cache((locale: string) => ClientAPI.getDoctors(locale));
export const getFAQs = cache((locale: string) => ClientAPI.getFAQs(locale));
