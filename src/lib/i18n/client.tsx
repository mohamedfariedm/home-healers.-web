"use client";

import { createContext, useContext, useMemo, type ReactNode } from "react";

type Dict = Record<string, unknown>;
type Dicts = Record<string, Dict>;
type Ctx = { locale: string; dicts: Dicts };

const I18nContext = createContext<Ctx>({ locale: "ar", dicts: {} });

/**
 * Receives ONLY the namespaces a route needs (serialized once by the server layout).
 * Replaces react-i18next + i18next on the client (~40 kB gz saved) while keeping the same
 * `useTranslation(ns).t(key, opts)` call shape so ported components stay unchanged.
 */
export function I18nProvider({ locale, dicts, children }: { locale: string; dicts: Dicts; children: ReactNode }) {
  const value = useMemo(() => ({ locale, dicts }), [locale, dicts]);
  return <I18nContext.Provider value={value}>{children}</I18nContext.Provider>;
}

const walk = (d: Dict | undefined, key: string): unknown =>
  key.split(".").reduce<unknown>((a, p) => (a && typeof a === "object" ? (a as Dict)[p] : undefined), d);

export function useTranslation(nsArg?: string | string[]) {
  const nsList = Array.isArray(nsArg) ? nsArg : nsArg ? [nsArg] : [];
  const ns = nsList[0];
  const nsKey = nsList.join(",");
  const { locale, dicts } = useContext(I18nContext);
  return useMemo(() => {
    const t = (key: string, opts?: Record<string, unknown> & { ns?: string; defaultValue?: string; returnObjects?: boolean }): any => {
      const spaces = opts?.ns ? [opts.ns] : nsList;
      let v: unknown;
      for (const sp of spaces) { v = walk(dicts[sp], key); if (v !== undefined) break; }
      if (v === undefined && !spaces.length) for (const d of Object.values(dicts)) { v = walk(d, key); if (v !== undefined) break; }
      if (v === undefined) return opts?.defaultValue ?? key;
      if (typeof v !== "string") return v;
      return opts ? v.replace(/{{\s*(\w+)\s*}}/g, (_, k) => String(opts[k] ?? "")) : v;
    };
    return { t, i18n: { language: locale, dir: () => (locale === "ar" ? "rtl" : "ltr") } };
  }, [dicts, locale, nsKey]);
}
