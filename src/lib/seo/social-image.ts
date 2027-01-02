const SITE_URL = (process.env.NEXT_PUBLIC_WEBSITE_URL || "https://home-healers.com").replace(/\/$/, "");

/** Existing photographic asset suitable for Open Graph / Twitter cards. */
export const DEFAULT_SOCIAL_IMAGE_PATH = "/assets/images/homehellers/hero.webp";
export const DEFAULT_SOCIAL_IMAGE = `${SITE_URL}${DEFAULT_SOCIAL_IMAGE_PATH}`;

const BLOCKED_HOSTS = [
  "facebook.com",
  "www.facebook.com",
  "m.facebook.com",
  "fb.com",
  "x.com",
  "www.x.com",
  "twitter.com",
  "www.twitter.com",
  "instagram.com",
  "www.instagram.com",
  "tiktok.com",
  "www.tiktok.com",
  "linkedin.com",
  "www.linkedin.com",
  "youtube.com",
  "www.youtube.com",
  "snapchat.com",
  "www.snapchat.com",
];

function hostnameOf(url: string): string {
  try {
    return new URL(url).hostname.toLowerCase();
  } catch {
    return "";
  }
}

function looksLikeImagePath(pathname: string): boolean {
  return /\.(avif|bmp|gif|jpe?g|png|svg|webp)(\?.*)?$/i.test(pathname);
}

/** True when the URL can be used as og:image / twitter:image. */
export function isValidSocialImageUrl(value: unknown): value is string {
  if (typeof value !== "string") return false;
  const raw = value.trim();
  if (!raw || raw.startsWith("data:") || raw.startsWith("javascript:")) return false;

  if (raw.startsWith("/")) return looksLikeImagePath(raw) || raw.startsWith("/assets/");

  let parsed: URL;
  try {
    parsed = new URL(raw);
  } catch {
    return false;
  }
  if (parsed.protocol !== "https:" && parsed.protocol !== "http:") return false;
  if (BLOCKED_HOSTS.includes(parsed.hostname.toLowerCase())) return false;
  if (parsed.hostname.endsWith(".facebook.com") || parsed.hostname.endsWith(".instagram.com")) return false;
  return true;
}

export function toAbsoluteSocialImage(value: string): string {
  if (/^https?:\/\//i.test(value)) return value;
  return `${SITE_URL}${value.startsWith("/") ? "" : "/"}${value}`;
}

/** Return a valid absolute image URL, otherwise the site fallback asset. */
export function resolveSocialImage(value: unknown, fallback = DEFAULT_SOCIAL_IMAGE): string {
  if (typeof value === "string" && isValidSocialImageUrl(value)) {
    return toAbsoluteSocialImage(value.trim());
  }
  return fallback;
}

export function socialImageHost(value: string): string {
  return hostnameOf(value);
}
