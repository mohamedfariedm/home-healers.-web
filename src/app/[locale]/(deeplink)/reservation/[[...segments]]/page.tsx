import LegacyWebRedirect from "@/components/DeepLink/LegacyWebRedirect";

export default function Page({
  params,
  searchParams,
}: {
  params: Promise<{ locale: string; segments?: string[] }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  return (
    <LegacyWebRedirect
      route="reservation"
      params={params}
      searchParams={searchParams}
    />
  );
}
