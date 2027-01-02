type ImageAttachment = {
  original?: string;
  thumbnail?: string;
  converted?: string;
  url?: string;
  lang?: string;
};

/** Pick media whose `lang` matches the locale (`ar` / `en`); fall back to first item. */
export function pickLocalizedImage(
  image: unknown,
  locale?: string,
): ImageAttachment | string | null {
  if (!image) return null;
  if (typeof image === "string") return image;

  const list = Array.isArray(image) ? image : [image];
  if (!list.length) return null;

  const lang = locale === "ar" || locale === "en" ? locale : undefined;
  if (lang) {
    const match = list.find(
      (item) =>
        item &&
        typeof item === "object" &&
        (item as ImageAttachment).lang === lang,
    );
    if (match) return match as ImageAttachment;
  }

  const first = list[0];
  return (first as ImageAttachment | string) ?? null;
}

/** Resolve a secure original/thumbnail URL for the locale-matched image. */
export function getLocalizedImageUrl(
  image: unknown,
  locale?: string,
  options?: { preferThumbnail?: boolean },
): string {
  const picked = pickLocalizedImage(image, locale);
  if (!picked) return "";
  if (typeof picked === "string") return toSecureMediaUrl(picked);

  const preferred = options?.preferThumbnail
    ? picked.thumbnail || picked.converted || picked.original || picked.url
    : picked.original || picked.converted || picked.url || picked.thumbnail;

  return toSecureMediaUrl(preferred || "");
}

const INSECURE_MEDIA_HOSTS = [
  "backend.home-healers.com",
  "development.home-healers.com",
];

/**
 * Percent-encode a media URL so path characters such as Arabic filenames are
 * valid in HTTP Link headers. The URL parser leaves already-encoded URLs intact.
 */
function encodeMediaUrl(url: string): string {
  try {
    if (url.startsWith("/")) {
      const parsed = new URL(url, "https://home-healers.com");
      return `${parsed.pathname}${parsed.search}${parsed.hash}`;
    }
    if (/^https?:\/\//i.test(url)) {
      return new URL(url).href;
    }
  } catch {
    return url;
  }
  return url;
}

/** Upgrade first-party media to HTTPS so Lighthouse does not flag mixed content. */
export function toSecureMediaUrl(url?: string | null): string {
  if (!url) return "";
  try {
    if (url.startsWith("//")) {
      return toSecureMediaUrl(`https:${url}`);
    }
    if (url.startsWith("http://")) {
      const parsed = new URL(url);
      if (INSECURE_MEDIA_HOSTS.includes(parsed.hostname)) {
        parsed.protocol = "https:";
      }
      return encodeMediaUrl(parsed.href);
    }
    return encodeMediaUrl(url);
  } catch {
    return url;
  }
}

/** Prefer smaller variants for list cards; use getHeroImageUrls for hero. */
export function getOptimizedImageUrl(
  attachment?: ImageAttachment | null,
): string {
  if (!attachment) return "";
  return toSecureMediaUrl(
    attachment.thumbnail ||
      attachment.converted ||
      attachment.original ||
      attachment.url ||
      "",
  );
}

/** Dedupe same asset served from different hosts (backend vs development). */
function heroDedupeKey(url: string): string {
  try {
    const parsed = new URL(url, "https://home-healers.com");
    return decodeURIComponent(parsed.pathname).toLowerCase();
  } catch {
    return url.toLowerCase();
  }
}

export function getHeroImageUrls(
  attachments?: ImageAttachment[] | ImageAttachment | null,
  fallback = "/assets/images/homehellers/hero.webp",
): string[] {
  const list = Array.isArray(attachments)
    ? attachments.flatMap((item) => (Array.isArray(item) ? item : [item]))
    : attachments
      ? [attachments]
      : [];
  const seen = new Set<string>();
  const urls: string[] = [];
  for (const att of list) {
    const url = toSecureMediaUrl(
      typeof att === "string"
        ? att
        : att?.original || att?.converted || att?.url || "",
    );
    if (!url) continue;
    const key = heroDedupeKey(url);
    if (seen.has(key)) continue;
    seen.add(key);
    urls.push(url);
  }
  return urls.length ? urls : [fallback];
}
