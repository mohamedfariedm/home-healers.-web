import { type NextRequest, NextResponse } from "next/server";
import { buildWebsiteRedirectPath, getPublicOrigin, isOffersWebsitePath, parseDeepLinkRequest } from "./lib/deep-link";
import { buildMobileDeepLinkRedirectHtml, isMobileUserAgent, matchDeepLinkPath } from "./lib/deep-link-mobile-html";
import { goneHtml, isGonePath } from "./lib/routing";

/**
 * Zero network calls. Pure string/UA logic only, so pages stay cacheable (ISR/CDN)
 * and TTFB is not gated on the backend.
 */
export function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;
  const ua = request.headers.get("user-agent") || "";
  const origin = getPublicOrigin(request);

  const deepLinkPath = matchDeepLinkPath(pathname);
  if (deepLinkPath && !isOffersWebsitePath(pathname)) {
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
    const parsed = parseDeepLinkRequest(pathname, request.nextUrl.searchParams);
    if (parsed) {
      return NextResponse.redirect(new URL(buildWebsiteRedirectPath(parsed.locale, parsed.route, parsed.id ? [parsed.id] : undefined), origin));
    }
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

  // English keeps its prefix; Arabic is rewritten to /ar/* (no redirect, no extra round trip)
  if (pathname === "/en" || pathname.startsWith("/en/")) return NextResponse.next();
  const url = request.nextUrl.clone();
  url.pathname = `/ar${pathname === "/" ? "" : pathname}`;
  return NextResponse.rewrite(url);
}

export const config = {
  matcher: "/((?!api|_next|static|.*\\..*).*)",
};
