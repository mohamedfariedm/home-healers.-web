"use client";

import { useId, useState } from "react";
import { buildPhone, COUNTRIES, DEFAULT_COUNTRY, splitStoredPhone } from "@/lib/support-chat/phone";
import type { FormErrors } from "./use-support-chat";
import { translateSupport, type SupportChatKey, type SupportChatLocale } from "@/translations/support-chat";

interface Props {
  locale: SupportChatLocale;
  busy: boolean;
  initialPhone?: string | null;
  initialName?: string | null;
  submitLabel: SupportChatKey;
  onSubmit: (input: { phone: string; name: string; company: string }) => Promise<FormErrors | null>;
  onCancel?: () => void;
}

export default function PhoneForm({ locale, busy, initialPhone, initialName, submitLabel, onSubmit, onCancel }: Props) {
  const t = (key: SupportChatKey) => translateSupport(locale, key);
  const initial = splitStoredPhone(initialPhone);
  const [countryCode, setCountryCode] = useState(initial.country.code ?? DEFAULT_COUNTRY.code);
  const [phone, setPhone] = useState(initial.national);
  const [name, setName] = useState(initialName ?? "");
  const [company, setCompany] = useState(""); // honeypot: real visitors never see or fill it
  const [errors, setErrors] = useState<FormErrors>({});
  const phoneId = useId();
  const nameId = useId();
  const country = COUNTRIES.find((c) => c.code === countryCode) ?? DEFAULT_COUNTRY;

  const resolveError = (value?: string) => {
    if (!value) return undefined;
    if (value === "rateLimited" || value === "genericError" || value === "offline") return t(value === "offline" ? "offline" : value);
    return value;
  };

  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    if (busy) return;
    const check = buildPhone(country, phone);
    if (!check.ok) {
      setErrors({ phone: t(check.reason === "required" ? "phoneRequired" : "phoneInvalid") });
      return;
    }
    setErrors({});
    const result = await onSubmit({ phone: check.e164, name, company });
    if (result) setErrors({ phone: result.phone, name: result.name, general: result.general });
  };

  return (
    <form onSubmit={submit} noValidate className="flex flex-1 flex-col gap-4 overflow-y-auto p-4">
      <p className="text-sm text-ink-soft">{t("intro")}</p>

      <div>
        <label htmlFor={phoneId} className="mb-1 block text-sm font-medium text-ink">
          {t("phoneLabel")} <span className="text-danger" aria-hidden>*</span>
        </label>
        <div className="flex gap-2" dir="ltr">
          <select
            aria-label={t("countryLabel")}
            value={countryCode}
            onChange={(e) => setCountryCode(e.target.value)}
            className="w-[7.5rem] shrink-0 rounded-lg border border-line bg-white px-2 py-2.5 text-sm focus:border-sky-700 focus:outline-none focus:ring-2 focus:ring-sky-700/30"
          >
            {COUNTRIES.map((c) => (
              <option key={c.code} value={c.code}>
                {c.flag} +{c.dial} {c.name[locale]}
              </option>
            ))}
          </select>
          <input
            id={phoneId}
            type="tel"
            inputMode="tel"
            autoComplete="tel-national"
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
            placeholder={t("phonePlaceholder")}
            aria-invalid={!!errors.phone}
            aria-describedby={errors.phone ? `${phoneId}-error` : undefined}
            className="min-w-0 flex-1 rounded-lg border border-line px-3 py-2.5 text-sm focus:border-sky-700 focus:outline-none focus:ring-2 focus:ring-sky-700/30"
          />
        </div>
        {errors.phone && (
          <p id={`${phoneId}-error`} role="alert" className="mt-1 text-xs text-danger">
            {errors.phone}
          </p>
        )}
      </div>

      <div>
        <label htmlFor={nameId} className="mb-1 block text-sm font-medium text-ink">
          {t("nameLabel")}
        </label>
        <input
          id={nameId}
          type="text"
          autoComplete="name"
          maxLength={100}
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder={t("namePlaceholder")}
          className="w-full rounded-lg border border-line px-3 py-2.5 text-sm focus:border-sky-700 focus:outline-none focus:ring-2 focus:ring-sky-700/30"
        />
        {errors.name && <p role="alert" className="mt-1 text-xs text-danger">{errors.name}</p>}
      </div>

      {/* Honeypot */}
      <div aria-hidden="true" style={{ position: "absolute", insetInlineStart: "-10000px", width: 1, height: 1, overflow: "hidden" }}>
        <label>
          Company
          <input type="text" name="company" tabIndex={-1} autoComplete="off" value={company} onChange={(e) => setCompany(e.target.value)} />
        </label>
      </div>

      {errors.general && (
        <p role="alert" className="rounded-lg bg-danger-soft px-3 py-2 text-xs text-danger-strong">
          {resolveError(errors.general)}
        </p>
      )}

      <p className="text-xs text-ink-muted">{t("phoneHint")}</p>

      <div className="mt-auto flex gap-2">
        {onCancel && (
          <button type="button" onClick={onCancel} className="rounded-lg border border-line px-4 py-2.5 text-sm text-ink-soft hover:bg-surface-subtle">
            {t("cancel")}
          </button>
        )}
        <button
          type="submit"
          disabled={busy}
          className="flex-1 rounded-lg bg-brand px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-brand-950 disabled:cursor-not-allowed disabled:opacity-60"
        >
          {busy ? t("starting") : t(submitLabel)}
        </button>
      </div>
    </form>
  );
}
