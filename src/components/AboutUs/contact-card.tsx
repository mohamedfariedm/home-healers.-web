import React from "react";
import { MessageCircle, Phone, ArrowLeft, ArrowRight, Headphones } from 'lucide-react';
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
    image: "/assets/images/shared/contact/contact-card.svg"
  }
}) => {
  const isRTL = locale === "ar";
  const whatsappUrl = buildWhatsAppUrl(contactInfo.phone);
  const ArrowIcon = isRTL ? ArrowLeft : ArrowRight;

  return (
    <div className="relative w-full max-w-md mx-auto reveal transition-transform duration-300 hover:scale-[1.03]">
      {/* Background Card */}
      <div className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-[#f8faff] via-[#e8eaf3] to-[#dde4f0] p-5 shadow-lg sm:p-8">
        {/* Decorative Elements */}
        <div className="absolute top-0 right-0 h-24 w-24 -translate-y-10 translate-x-10 rounded-full bg-[#62a0f6] opacity-5 sm:h-32 sm:w-32 sm:-translate-y-16 sm:translate-x-16" />
        <div className="absolute bottom-0 left-0 h-20 w-20 -translate-x-8 translate-y-8 rounded-full bg-[#143087] opacity-5 sm:h-24 sm:w-24 sm:-translate-x-12 sm:translate-y-12" />
        
        <div className="relative z-10 flex flex-col items-center space-y-5 text-center sm:space-y-6">
          {/* Support Icon/Image */}
          <div className="relative">
            <div className="relative mx-auto h-24 w-24 sm:h-32 sm:w-32">
              {contactInfo.image ? (
                <div
                  className="w-full h-full bg-cover bg-center bg-no-repeat rounded-2xl shadow-lg"
                  style={{ backgroundImage: `url(${contactInfo.image})` }}
                />
              ) : (
                <div className="w-full h-full bg-gradient-to-br from-[#62a0f6] to-[#4f8ae8] rounded-2xl flex items-center justify-center shadow-lg">
                  <Headphones className="h-12 w-12 text-white sm:h-16 sm:w-16" />
                </div>
              )}
            </div>
            
            {/* Floating Badge */}
            <div className="absolute -top-2 -right-2 flex h-7 w-7 items-center justify-center rounded-full bg-green-500 shadow-lg sm:h-8 sm:w-8">
              <div className="w-3 h-3 bg-white rounded-full" />
            </div>
          </div>

          {/* Content */}
          <div className="space-y-4">
            <h3 className="text-xl font-bold text-[#1e1e1e] sm:text-2xl">
              {translations.contactTitle}
            </h3>
            <p className="text-[#4a5568] leading-relaxed max-w-sm">
              {translations.contactDescription}
            </p>
          </div>

          {/* Action Buttons */}
          <div className="flex flex-col sm:flex-row gap-3 w-full">
            {/* WhatsApp Button */}
            <a href={whatsappUrl} target="_blank" rel="noopener noreferrer" className="flex flex-1 items-center justify-center gap-3 rounded-xl bg-[#25D366] px-4 py-3 font-semibold text-white shadow-lg transition-colors duration-300 hover:bg-[#20b358] sm:px-6 sm:py-4 transition-transform duration-300 hover:scale-[1.03]" aria-label={translations.chatWhatsapp}>
              <MessageCircle className="w-5 h-5" />
              <span>{translations.chatWhatsapp}</span>
            </a>

            {/* Call Button */}
            <a href={`tel:+${contactInfo.phone}`} className="flex flex-1 items-center justify-center gap-3 rounded-xl bg-[#143087] px-4 py-3 font-semibold text-white shadow-lg transition-colors duration-300 hover:bg-[#1a3ca7] sm:px-6 sm:py-4 transition-transform duration-300 hover:scale-[1.03]" aria-label={translations.callNow}>
              <Phone className="w-5 h-5" />
              <span>{translations.callNow}</span>
            </a>
          </div>

          {/* Main Contact Button */}
          <a href={whatsappUrl} target="_blank" rel="noopener noreferrer" className="flex w-full items-center justify-center gap-3 rounded-xl bg-gradient-to-r from-[#143087] to-[#1a3ca7] px-6 py-3 text-base font-bold text-white shadow-xl sm:px-8 sm:py-4 sm:text-lg transition-transform duration-300 hover:scale-[1.03]" aria-label={translations.contactButton}>
            <span>{translations.contactButton}</span>
            <ArrowIcon className="w-5 h-5" />
          </a>
        </div>
      </div>
    </div>
  );
};

export default ContactCard;
