export const LOCALES = ["ar", "en"] as const;
export type Locale = (typeof LOCALES)[number];
export const DEFAULT_LOCALE: Locale = "ar";
export const dirOf = (locale: string) => (locale === "ar" ? "rtl" : "ltr");
/** Arabic is served without a prefix; English under /en. */
export const localePrefix = (locale: string) => (locale === "ar" ? "" : "/en");
export const withLocale = (locale: string, path = "") => `${localePrefix(locale)}${path === "/" ? "" : path}` || "/";
