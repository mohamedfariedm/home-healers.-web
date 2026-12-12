import { createRequire } from "node:module";
const require = createRequire(import.meta.url);

const API_HOSTS = ["backend.home-healers.com", "development.home-healers.com", "apis.home-healers.com", "home-healers.com", "www.home-healers.com"];

/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  compress: true,
  poweredByHeader: false,
  compiler: { removeConsole: process.env.NODE_ENV === "production" ? { exclude: ["error", "warn"] } : false },
  experimental: {
    optimizePackageImports: ["lucide-react", "@radix-ui/react-accordion", "@radix-ui/react-dialog", "@radix-ui/react-select", "@radix-ui/react-tabs"],
  },
  images: {
    formats: ["image/avif", "image/webp"],
    minimumCacheTTL: 60 * 60 * 24 * 30,
    deviceSizes: [360, 640, 750, 828, 1080, 1200, 1920],
    imageSizes: [16, 32, 48, 64, 96, 128, 256, 384],
    remotePatterns: [
      ...API_HOSTS.map((hostname) => ({ protocol: "https", hostname })),
      // Initials fallback when a review has no photo (ClientReviewsSection).
      { protocol: "https", hostname: "ui-avatars.com", pathname: "/api/**" },
    ],
  },
  async redirects() {
    return [{ source: "/booking-session", destination: "/booking", permanent: true }];
  },
  async rewrites() {
    return {
      beforeFiles: [{ source: "/.well-known/apple-app-site-association", destination: "/.well-known/apple-app-site-association.json" }],
      // Run before the [locale] dynamic segment, which would otherwise swallow these root files.
      afterFiles: [
        { source: "/robots.txt", destination: "/api/robots" },
        { source: "/sitemap.xml", destination: "/api/sitemap" },
        { source: "/llms.txt", destination: "/api/llms" },
        { source: "/google8cb9aef7afb925eb.html", destination: "/api/google" },
      ],
    };
  },
  async headers() {
    const immutable = [{ key: "Cache-Control", value: "public, max-age=31536000, immutable" }];
    return [
      {
        source: "/:path*",
        headers: [
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
          { key: "X-Frame-Options", value: "SAMEORIGIN" },
          { key: "Strict-Transport-Security", value: "max-age=63072000; includeSubDomains; preload" },
          { key: "Permissions-Policy", value: "camera=(), microphone=(self), geolocation=(self), payment=(self)" },
        ],
      },
      { source: "/.well-known/:path*", headers: [{ key: "Content-Type", value: "application/json" }] },
      { source: "/assets/:path*", headers: immutable },
      { source: "/fonts/:path*", headers: immutable },
    ];
  },
};

export default nextConfig;
