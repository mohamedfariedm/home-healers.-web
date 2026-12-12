import RouteI18n from "@/lib/i18n/provider";

export default async function FailedLayout({
  children,
  params,
}: {
  children: React.ReactNode;
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  return (
    <RouteI18n locale={locale} namespaces={["booking"]}>
      {children}
    </RouteI18n>
  );
}
