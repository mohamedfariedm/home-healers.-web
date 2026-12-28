export type DeepLinkRoute =
  | "doctor"
  | "service"
  | "reservation"
  | "offers"
  | "home";

export const DEEP_LINK_ROUTE_NAMES: DeepLinkRoute[] = [
  "doctor",
  "service",
  "reservation",
  "offers",
  "home",
];

/** Mobile-only prefix. Unprefixed paths stay on the website. */
export const APP_DEEP_LINK_PREFIX = "app";

export const APP_SCHEME = "homehealers";
export const DEFAULT_PLAY_STORE_URL =
  "https://play.google.com/store/apps/details?id=com.home.healers.app";
export const DEFAULT_APP_STORE_URL =
  "https://apps.apple.com/us/app/home-healers/id6756982513";

const ROUTE_QUERY_KEYS: Record<DeepLinkRoute, string | null> = {
  doctor: "doctorId",
  service: "categoryId",
  reservation: "reservationId",
  offers: null,
  home: null,
};

export function buildDeepLinkPath(
  route: DeepLinkRoute,
  segments?: string[],
  queryId?: string,
): string {
  const queryKey = ROUTE_QUERY_KEYS[route];
  const pathId = segments?.[0];
  const id = queryId || pathId;

  if (id && queryKey) {
    return `/${APP_DEEP_LINK_PREFIX}/${route}?${queryKey}=${encodeURIComponent(id)}`;
  }

  if (id && route === "offers") {
    return `/${APP_DEEP_LINK_PREFIX}/${route}/${encodeURIComponent(id)}`;
  }

  return `/${APP_DEEP_LINK_PREFIX}/${route}`;
}

export function extractLocaleFromPathname(pathname: string): string {
  if (pathname.startsWith("/en/") || pathname === "/en") return "en";
  return "ar";
}

function stripLocalePrefix(pathname: string): string {
  return pathname.replace(/^\/(en|ar)(?=\/|$)/, "") || pathname;
}

function matchRoutePath(
  pathname: string,
  prefix: string,
): { route: DeepLinkRoute; rest: string } | null {
  const normalized = stripLocalePrefix(pathname);
  const base = prefix ? `/${prefix}` : "";

  for (const route of DEEP_LINK_ROUTE_NAMES) {
    const routePath = `${base}/${route}`;
    if (normalized === routePath || normalized.startsWith(`${routePath}/`)) {
      return {
        route,
        rest: normalized.slice(routePath.length).replace(/^\//, ""),
      };
    }
  }

  return null;
}

export function parseDeepLinkRequest(
  pathname: string,
  searchParams: URLSearchParams,
): { locale: string; route: DeepLinkRoute; id?: string } | null {
  const locale = extractLocaleFromPathname(pathname);
  const matched = matchRoutePath(pathname, APP_DEEP_LINK_PREFIX);
  if (!matched) return null;

  const queryKey = ROUTE_QUERY_KEYS[matched.route];
  let id: string | undefined;

  if (queryKey) {
    id = searchParams.get(queryKey) ?? undefined;
  }

  if (!id && matched.rest) {
    id = matched.rest.split("/")[0] || undefined;
  }

  return { locale, route: matched.route, id };
}

export function parseLegacyWebRequest(
  pathname: string,
  searchParams: URLSearchParams,
): { locale: string; route: DeepLinkRoute; id?: string } | null {
  const locale = extractLocaleFromPathname(pathname);
  const matched = matchRoutePath(pathname, "");
  if (!matched || matched.route === "offers") return null;

  const queryKey = ROUTE_QUERY_KEYS[matched.route];
  let id: string | undefined;

  if (queryKey) {
    id = searchParams.get(queryKey) ?? undefined;
  }

  if (!id && matched.rest) {
    id = matched.rest.split("/")[0] || undefined;
  }

  return { locale, route: matched.route, id };
}

function localeBase(locale: string): string {
  return locale === "en" ? "/en" : "";
}

/** Unprefixed legacy paths stay on the website. Offers already have a web page. */
export function buildLegacyWebsitePath(
  locale: string,
  route: DeepLinkRoute,
  id?: string,
): string {
  const base = localeBase(locale);

  if (route === "home") {
    return base || "/";
  }

  if (route === "offers") {
    if (id) return `${base}/offers/${encodeURIComponent(id)}`;
    return `${base}/offers` || "/offers";
  }

  if (route === "service") {
    const booking = `${base}/booking` || "/booking";
    return id ? `${booking}?categoryId=${encodeURIComponent(id)}` : booking;
  }

  if (route === "doctor") {
    const booking = `${base}/booking` || "/booking";
    return id ? `${booking}?doctorId=${encodeURIComponent(id)}` : booking;
  }

  if (route === "reservation" && id) {
    return `${base}/invoice/${encodeURIComponent(id)}`;
  }

  return base || "/";
}

const LOOPBACK_HOST = /^(localhost|127\.0\.0\.1)(:\d+)?$/i;

/**
 * Public site origin for redirects. Behind nginx the Node process often
 * sees Host as localhost:3001 — never use that in Location / app-link URLs.
 */
export function getPublicOrigin(request: {
  nextUrl: URL;
  headers: Headers;
}): string {
  const forwardedHost = request.headers
    .get("x-forwarded-host")
    ?.split(",")[0]
    ?.trim();
  const forwardedProto = request.headers
    .get("x-forwarded-proto")
    ?.split(",")[0]
    ?.trim();
  const hostHeader = request.headers.get("host")?.split(",")[0]?.trim() || "";
  const host = forwardedHost || hostHeader || request.nextUrl.host;
  const proto =
    forwardedProto || request.nextUrl.protocol.replace(":", "") || "https";

  if (LOOPBACK_HOST.test(host) && process.env.NODE_ENV === "production") {
    return (
      process.env.NEXT_PUBLIC_WEBSITE_URL?.replace(/\/$/, "") ||
      "https://home-healers.com"
    );
  }

  return `${proto}://${host}`;
}

export function buildAppOpenUrl(targetUrl: string): string {
  return `${APP_SCHEME}://open?target_url=${encodeURIComponent(targetUrl)}`;
}

export type MobilePlatform = "android" | "ios" | "desktop";

export function getMobilePlatform(userAgent: string): MobilePlatform {
  const ua = userAgent.toLowerCase();
  if (/android/i.test(ua)) return "android";
  if (/iphone|ipad|ipod/i.test(ua)) return "ios";
  return "desktop";
}

/** Facebook / Instagram in-app browser only. */
export function isFacebookOrInstagram(userAgent: string): boolean {
  return /FBAN|FBAV|FB_IAB|Instagram/i.test(userAgent);
}

/**
 * Android App Link intent. Fallback should be the custom scheme so an
 * installed app still opens when App Links fail; store comes after timeout.
 */
export function buildAndroidAppLinkIntentUrl(
  targetUrl: string,
  fallbackUrl?: string,
  packageName = "com.home.healers.app",
): string {
  const url = new URL(targetUrl);
  const intentPath = `${url.host}${url.pathname}${url.search}${url.hash}`;
  const fallback = fallbackUrl
    ? `;S.browser_fallback_url=${encodeURIComponent(fallbackUrl)}`
    : "";
  return `intent://${intentPath}#Intent;scheme=https;package=${packageName}${fallback};end`;
}

export const STORE_FALLBACK_MS = 2500;

export const DEEP_LINK_COPY: Record<
  DeepLinkRoute,
  { ar: { title: string; description: string }; en: { title: string; description: string } }
> = {
  doctor: {
    ar: {
      title: "عرض الطبيب في التطبيق",
      description: "افتح تطبيق هوم هيلرز لعرض ملف الطبيب والحجز مباشرة.",
    },
    en: {
      title: "View doctor in the app",
      description: "Open the Home Healers app to view this doctor and book instantly.",
    },
  },
  service: {
    ar: {
      title: "عرض الخدمة في التطبيق",
      description: "افتح تطبيق هوم هيلرز لاستكشاف هذه الخدمة والحجز.",
    },
    en: {
      title: "View service in the app",
      description: "Open the Home Healers app to explore this service and book.",
    },
  },
  reservation: {
    ar: {
      title: "عرض الحجز في التطبيق",
      description: "افتح تطبيق هوم هيلرز لمتابعة تفاصيل حجزك.",
    },
    en: {
      title: "View reservation in the app",
      description: "Open the Home Healers app to view your reservation details.",
    },
  },
  offers: {
    ar: {
      title: "عروض هوم هيلرز",
      description: "افتح التطبيق لاكتشاف أحدث العروض والخصومات.",
    },
    en: {
      title: "Home Healers offers",
      description: "Open the app to discover our latest offers and discounts.",
    },
  },
  home: {
    ar: {
      title: "هوم هيلرز",
      description: "افتح التطبيق للوصول إلى جميع خدماتنا الصحية المنزلية.",
    },
    en: {
      title: "Home Healers",
      description: "Open the app to access all our home healthcare services.",
    },
  },
};
