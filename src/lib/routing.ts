/** Pure (network-free) URL classification used by middleware. */
const RETIRED_ROOTS = new Set(["our-services", "backges", "services"]);

const TOP_LEVEL = new Set([
  "about", "contact", "blog", "offers", "categories", "booking", "claim-offer", "privacy", "terms",
  "doctors-apply", "failed", "success", "canceled", "review", "reservations", "invoice", "invite-doctor",
  "doctor", "home", "reservation", "service", "app",
]);

export function splitLocale(pathname: string): { locale: "ar" | "en"; path: string } {
  if (pathname === "/en" || pathname.startsWith("/en/")) return { locale: "en", path: pathname.slice(3) || "/" };
  if (pathname === "/ar" || pathname.startsWith("/ar/")) return { locale: "ar", path: pathname.slice(3) || "/" };
  return { locale: "ar", path: pathname || "/" };
}

/** Retired roots, numeric category ids, malformed encodings and unknown nesting: 410 Gone, decided without any API call. */
export function isGonePath(pathname: string): string | null {
  const { path } = splitLocale(pathname);
  let parts: string[];
  try {
    parts = path.split("/").filter(Boolean).map(decodeURIComponent);
  } catch {
    return "The page you are looking for has been permanently removed.";
  }
  if (parts.length === 0) return null;
  if (RETIRED_ROOTS.has(parts[0])) return "The page you are looking for has been permanently removed.";
  if (parts[0] === "categories" && /^\d+$/.test(parts[1] ?? "")) {
    return "This category address is no longer available. Categories are opened by their name, not by id.";
  }
  if (parts[0] === "blog" && (parts.length > 2 || /^\d+$/.test(parts[1] ?? ""))) {
    return "The page you are looking for has been permanently removed.";
  }
  if (parts[0] === "offers" && parts.length > 3) return "The page you are looking for has been permanently removed.";
  if (parts[0] === "categories" && parts.length > 3) return "The page you are looking for has been permanently removed.";
  // a known top-level section is fine; single unknown segment may be a CMS landing page (resolved in the page)
  if (parts.length > 1 && !TOP_LEVEL.has(parts[0])) return "The page you are looking for has been permanently removed.";
  return null;
}

export function goneHtml(message: string) {
  const safe = message.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
  return `<!DOCTYPE html><html lang="en"><head><meta charset="UTF-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>410 - Page Gone</title><meta name="robots" content="noindex"><style>body{margin:0;font-family:system-ui,sans-serif;background:#fff;height:100vh;display:flex;align-items:center;justify-content:center;text-align:center}.c{max-width:600px;padding:2rem}h1{font-size:2.5rem;color:#1e1e1e;margin:0 0 1rem}p{font-size:1.1rem;color:#4a5568;line-height:1.6;margin:0 0 2rem}a{display:inline-block;background:#62a0f6;color:#fff;padding:1rem 2rem;border-radius:50px;text-decoration:none;font-weight:600}</style></head><body><div class="c"><h1>This Page is Gone</h1><p>${safe}</p><a href="/">Back to Home</a></div></body></html>`;
}

/** Genuine 404 body used only when the internal not-found render cannot complete. */
export function notFoundFallbackHtml(locale: "ar" | "en"): string {
  if (locale === "en") {
    return `<!DOCTYPE html><html lang="en-SA"><head><meta charset="UTF-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Page Not Found</title><meta name="robots" content="noindex, nofollow"><style>body{margin:0;font-family:system-ui,sans-serif;background:#fff;min-height:100vh;display:flex;align-items:center;justify-content:center;text-align:center}.c{max-width:600px;padding:2rem}h1{font-size:2.25rem;color:#143087;margin:0 0 1rem}p{font-size:1.05rem;color:#4a5568;line-height:1.6;margin:0 0 2rem}a{display:inline-block;background:#143087;color:#fff;padding:0.9rem 1.6rem;border-radius:999px;text-decoration:none;font-weight:600}</style></head><body><div class="c"><h1>Page Not Found</h1><p>The page you are looking for doesn't exist or has been moved.</p><a href="/en">Back to Home</a></div></body></html>`;
  }
  return `<!DOCTYPE html><html lang="ar-SA" dir="rtl"><head><meta charset="UTF-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>الصفحة غير موجودة</title><meta name="robots" content="noindex, nofollow"><style>body{margin:0;font-family:system-ui,sans-serif;background:#fff;min-height:100vh;display:flex;align-items:center;justify-content:center;text-align:center}.c{max-width:600px;padding:2rem}h1{font-size:2.25rem;color:#143087;margin:0 0 1rem}p{font-size:1.05rem;color:#4a5568;line-height:1.6;margin:0 0 2rem}a{display:inline-block;background:#143087;color:#fff;padding:0.9rem 1.6rem;border-radius:999px;text-decoration:none;font-weight:600}</style></head><body><div class="c"><h1>الصفحة غير موجودة</h1><p>عذراً! الصفحة التي تبحث عنها غير موجودة أو تم نقلها.</p><a href="/">العودة للرئيسية</a></div></body></html>`;
}
