import RouteI18n from "@/lib/i18n/provider";

export default async function HomeLayout({ children, params }: { children: React.ReactNode; params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  return (
    <RouteI18n locale={locale} namespaces={["homepage", "offers"]}>
      {children}
    </RouteI18n>
  );
}
