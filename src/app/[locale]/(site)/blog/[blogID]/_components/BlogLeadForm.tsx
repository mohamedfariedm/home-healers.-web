"use client";

import { ArrowLeft, ArrowRight, ChevronDown } from "lucide-react";
import { useMemo, useState } from "react";
import { useTranslation } from "@/lib/i18n/client";
import ClientAPI from "@/lib/api";
import { isClientApiError } from "@/lib/client-api-error";
import { trackEvent } from "@/lib/gtm";

type Locale = "ar" | "en";

interface BlogLeadFormProps {
  locale: Locale;
  blogTitle?: string;
}

function normalizeSaudiPhone(raw: string): string {
  let digits = raw.replace(/\D/g, "");
  if (digits.startsWith("966")) digits = digits.slice(3);
  if (!digits.startsWith("0")) digits = `0${digits}`;
  return digits;
}

function isValidSaudiMobile(phone: string): boolean {
  return /^05\d{8}$/.test(phone);
}

const SERVICE_KEYS = [
  "homeDoctor",
  "homeNursing",
  "homePhysiotherapy",
  "elderlyCare",
  "healthCompanion",
  "postOpCare",
  "extendedCare",
  "occupationalTherapy",
  "speechTherapy",
  "homeLab",
  "homeRadiology",
  "aba",
  "childCare",
  "other",
] as const;

export default function BlogLeadForm({ locale, blogTitle }: BlogLeadFormProps) {
  const { t } = useTranslation("blog");
  const isRTL = locale === "ar";

  const [formData, setFormData] = useState({
    name: "",
    mobile_phone: "",
    service: "",
    notes: "",
  });
  const [honeypot, setHoneypot] = useState("");
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitStatus, setSubmitStatus] = useState<{
    type: "success" | "error" | null;
    message: string;
  }>({ type: null, message: "" });

  const ArrowIcon = isRTL ? ArrowLeft : ArrowRight;

  const notesFallback = useMemo(() => {
    if (blogTitle) {
      return locale === "ar"
        ? `طلب من المقال: ${blogTitle}`
        : `Lead from website: ${blogTitle}`;
    }
    return locale === "ar" ? "طلب من الموقع" : "Lead from website";
  }, [blogTitle, locale]);

  const handleChange = (
    e: React.ChangeEvent<
      HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement
    >,
  ) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
    if (fieldErrors[name]) {
      setFieldErrors((prev) => ({ ...prev, [name]: "" }));
    }
    if (submitStatus.type) {
      setSubmitStatus({ type: null, message: "" });
    }
  };

  const validate = () => {
    const errors: Record<string, string> = {};
    if (!formData.name.trim()) {
      errors.name = t("leadForm.required");
    }
    const phone = normalizeSaudiPhone(formData.mobile_phone);
    if (!formData.mobile_phone.trim()) {
      errors.mobile_phone = t("leadForm.required");
    } else if (!isValidSaudiMobile(phone)) {
      errors.mobile_phone = t("leadForm.invalidPhone");
    }
    if (!formData.service) {
      errors.service = t("leadForm.required");
    }
    setFieldErrors(errors);
    return Object.keys(errors).length === 0;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (honeypot.trim()) {
      setSubmitStatus({ type: "success", message: t("leadForm.success") });
      return;
    }
    if (!validate()) return;

    setIsSubmitting(true);
    setSubmitStatus({ type: null, message: "" });

    try {
      const serviceLabel = t(`leadForm.services.${formData.service}`);
      const notesBody = formData.notes.trim() || notesFallback;

      await ClientAPI.submitCustomerSupport(
        {
          name: formData.name.trim(),
          mobile_phone: normalizeSaudiPhone(formData.mobile_phone),
          notes: `${t("leadForm.service")}: ${serviceLabel}\n${notesBody}`,
          type:"marketing",
          lead_source: "website",
          source:"blog_lead_form"
        },
        locale,
      );

      trackEvent("blog_lead_submit", {
        click_location: "blog_lead_form",
        service: formData.service,
        blog_title: blogTitle,
      });
      setSubmitStatus({
        type: "success",
        message: t("leadForm.success"),
      });
      setFormData({ name: "", mobile_phone: "", service: "", notes: "" });
      setFieldErrors({});
    } catch (error) {
      const apiErrors =
        isClientApiError(error) && error.errors
          ? Object.fromEntries(
              Object.entries(error.errors).map(([key, messages]) => [
                key,
                messages[0] || t("leadForm.error"),
              ]),
            )
          : {};

      if (Object.keys(apiErrors).length > 0) {
        setFieldErrors(apiErrors);
      }

      setSubmitStatus({
        type: "error",
        message:
          (isClientApiError(error) && error.message) || t("leadForm.error"),
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  const inputClass =
    "min-h-12 w-full rounded-2xl border border-line bg-white px-4 text-sm text-start text-ink placeholder:text-ink-subtle transition focus:border-sky focus:outline-none focus:ring-4 focus:ring-sky/15";

  return (
    <section
      className="section-shell pb-8 sm:pb-12"
      dir={isRTL ? "rtl" : "ltr"}
    >
      <div className="mx-auto max-w-xl overflow-hidden rounded-4xl border border-line-soft bg-white shadow-card">
        <div className="bg-brand-gradient px-6 py-7 text-center text-white sm:px-8">
          <h2 className="text-heading-sm font-bold">
            {t("leadForm.title")}{" "}
            <span className="text-sky-200">{t("leadForm.highlight")}</span>
          </h2>
          <p className="mt-2 text-sm leading-6 text-white/80">
            {t("leadForm.subtitle")}
          </p>
        </div>

        <div className="p-5 sm:p-7">

          <form className="flex flex-col gap-4" onSubmit={handleSubmit} noValidate>
            <input
              type="text"
              name="company"
              value={honeypot}
              onChange={(e) => setHoneypot(e.target.value)}
              tabIndex={-1}
              autoComplete="off"
              aria-hidden="true"
              className="absolute -left-[9999px] h-px w-px overflow-hidden opacity-0"
            />
            <div className="flex flex-col gap-1.5">
              <label
                htmlFor="blog-lead-name"
                className="text-sm font-medium text-ink"
              >
                {t("leadForm.name")}
              </label>
              <input
                id="blog-lead-name"
                name="name"
                value={formData.name}
                onChange={handleChange}
                className={`${inputClass} ${fieldErrors.name ? "border-danger/60" : ""}`}
                placeholder={t("leadForm.namePlaceholder")}
                autoComplete="name"
              />
              {fieldErrors.name && (
                <p className="text-xs text-danger">{fieldErrors.name}</p>
              )}
            </div>

            <div className="flex flex-col gap-1.5">
              <label
                htmlFor="blog-lead-phone"
                className="text-sm font-medium text-ink"
              >
                {t("leadForm.phone")}
              </label>
              <div
                dir="ltr"
                className={`flex min-h-12 items-center overflow-hidden rounded-2xl border bg-white focus-within:border-sky focus-within:ring-4 focus-within:ring-sky/15 ${
                  fieldErrors.mobile_phone
                    ? "border-danger/60"
                    : "border-line"
                }`}
              >
                <div className="flex shrink-0 items-center gap-1.5 border-e border-line bg-surface-subtle px-3 py-2.5">
                  <img
                    src="/assets/images/shared/contact/sa-flag.png"
                    className="w-5 h-5"
                    alt=""
                  />
                  <span className="text-xs font-medium text-ink">
                    +966
                  </span>
                </div>
                <input
                  id="blog-lead-phone"
                  name="mobile_phone"
                  type="tel"
                  inputMode="tel"
                  value={formData.mobile_phone}
                  onChange={handleChange}
                  className="min-w-0 flex-1 bg-white px-3.5 py-2.5 text-start text-sm placeholder:text-ink-subtle focus:outline-none"
                  placeholder={t("leadForm.phonePlaceholder")}
                  autoComplete="tel"
                />
              </div>
              {fieldErrors.mobile_phone && (
                <p className="text-xs text-danger">
                  {fieldErrors.mobile_phone}
                </p>
              )}
            </div>

            <div className="flex flex-col gap-1.5">
              <label
                htmlFor="blog-lead-service"
                className="text-sm font-medium text-ink"
              >
                {t("leadForm.service")}
              </label>
              <div className="relative">
                <select
                  id="blog-lead-service"
                  name="service"
                  value={formData.service}
                  onChange={handleChange}
                  className={`${inputClass} appearance-none pe-10 ${
                    formData.service ? "" : "text-ink-subtle"
                  } ${fieldErrors.service ? "border-danger/60" : ""}`}
                >
                  <option value="" disabled>
                    {t("leadForm.servicePlaceholder")}
                  </option>
                  {SERVICE_KEYS.map((key) => (
                    <option key={key} value={key} className="text-ink">
                      {t(`leadForm.services.${key}`)}
                    </option>
                  ))}
                </select>
                <ChevronDown className="pointer-events-none absolute end-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-subtle" />
              </div>
              {fieldErrors.service && (
                <p className="text-xs text-danger">{fieldErrors.service}</p>
              )}
            </div>

            <div className="flex flex-col gap-1.5">
              <label
                htmlFor="blog-lead-notes"
                className="text-sm font-medium text-ink"
              >
                {t("leadForm.notes")}
              </label>
              <textarea
                id="blog-lead-notes"
                name="notes"
                value={formData.notes}
                onChange={handleChange}
                rows={3}
                className={`${inputClass} resize-none`}
                placeholder={t("leadForm.notesPlaceholder")}
              />
            </div>

            {submitStatus.type && (
              <p
                className={`text-sm text-center ${
                  submitStatus.type === "success"
                    ? "text-success-strong"
                    : "text-danger"
                }`}
              >
                {submitStatus.message}
              </p>
            )}

            <button
              type="submit"
              disabled={isSubmitting}
              className="mt-1 inline-flex min-h-12 w-full items-center justify-center gap-2 rounded-2xl bg-brand text-sm font-semibold text-white shadow-cta transition hover:bg-brand-950 disabled:opacity-50"
            >
              {isSubmitting ? t("leadForm.submitting") : t("leadForm.submit")}
              {!isSubmitting && <ArrowIcon className="w-4 h-4" />}
            </button>
          </form>
        </div>
      </div>
    </section>
  );
}
