/**
 * Store links come from the CMS (`settings.ios_link` / `settings.android_link`).
 * The defaults below are only a safety net if settings are unavailable; they match the current store listings.
 */
export const DEFAULT_IOS_LINK = "https://apps.apple.com/us/app/home-healers/id6756982513";
export const DEFAULT_ANDROID_LINK = "https://play.google.com/store/apps/details?id=com.home.healers.app";

const clean = (v: unknown, fallback: string) => {
  const s = typeof v === "string" ? v.trim() : "";
  return /^https?:\/\//i.test(s) ? s : fallback;
};

export type AppLinks = { ios: string; android: string };

/** Accepts the full settings payload ({ data: [{ setting }] }) or the slimmed chrome settings. */
export function resolveAppLinks(settings: any): AppLinks {
  const s = settings?.data?.[0]?.setting;
  return { ios: clean(s?.ios_link, DEFAULT_IOS_LINK), android: clean(s?.android_link, DEFAULT_ANDROID_LINK) };
}
