import { type NextRequest, NextResponse } from "next/server";
import { buildLegacyWebsitePath, getPublicOrigin, parseLegacyWebRequest } from "./lib/deep-link";
import { buildMobileDeepLinkRedirectHtml, isMobileUserAgent, matchDeepLinkPath } from "./lib/deep-link-mobile-html";
import { goneHtml, isGonePath } from "./lib/routing";
import { blogSlugFromPath, resolveBlogRedirectDestination } from "./lib/seo/blog-redirect-lookup";
import { encodeHeaderPath } from "./lib/seo/header-path";

function withPathname(request: NextRequest, pathname: string) {
  const requestHeaders = new Headers(request.headers);
  requestHeaders.set("x-hh-pathname", encodeHeaderPath(pathname));
  requestHeaders.set("x-hh-search", encodeHeaderPath(request.nextUrl.search));
  return requestHeaders;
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
