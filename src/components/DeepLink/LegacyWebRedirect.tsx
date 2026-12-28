import { buildLegacyWebsitePath, type DeepLinkRoute } from "@/lib/deep-link";
import { redirect } from "next/navigation";

type LegacyWebRedirectProps = {
  route: DeepLinkRoute;
  params: Promise<{ locale: string; segments?: string[] }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
};

const QUERY_KEYS: Record<DeepLinkRoute, string | null> = {
  doctor: "doctorId",
  service: "categoryId",
  reservation: "reservationId",
  offers: null,
  home: null,
};

export default async function LegacyWebRedirect({
  route,
  params,
  searchParams,
}: LegacyWebRedirectProps) {
  const { locale, segments } = await params;
  const resolvedSearchParams = await searchParams;
  const queryKey = QUERY_KEYS[route];
  const queryId =
    queryKey && typeof resolvedSearchParams[queryKey] === "string"
      ? resolvedSearchParams[queryKey]
      : undefined;

  redirect(buildLegacyWebsitePath(locale, route, queryId || segments?.[0]));
  return null;
}
