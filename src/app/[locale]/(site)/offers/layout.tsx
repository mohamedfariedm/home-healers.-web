import RouteI18n from "@/lib/i18n/provider";

export default async function OffersLayout({
  children,
  params,
}: {
  children: React.ReactNode;
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  // Offer book flow also uses booking payment copy
  return (
    <RouteI18n locale={locale} namespaces={["offers", "booking"]}>
      {children}
    </RouteI18n>
  );
}
