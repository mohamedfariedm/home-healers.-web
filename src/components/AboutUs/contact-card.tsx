import React from "react";
import { MessageCircle, Phone, ArrowLeft, Headphones } from "lucide-react";
import type { FaqTranslations } from "@/translations/faq";
import type { ContactInfo } from "@/types/faq";
import { buildWhatsAppUrl, WHATSAPP_DEFAULT_MESSAGE } from "@/lib/whatsapp";

interface ContactCardProps {
  translations: FaqTranslations;
  locale: string;
  contactInfo?: ContactInfo;
}

const ContactCard: React.FC<ContactCardProps> = ({
  translations,
  locale,
  contactInfo = {
    phone: "966551172232",
    whatsappMessage: {
      ar: WHATSAPP_DEFAULT_MESSAGE,
      en: WHATSAPP_DEFAULT_MESSAGE,
    },
    image: "/assets/images/shared/contact/contact-card.svg",
  },
}) => {
  const isRTL = locale === "ar";
  const whatsappUrl = buildWhatsAppUrl(contactInfo.phone);

  return (
    <div className="mx-auto w-full max-w-md overflow-hidden rounded-4xl border border-line-soft bg-white shadow-card reveal">
      <div className="bg-brand-gradient px-6 py-7 text-center text-white sm:px-8">
        <span className="relative mx-auto mb-4 inline-flex size-16 items-center justify-center rounded-3xl bg-white shadow-soft">
          {contactInfo.image ? (
            <span
              className="size-11 bg-contain bg-center bg-no-repeat"
              style={{ backgroundImage: `url(${contactInfo.image})` }}
            />
          ) : (
            <Headphones className="size-8 text-brand" />
          )}
          <span className="absolute -end-1 -top-1 size-3.5 rounded-full bg-success ring-2 ring-white" aria-hidden />
        </span>
        <h3 className="text-heading-sm font-bold">{translations.contactTitle}</h3>
        <p className="mt-2 text-sm leading-6 text-white/80">{translations.contactDescription}</p>
      </div>

      <div className="flex flex-col gap-3 p-5 sm:p-6">
        <a
          href={whatsappUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex min-h-12 items-center justify-center gap-2 rounded-2xl bg-success px-4 font-semibold text-white shadow-soft transition hover:bg-success-strong"
          aria-label={translations.chatWhatsapp}
        >
          <MessageCircle className="size-5" aria-hidden />
          <span>{translations.chatWhatsapp}</span>
        </a>
        <a
          href={`tel:+${contactInfo.phone}`}
          className="inline-flex min-h-12 items-center justify-center gap-2 rounded-2xl border border-line bg-white px-4 font-semibold text-brand transition hover:border-brand hover:bg-brand-50"
          aria-label={translations.callNow}
        >
          <Phone className="size-5" aria-hidden />
          <span>{translations.callNow}</span>
        </a>
        <a
          href={whatsappUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex min-h-12 items-center justify-center gap-2 rounded-2xl bg-brand px-4 font-semibold text-white shadow-cta transition hover:bg-brand-950"
          aria-label={translations.contactButton}
        >
          <span>{translations.contactButton}</span>
          <ArrowLeft className={isRTL ? "size-4" : "hh-forward size-4"} aria-hidden />
        </a>
      </div>
    </div>
  );
};

export default ContactCard;
