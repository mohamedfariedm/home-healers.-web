import type { Metadata, Viewport } from "next";
import { Alexandria } from "next/font/google";
import { notFound } from "next/navigation";
import "@/styles/globals.css";
import AnalyticsScripts from "@/components/AnalyticsScripts";
import { dirOf, isLocale } from "@/lib/i18n";
import { htmlLang } from "@/lib/seo";
import { organizationFromSettings } from "@/lib/seo/organization";
import { createOrganizationSchema, createWebsiteSchema, renderJsonLd } from "@/lib/seo/structured-data";
import { getSettings } from "@/lib/cached-api";

const alexandria = Alexandria({
  subsets: ["arabic", "latin"],
  display: "swap",
  variable: "--font-alexandria",
  adjustFontFallback: true,
});

const SITE_URL = process.env.NEXT_PUBLIC_WEBSITE_URL || "https://home-healers.com";

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: { default: "Home Healers", template: "%s" },
  description: "Home Healers — in-home physiotherapy and medical rehabilitation services in Saudi Arabia",
  applicationName: "Home Healers",
  authors: [{ name: "Home Healers", url: SITE_URL }],
  creator: "Home Healers",
  publisher: "Home Healers",
  category: "healthcare",
  icons: { icon: "/assets/images/favicon.ico", shortcut: "/assets/images/favicon.ico", apple: "/assets/images/favicon.ico" },
  openGraph: { type: "website", siteName: "Home Healers", locale: "ar_SA", alternateLocale: ["en_SA"] },
  twitter: { card: "summary_large_image" },
  robots: {
    index: true,
    follow: true,
    googleBot: { index: true, follow: true, "max-image-preview": "large", "max-snippet": -1, "max-video-preview": -1 },
  },
};

export const viewport: Viewport = { width: "device-width", initialScale: 1, themeColor: "#143087" };

// True SSR: every request is rendered on the server (React Server Components). Speed comes from the
// backend data cache (fetch revalidate + tags + unstable_cache), not from pre-built HTML files.
export const dynamic = "force-dynamic";

export default async function LocaleLayout({ children, params }: { children: React.ReactNode; params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();

  const settings = await getSettings(locale).catch(() => null);
  const org = createOrganizationSchema(organizationFromSettings(settings));
  const site = createWebsiteSchema({ name: "Home Healers", url: SITE_URL, description: "Professional healthcare services at your doorstep" });

  return (
    <html lang={htmlLang(locale)} dir={dirOf(locale)} className={alexandria.variable} suppressHydrationWarning>
      <head>
        <link rel="preconnect" href="https://backend.home-healers.com" />
      </head>
      <body className={alexandria.className}>
        <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: renderJsonLd(org) }} />
        <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: renderJsonLd(site) }} />
        {children}
        <AnalyticsScripts />
      </body>
    </html>
  );
}
