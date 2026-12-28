"use client";

import { ArrowLeft, ArrowRightIcon } from "lucide-react";
import React, { useState } from "react";
import { useTranslation } from "@/lib/i18n/client";
import { GTM_EVENTS, trackEvent } from "@/lib/gtm";
import ClientAPI from "@/lib/api";
import { formatWhatsAppNumber } from "@/lib/whatsapp";

export default function ContactSection({ settings }: { settings?: any }) {
  const { t, i18n } = useTranslation("contactUs");
  const [status, setStatus] = useState<"idle" | "sending" | "success" | "error">("idle");
  
  // Extract dynamic content from settings
  const settingsData = settings?.data?.[0]?.setting;
  const businessInfo = settingsData?.business_info || {};

  const contactPhone = businessInfo.contact;
  const businessEmail = businessInfo.email ;
  const businessAddress = businessInfo.address;

  // You can add form state handling here if needed
  const [formData, setFormData] = useState({
    name: "",
    email: "",
    phone: "",
    message: "",
  });
  const [honeypot, setHoneypot] = useState("");

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    setFormData(prev => ({
      ...prev,
      [e.target.name]: e.target.value,
    }));
  };

  // Legacy bug fixed: the old form only called alert() and never sent the message anywhere.
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (status === "sending") return;
    if (honeypot.trim()) {
      setStatus("success");
      return;
    }
    setStatus("sending");
    try {
      const res = await ClientAPI.getContactMessage(formData, i18n.language);
      const ok = !!res && (res._httpStatus === undefined || (res._httpStatus >= 200 && res._httpStatus < 300));
      if (!ok) throw new Error("contact submit failed");
      trackEvent(GTM_EVENTS.CONTACT_FORM_SUBMIT, { click_location: "contact_page" });
      setStatus("success");
      setFormData({ name: "", email: "", phone: "", message: "" });
    } catch {
      setStatus("error");
    }
  };

  return (
    <div className="mx-auto mt-12 flex w-full max-w-[1280px] flex-col items-start gap-10 px-4 lg:mt-16 lg:flex-row lg:gap-14 xl:px-0 reveal">
      {/* Form Container */}
      <div className="flex w-full flex-col items-center gap-8 rounded-4xl border border-line-soft bg-white p-5 shadow-card md:p-10 lg:p-12 reveal">
        <div className="text-center">
          <h2 className="mb-2 text-heading font-bold text-brand">{t("formSection.title")}</h2>
          <p className="text-sm text-ink-muted">{t("formSection.subtitle")}</p>
        </div>

        <form className="w-full max-w-[590px] space-y-6" onSubmit={handleSubmit}>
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
          <div className="space-y-2">
            <label htmlFor="name" className="block text-start text-sm font-medium text-ink">{t("formSection.name")}</label>
            <input
              id="name"
              name="name"
              value={formData.name}
              onChange={handleChange}
              className="min-h-12 w-full rounded-2xl border border-line bg-white px-4 py-3 text-start text-sm transition placeholder:text-ink-subtle focus:border-sky focus:outline-none focus:ring-4 focus:ring-sky/20"
              placeholder={t("formSection.namePlaceholder")}
              required
            />
          </div>

          <div className="space-y-2">
            <label htmlFor="email" className="block text-start text-sm font-medium text-ink">{t("formSection.emailLabel")}</label>
            <input
              id="email"
              name="email"
              type="email"
              value={formData.email}
              onChange={handleChange}
              className="min-h-12 w-full rounded-2xl border border-line bg-white px-4 py-3 text-start text-sm transition placeholder:text-ink-subtle focus:border-sky focus:outline-none focus:ring-4 focus:ring-sky/20"
              placeholder={t("formSection.emailPlaceholder")}
            />
          </div>

          <div className="space-y-2">
            <label htmlFor="phone" className="block text-start text-sm font-medium text-ink">{t("formSection.phoneLabel")}</label>
            <div className="flex min-h-12 items-center overflow-hidden rounded-2xl border border-line transition focus-within:border-sky focus-within:ring-4 focus-within:ring-sky/20">
              <div className="flex items-center gap-2 self-stretch bg-surface-subtle px-3">
                <img src="/assets/images/shared/contact/sa-flag.png" className="w-6 h-6" alt="flag" />
                <span className="text-sm font-medium">+966</span>
              </div>
              <input
                id="phone"
                name="phone"
                type="tel"
                value={formData.phone}
                onChange={handleChange}
                className="flex-1 bg-white px-4 py-3 text-start text-sm outline-none placeholder:text-ink-subtle"
                placeholder={t("formSection.phonePlaceholder")}
                required
              />
            </div>
          </div>

          <div className="space-y-2">
            <label htmlFor="message" className="block text-start text-sm font-medium text-ink">{t("formSection.messageLabel")}</label>
            <textarea
              id="message"
              name="message"
              value={formData.message}
              onChange={handleChange}
              className="h-40 min-h-12 w-full rounded-2xl border border-line bg-white px-4 py-3 text-start text-sm transition placeholder:text-ink-subtle focus:border-sky focus:outline-none focus:ring-4 focus:ring-sky/20"
              placeholder={t("formSection.messagePlaceholder")}
              required
            />
          </div>

          <button
            type="submit"
            disabled={status === "sending"}
            className="flex min-h-12 w-full items-center justify-center gap-2 rounded-2xl bg-brand py-3.5 text-white shadow-cta transition duration-300 hover:bg-brand-950 active:scale-[0.99] disabled:opacity-60"
          >
            
            <span className="text-base font-bold">{t("formSection.submitButton")}</span>
            <ArrowLeft className="hh-forward size-5" aria-hidden />
          </button>
        {status === "success" && <p role="status" className="text-center text-sm font-medium text-success">{t("successMessage")}</p>}
        {status === "error" && <p role="alert" className="text-center text-sm font-medium text-danger">{t("errorMessage")}</p>}
        </form>
      </div>

      {/* Contact Info */}
      <div className="flex flex-col gap-8 w-full lg:max-w-[538px] reveal">
        {[
          {
            icon: "/assets/images/shared/contact/contact-icon-address.svg",
            title: t("contactInfo.visitUs"),
            description: businessAddress,
          },
          {
            icon: "/assets/images/shared/contact/contact-icon-email.svg",
            title: t("contactInfo.sendEmail"),
            description: businessEmail,
          },
          {
            icon: "/assets/images/shared/contact/contact-icon-phone.svg",
            title: t("contactInfo.callUs"),
            description: contactPhone,
          },
        ].map(({ icon, title, description }, i) => (
          <div key={i} className="flex flex-col gap-2 rounded-3xl border border-line-soft bg-white p-5 shadow-soft transition duration-300 hover:-translate-y-0.5 hover:border-sky/40 hover:shadow-card-hover sm:p-6">
    <div className="flex gap-4 items-center">
      <div className="flex size-14 shrink-0 items-center justify-center rounded-2xl bg-brand-gradient shadow-cta">
        <img src={icon} alt={`${title} icon`} className="w-5 h-5" />
      </div>
      <div className="flex flex-col items-start text-start gap-2">
        <span className="text-lg font-bold text-brand lg:text-heading-sm">{title}</span>
        {i === 2 && description ? (
          <a
            href={`tel:+${formatWhatsAppNumber(String(description))}`}
            data-gtm-event="phone_click"
            data-gtm-location="contact_page"
            className="[overflow-wrap:anywhere] text-sm text-ink-soft no-underline lg:text-base"
          >
            {description}
          </a>
        ) : (
          <span className="[overflow-wrap:anywhere] text-sm text-ink-soft lg:text-base">{description}</span>
        )}
      </div>
    </div>
  </div>
        ))}
      </div>
    </div>
  );
}
