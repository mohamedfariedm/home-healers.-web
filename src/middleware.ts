import { type NextRequest, NextResponse } from "next/server";
import { buildLegacyWebsitePath, getPublicOrigin, parseLegacyWebRequest } from "./lib/deep-link";
import { buildMobileDeepLinkRedirectHtml, isMobileUserAgent, matchDeepLinkPath } from "./lib/deep-link-mobile-html";
import { goneHtml, isGonePath, notFoundFallbackHtml } from "./lib/routing";
import { blogSlugFromPath, resolveBlogRedirectDestination } from "./lib/seo/blog-redirect-lookup";
import { encodeHeaderPath } from "./lib/seo/header-path";
import { getInternalRenderOrigin, INTERNAL_RENDER_TIMEOUT_MS } from "./lib/seo/internal-origin";
import { internalNotFoundPath, missingPublicResource } from "./lib/seo/missing-resource";
import { splitLocale } from "./lib/routing";

function withPathname(request: NextRequest, pathname: string) {
  const requestHeaders = new Headers(request.headers);
  requestHeaders.set("x-hh-pathname", encodeHeaderPath(pathname));
  requestHeaders.set("x-hh-search", encodeHeaderPath(request.nextUrl.search));
  return requestHeaders;
}

function notFoundResponse(html: string) {
  return new NextResponse(html, {
    status: 404,
    headers: {
      "Content-Type": "text/html; charset=utf-8",
      "Cache-Control": "private, no-store",
      "X-Robots-Tag": "noindex, nofollow",
    },
  });
}

async function renderInternalNotFound(
  locale: "ar" | "en",
  pathname: string,
  search: string,
  missing: string,
): Promise<NextResponse> {
  const renderUrl = new URL(internalNotFoundPath(locale), getInternalRenderOrigin());
  const renderHeaders = new Headers();
  renderHeaders.set("x-hh-pathname", encodeHeaderPath(pathname));
  renderHeaders.set("x-hh-search", encodeHeaderPath(search));
  renderHeaders.set("x-hh-not-found", missing);
  renderHeaders.set("x-hh-internal-not-found", "1");

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), INTERNAL_RENDER_TIMEOUT_MS);
  try {
    const rendered = await fetch(renderUrl, {
      headers: renderHeaders,
      redirect: "manual",
      signal: controller.signal,
    });
    const html = await rendered.text();
    if (!rendered.ok || !html.trim()) {
      return notFoundResponse(notFoundFallbackHtml(locale));
    }
    return notFoundResponse(html);
  } catch {
    return notFoundResponse(notFoundFallbackHtml(locale));
  } finally {
    clearTimeout(timer);
  }
}

/**
 * Locale rewrite stays network-free. Blog CMS redirects are resolved here so
 * crawlers receive a single HTTP 301 instead of a client-side navigation.
 * Lookup runs only for `/blog/:slug` and `/en/blog/:slug`.
 */
export async function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;
  const ua = request.headers.get("user-agent") || "";
  const origin = getPublicOrigin(request);
  const requestHeaders = withPathname(request, pathname);

  const deepLinkPath = matchDeepLinkPath(pathname);
  if (deepLinkPath) {
    if (isMobileUserAgent(ua)) {
      const appUrl = new URL(request.url);
      appUrl.searchParams.delete("web");
      return new NextResponse(
        buildMobileDeepLinkRedirectHtml({
          targetUrl: `${origin}${deepLinkPath}${appUrl.search}`,
          isAndroid: /android/i.test(ua),
          isFacebookOrInstagram: /FBAN|FBAV|FB_IAB|Instagram/i.test(ua),
        }),
        { status: 200, headers: { "Content-Type": "text/html; charset=utf-8", "Cache-Control": "no-cache, no-store, must-revalidate" } },
      );
    }
  }

  const legacy = parseLegacyWebRequest(pathname, request.nextUrl.searchParams);
  if (legacy) {
    return NextResponse.redirect(
      new URL(buildLegacyWebsitePath(legacy.locale, legacy.route, legacy.id), origin),
    );
  }

  const gone = isGonePath(pathname);
  if (gone) {
    return new NextResponse(goneHtml(gone), {
      status: 410,
      headers: { "Content-Type": "text/html; charset=utf-8", "Cache-Control": "public, max-age=300" },
    });
  }

  // /ar and /ar/* -> canonical unprefixed Arabic URL
  if (pathname === "/ar" || pathname.startsWith("/ar/")) {
    const url = request.nextUrl.clone();
    url.pathname = pathname === "/ar" ? "/" : pathname.replace(/^\/ar/, "") || "/";
    return NextResponse.redirect(url, 301);
  }

  const blog = blogSlugFromPath(pathname);
  if (blog) {
    try {
      const destination = await resolveBlogRedirectDestination(blog.locale, blog.slug, pathname);
      if (destination) {
        return NextResponse.redirect(new URL(destination, origin), 301);
      }
    } catch {
      // Fail open: a lookup error must not block the article or emit a bad redirect.
    }
  }

  // Next.js serves notFound() as an empty error shell. Confirmed missing
  // resources render the existing 404 UI through an internal page, then this
  // response keeps the original URL and a genuine 404 status.
  const locale = splitLocale(pathname).locale;
  const barePath = pathname === "/en" || pathname.startsWith("/en/") ? pathname.slice(3) || "/" : pathname;
  const internalNotFoundRequest = request.headers.get("x-hh-internal-not-found") === "1";
  let missing: Awaited<ReturnType<typeof missingPublicResource>> = null;
  if (!internalNotFoundRequest) {
    try {
      missing = barePath === "/hh-not-found" ? "page" : await missingPublicResource(pathname);
    } catch {
      missing = null;
    }
  }
  if (missing) {
    return renderInternalNotFound(locale, pathname, request.nextUrl.search, missing);
  }

  // English keeps its prefix; Arabic is rewritten to /ar/* (no redirect, no extra round trip)
  if (pathname === "/en" || pathname.startsWith("/en/")) {
    return NextResponse.next({ request: { headers: requestHeaders } });
  }
  const url = request.nextUrl.clone();
  url.pathname = `/ar${pathname === "/" ? "" : pathname}`;
  return NextResponse.rewrite(url, { request: { headers: requestHeaders } });
}

export const config = {
  matcher: "/((?!api|_next|static|.*\\..*).*)",
};
