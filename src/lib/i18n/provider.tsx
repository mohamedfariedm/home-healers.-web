import type { ReactNode } from "react";
import { I18nProvider } from "./client";
import { getDictionaries, type Namespace } from "./index";

/** Server wrapper: put in a route layout to expose just those namespaces to client components below it. */
export default async function RouteI18n({ locale, namespaces, children }: { locale: string; namespaces: Namespace[]; children: ReactNode }) {
  const merged = Array.from(new Set<Namespace>(["common", "offers", ...namespaces]));
  const dicts = await getDictionaries(locale, merged);
  return <I18nProvider locale={locale} dicts={dicts}>{children}</I18nProvider>;
}
