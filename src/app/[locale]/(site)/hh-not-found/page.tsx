import type { Metadata } from "next";
import { headers } from "next/headers";
import { PublicPageNotFound } from "@/components/Shared/PublicPageNotFound";
import BlogNotFound from "@/app/[locale]/(site)/blog/[blogID]/not-found";
import CategoryNotFound from "@/app/[locale]/(site)/categories/[slug]/not-found";
import CategoryServiceNotFound from "@/app/[locale]/(site)/categories/[slug]/[serviceSlug]/not-found";
import OfferNotFound from "@/app/[locale]/(site)/offers/[slug]/not-found";

export const metadata: Metadata = {
  title: "Home Healers",
  robots: { index: false, follow: false },
};

export default async function InternalNotFoundPage() {
  const headerList = await headers();
  const kind = headerList.get("x-hh-not-found") || "page";

  if (kind === "blog") return <BlogNotFound />;
  if (kind === "category") return <CategoryNotFound />;
  if (kind === "service") return <CategoryServiceNotFound />;
  if (kind === "offer") return <OfferNotFound />;
  return <PublicPageNotFound />;
}
