const SITE_URL = (process.env.NEXT_PUBLIC_WEBSITE_URL || "https://home-healers.com").replace(/\/$/, "");
const ALLOWED_HOSTS = new Set(["home-healers.com", "www.home-healers.com"]);
const UNSAFE_PROTOCOL = /^(javascript|data|vbscript):/i;

export function normalizeRedirectTarget(raw: unknown): string | null {
  if (typeof raw !== "string") return null;
  const target = raw.trim();
  if (!target || UNSAFE_PROTOCOL.test(target)) return null;

  if (target.startsWith("/")) {
    if (target.startsWith("//")) return null;
    return target;
  }

  try {
    const url = new URL(target);
    if (url.protocol !== "https:" && url.protocol !== "http:") return null;
    if (!ALLOWED_HOSTS.has(url.hostname.toLowerCase()) && url.origin !== SITE_URL) {
      return null;
    }
    return `${url.pathname}${url.search}${url.hash}` || "/";
  } catch {
    return null;
  }
}

export function toAbsoluteRedirectUrl(target: string, origin = SITE_URL): string {
  if (/^https?:\/\//i.test(target)) return target;
  return `${origin.replace(/\/$/, "")}${target.startsWith("/") ? "" : "/"}${target}`;
}

export function pathnameOf(urlOrPath: string, origin = SITE_URL): string {
  try {
    const url = urlOrPath.startsWith("http") ? new URL(urlOrPath) : new URL(urlOrPath, origin);
    return url.pathname.replace(/\/$/, "") || "/";
  } catch {
    return urlOrPath;
  }
}

export function isSamePath(a: string, b: string, origin = SITE_URL): boolean {
  return pathnameOf(a, origin) === pathnameOf(b, origin);
}
