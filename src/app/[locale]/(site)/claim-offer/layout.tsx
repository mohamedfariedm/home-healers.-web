import RouteI18n from "@/lib/i18n/provider";

export default async function ClaimOfferLayout({
  children,
  params,
}: {
  children: React.ReactNode;
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  // Claim checkout reuses offer form copy + booking payment strings.
  return (
    <RouteI18n locale={locale} namespaces={["offers", "booking"]}>
      {children}
    </RouteI18n>
  );
}
