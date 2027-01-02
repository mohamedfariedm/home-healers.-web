import { exactLocaleSlug } from "@/lib/blog-slug-locale";
import { resolveSocialImage } from "@/lib/seo/social-image";

const SITE_URL = process.env.NEXT_PUBLIC_WEBSITE_URL || "https://home-healers.com";

/** Google hreflang language-REGION. Routing locales stay `ar` / `en`. */
export const HREFLANG = {
    ar: "ar-SA",
    en: "en-SA",
} as const;

export function htmlLang(locale: string): string {
    return locale === "en" ? HREFLANG.en : HREFLANG.ar;
}

export function ogLocale(locale: string): string {
    return locale === "en" ? "en_SA" : "ar_SA";
}

/** Build a locale-aware absolute URL. Path must start with "/" or be "" for homepage. */
export function buildCanonicalUrl(locale: string, path = ""): string {
    const normalizedPath = path.startsWith("/") ? path : path ? `/${path}` : "";
    const localePrefix = locale === "ar" ? "" : "/en";
    return `${SITE_URL}${localePrefix}${normalizedPath}`;
}

/** Public pathname without the `/en` or `/ar` prefix. */
export function stripLocalePrefix(pathname: string): string {
    const path = pathname.split("?")[0]?.split("#")[0] || "/";
    if (path === "/en" || path.startsWith("/en/")) return path.slice(3) || "/";
    if (path === "/ar" || path.startsWith("/ar/")) return path.slice(3) || "/";
    return path || "/";
}

export function isBlogPath(pathname: string): boolean {
    const path = stripLocalePrefix(pathname);
    return path === "/blog" || path.startsWith("/blog/");
}

export function getLocalizedValue(value: unknown, locale: string): string {
    if (value && typeof value === "object") {
        const record = value as Record<string, string>;
        return record[locale] ?? record.ar ?? record.en ?? "";
    }
    return typeof value === "string" ? value : "";
}

export function buildLanguageAlternates(path = ""): Record<string, string> {
    const ar = buildCanonicalUrl("ar", path);
    return {
        [HREFLANG.ar]: ar,
        [HREFLANG.en]: buildCanonicalUrl("en", path),
        "x-default": ar,
    };
}

const SITE_HOST = "home-healers.com";

/** Keep a CMS canonical only when it is https on the public host. Otherwise use the page URL. */
export function normalizeCanonicalOverride(override: unknown, fallback: string): string {
  if (typeof override !== "string" || !override.trim()) return fallback;
  try {
    const url = new URL(override.trim());
    if (url.protocol !== "https:" || url.hostname !== SITE_HOST) return fallback;
    for (const key of [...url.searchParams.keys()]) {
      const lower = key.toLowerCase();
      if (
        lower.startsWith("utm_") ||
        lower === "gclid" ||
        lower === "fbclid" ||
        (lower === "page" && url.searchParams.get(key) === "1")
      ) {
        url.searchParams.delete(key);
      }
    }
    url.hash = "";
    if (url.pathname.length > 1 && url.pathname.endsWith("/")) {
      url.pathname = url.pathname.replace(/\/+$/, "");
    }
    return url.toString();
  } catch {
    return fallback;
  }
}

/**
 * Reciprocal hreflang only when both languages have their own slug.
 * A missing translation emits no hreflang pair.
 */
export function buildExactSlugAlternates(
  basePath: string,
  slug: unknown,
): Record<string, string> | undefined {
  const arSlug = exactLocaleSlug(slug, "ar");
  const enSlug = exactLocaleSlug(slug, "en");
  if (!arSlug || !enSlug) return undefined;
  const ar = buildCanonicalUrl("ar", `${basePath}/${encodeURIComponent(arSlug)}`);
  return {
    [HREFLANG.ar]: ar,
    [HREFLANG.en]: buildCanonicalUrl("en", `${basePath}/${encodeURIComponent(enSlug)}`),
    "x-default": ar,
  };
}

export function buildExactCategoryServiceAlternates(
  categorySlug: unknown,
  serviceSlug: unknown,
): Record<string, string> | undefined {
  const arCat = exactLocaleSlug(categorySlug, "ar");
  const enCat = exactLocaleSlug(categorySlug, "en");
  const arService = exactLocaleSlug(serviceSlug, "ar");
  const enService = exactLocaleSlug(serviceSlug, "en");
  if (!arCat || !enCat || !arService || !enService) return undefined;
  const ar = buildCanonicalUrl(
    "ar",
    `/categories/${encodeURIComponent(arCat)}/${encodeURIComponent(arService)}`,
  );
  return {
    [HREFLANG.ar]: ar,
    [HREFLANG.en]: buildCanonicalUrl(
      "en",
      `/categories/${encodeURIComponent(enCat)}/${encodeURIComponent(enService)}`,
    ),
    "x-default": ar,
  };
}

/** Build hreflang alternates when each locale has its own slug segment. */
export function buildLocalizedSlugAlternates(
    basePath: string,
    slug: unknown,
    fallbackSlug = "",
): Record<string, string> {
    const arSlug = encodeURIComponent(getLocalizedValue(slug, "ar") || fallbackSlug);
    const enSlug = encodeURIComponent(getLocalizedValue(slug, "en") || fallbackSlug);
    const ar = buildCanonicalUrl("ar", `${basePath}/${arSlug}`);

    return {
        [HREFLANG.ar]: ar,
        [HREFLANG.en]: buildCanonicalUrl("en", `${basePath}/${enSlug}`),
        "x-default": ar,
    };
}

/** Category and service slugs are both locale-specific `{ en, ar }`. */
export function buildCategoryServiceAlternates(
    categorySlug: unknown,
    serviceSlug: unknown,
    fallbackServiceSlug = "",
    fallbackCategorySlug = "",
): Record<string, string> {
    const arCat = encodeURIComponent(
        getLocalizedValue(categorySlug, "ar") || fallbackCategorySlug,
    );
    const enCat = encodeURIComponent(
        getLocalizedValue(categorySlug, "en") || fallbackCategorySlug,
    );
    const arService = encodeURIComponent(
        getLocalizedValue(serviceSlug, "ar") || fallbackServiceSlug,
    );
    const enService = encodeURIComponent(
        getLocalizedValue(serviceSlug, "en") || fallbackServiceSlug,
    );
    const ar = buildCanonicalUrl("ar", `/categories/${arCat}/${arService}`);

    return {
        [HREFLANG.ar]: ar,
        [HREFLANG.en]: buildCanonicalUrl("en", `/categories/${enCat}/${enService}`),
        "x-default": ar,
    };
}

const INDEXABLE_ROBOTS = {
    index: true,
    follow: true,
    googleBot: {
        index: true,
        follow: true,
        "max-image-preview": "large" as const,
        "max-snippet": -1,
        "max-video-preview": -1,
    },
};

const NOINDEX_ROBOTS = {
    index: false,
    follow: false,
    nocache: true,
    googleBot: {
        index: false,
        follow: false,
        noimageindex: true,
    },
};

export function createMetadata(
    seo: any,
    locale: string,
    path = "",
    defaults: any = {},
    options?: {
        preferPathCanonical?: boolean;
        /** When the canonical `<link>` is rendered in the root `<head>` instead. */
        omitCanonical?: boolean;
        robots?: typeof INDEXABLE_ROBOTS | typeof NOINDEX_ROBOTS;
    },
) {
    const selfCanonical = buildCanonicalUrl(locale, path);
    const canonical = options?.preferPathCanonical
        ? selfCanonical
        : normalizeCanonicalOverride(seo?.[locale]?.canonical, selfCanonical);
    const title = seo?.[locale]?.title || defaults.title || "Home Healers";
    const description =
        seo?.[locale]?.description ||
        defaults.description ||
        "Home Healers — in-home physiotherapy and medical rehabilitation in Saudi Arabia";
    const keywords =
        seo?.[locale]?.keywords ||
        defaults.keywords ||
        "Home Healers, physiotherapy, home healthcare, rehabilitation, Saudi Arabia";

    const meta: any = {
        title,
        description,
        keywords,
        applicationName: "Home Healers",
        authors: [{ name: "Home Healers", url: SITE_URL }],
        creator: "Home Healers",
        publisher: "Home Healers",
        category: "healthcare",
        formatDetection: {
            telephone: true,
            email: true,
            address: true,
        },
        alternates: {
            ...(options?.omitCanonical ? {} : { canonical }),
            languages: buildLanguageAlternates(path),
        },
        icons: {
            icon: "/assets/images/favicon.ico",
            shortcut: "/assets/images/favicon.ico",
            apple: "/assets/images/favicon.ico",
        },
        openGraph: {
            type: seo?.[locale]?.og_type || defaults.ogType || "website",
            title: seo?.[locale]?.og_title || title,
            description: seo?.[locale]?.og_description || description,
            url: canonical,
            siteName: seo?.[locale]?.og_site_name || "Home Healers",
            locale: seo?.[locale]?.og_locale || ogLocale(locale),
            alternateLocale: locale === "ar" ? ["en_SA"] : ["ar_SA"],
            images: [
                {
                    url: resolveSocialImage(seo?.[locale]?.og_image),
                    width: 1200,
                    height: 630,
                    alt: title,
                },
            ],
        },
        robots: options?.robots ?? INDEXABLE_ROBOTS,
        twitter: {
            card: "summary_large_image",
            title: seo?.[locale]?.twitter_title || title,
            description: seo?.[locale]?.twitter_description || description,
            images: [resolveSocialImage(seo?.[locale]?.twitter_image || seo?.[locale]?.og_image)],
        },
    };

    if (seo?.[locale]?.verification) {
        meta.verification = seo.verification;
    }

    return meta;
}

/** Private / transactional pages must stay out of the index. */
export function createNoIndexMetadata(
    locale: string,
    path: string,
    defaults: { title?: string; description?: string } = {},
) {
    return createMetadata(
        null,
        locale,
        path,
        {
            title: defaults.title || "Home Healers",
            description: defaults.description || "Home Healers",
        },
        {
            preferPathCanonical: true,
            robots: NOINDEX_ROBOTS,
        },
    );
}
