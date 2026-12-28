const SITE_URL = process.env.NEXT_PUBLIC_WEBSITE_URL || "https://home-healers.com";

const DISALLOW = ["/admin", "/api", "/app", "/invoice", "/success", "/failed", "/canceled", "/review", "/reservations/review", "/invite-doctor"];

const ROBOTS_TXT = `User-agent: *
Allow: /
Allow: /en
${DISALLOW.flatMap((p) => [`Disallow: ${p}`, ...(p === "/admin" || p === "/api" ? [] : [`Disallow: /en${p}`])]).join("\n")}

User-agent: AdsBot-Google
Allow: /

User-agent: Bingbot
Allow: /

User-agent: Twitterbot
Allow: /

Sitemap: ${SITE_URL}/sitemap.xml
`;

export const dynamic = "force-static";

export function GET() {
  return new Response(ROBOTS_TXT, {
    headers: { "Content-Type": "text/plain; charset=utf-8", "Cache-Control": "public, max-age=86400" },
  });
}
