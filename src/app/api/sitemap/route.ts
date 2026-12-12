import ClientAPI from "@/lib/api";
import { buildCanonicalUrl } from "@/lib/seo";

// Backend sitemap is the source of truth (blogs, offers, categories...). Cached for 1h at the data layer,
// so crawlers never wait on the backend; static fallback keeps the sitemap valid if the backend is down.
export const revalidate = 3600;

const STATIC_PATHS = ["", "/about", "/contact", "/blog", "/categories", "/offers", "/booking", "/doctors-apply", "/privacy", "/terms"];

function fallbackSitemap() {
  const urls = STATIC_PATHS.flatMap((path) =>
    (["ar", "en"] as const).map(
      (l) => `  <url>\n    <loc>${buildCanonicalUrl(l, path)}</loc>\n    <changefreq>daily</changefreq>\n    <priority>${path === "" ? "1.0" : "0.8"}</priority>\n  </url>`,
    ),
  ).join("\n");
  return `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls}\n</urlset>`;
}

export async function GET() {
  const xml = await ClientAPI.getSiteMap("sitemaps/sitemap.xml");
  return new Response(xml && xml.includes("<urlset") ? xml : fallbackSitemap(), {
    headers: { "Content-Type": "application/xml; charset=utf-8", "Cache-Control": "public, max-age=3600, stale-while-revalidate=86400" },
  });
}
