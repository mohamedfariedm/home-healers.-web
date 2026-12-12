import "server-only";
import type { Locale } from "./config";
import { LOCALES } from "./config";

export * from "./config";

type Dict = Record<string, unknown>;

// Static imports keep dictionaries in the server bundle only (zero client JS).
const loaders = {
  aboutUs: (l: Locale) => import(`../../../locales/${l}/aboutUs.json`),
  blog: (l: Locale) => import(`../../../locales/${l}/blog.json`),
  booking: (l: Locale) => import(`../../../locales/${l}/booking.json`),
  calculate: (l: Locale) => import(`../../../locales/${l}/calculate.json`),
  common: (l: Locale) => import(`../../../locales/${l}/common.json`),
  complaints: (l: Locale) => import(`../../../locales/${l}/complaints.json`),
  contactUs: (l: Locale) => import(`../../../locales/${l}/contactUs.json`),
  "doctor-apply": (l: Locale) => import(`../../../locales/${l}/doctor-apply.json`),
  expo: (l: Locale) => import(`../../../locales/${l}/expo.json`),
  faq: (l: Locale) => import(`../../../locales/${l}/faq.json`),
  homepage: (l: Locale) => import(`../../../locales/${l}/homepage.json`),
  "invite-doctor": (l: Locale) => import(`../../../locales/${l}/invite-doctor.json`),
  offers: (l: Locale) => import(`../../../locales/${l}/offers.json`),
  privacy: (l: Locale) => import(`../../../locales/${l}/privacy.json`),
  products: (l: Locale) => import(`../../../locales/${l}/products.json`),
  review: (l: Locale) => import(`../../../locales/${l}/review.json`),
  terms: (l: Locale) => import(`../../../locales/${l}/terms.json`),
} as const;

export type Namespace = keyof typeof loaders;

export function isLocale(value: string): value is Locale {
  return (LOCALES as readonly string[]).includes(value);
}

function lookup(dict: Dict, key: string): unknown {
  return key.split(".").reduce<unknown>((acc, part) => (acc && typeof acc === "object" ? (acc as Dict)[part] : undefined), dict);
}

export type TFn = (key: string, vars?: Record<string, string | number> | string) => string;

function interpolate(text: string, vars?: Record<string, string | number> | string) {
  return vars && typeof vars === "object" ? text.replace(/{{\s*(\w+)\s*}}/g, (_, k) => String(vars[k] ?? "")) : text;
}

/** Server-side translator. `t("footer.home")` resolves across the requested namespaces (first match wins). */
export async function getTranslations(locale: string, namespaces: Namespace[] = ["common"]) {
  const lang: Locale = isLocale(locale) ? locale : "ar";
  const dicts = await Promise.all(namespaces.map(async (ns) => ((await loaders[ns](lang)) as { default: Dict }).default));

  const t: TFn = (key, vars) => {
    for (const d of dicts) {
      const v = lookup(d, key);
      if (typeof v === "string") return interpolate(v, vars);
    }
    return typeof vars === "string" ? vars : key;
  };
  /** Raw access (arrays/objects such as FAQ lists). */
  const raw = <T = unknown>(key: string): T | undefined => {
    for (const d of dicts) {
      const v = lookup(d, key);
      if (v !== undefined) return v as T;
    }
    return undefined;
  };
  return { t, raw, locale: lang };
}

/** Plain-object dictionaries for the client provider. */
export async function getDictionaries(locale: string, namespaces: Namespace[]) {
  const lang: Locale = isLocale(locale) ? locale : "ar";
  const entries = await Promise.all(namespaces.map(async (ns) => [ns, ((await loaders[ns](lang)) as { default: Dict }).default] as const));
  return Object.fromEntries(entries) as Record<string, Dict>;
}
