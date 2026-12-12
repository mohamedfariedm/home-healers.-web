import RouteI18n from "@/lib/i18n/provider";

export default async function ReservationsLayout({
  children,
  params,
}: {
  children: React.ReactNode;
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  return (
    <RouteI18n locale={locale} namespaces={["review"]}>
      {children}
    </RouteI18n>
  );
}
