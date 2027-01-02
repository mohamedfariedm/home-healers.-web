import React from "react";
import Link from "next/link";
import Image from "next/image";
import CertificationSection from "./CertificationSection";
import { resolveAppLinks } from "@/lib/app-links";
import {
  Mail,
  MapPin,
  Phone,
  Facebook,
  Instagram,
  Linkedin,
  Youtube,
  X,
  Ghost,
} from "lucide-react";
import {
  buildWhatsAppUrl,
  formatWhatsAppNumber,
} from "@/lib/whatsapp";
import { plainText } from "@/lib/plain-text";

// Custom Icons for TikTok and Snapchat since they might not be in all Lucide versions or for specific styling
const TiktokIcon = ({
  size = 20,
  strokeWidth = 1.5,
  color = "currentColor",
}) => (
  <svg
    xmlns="http://www.w3.org/2000/svg"
    width={size}
    height={size}
    viewBox="0 0 24 24"
    fill="none"
    stroke={color}
    strokeWidth={strokeWidth}
    strokeLinecap="round"
    strokeLinejoin="round"
  >
    <path d="M9 12a4 4 0 1 0 4 4V4a5 5 0 0 0 5 5" />
  </svg>
);

interface Post {
  id: number;
  title: string;
  description?: string;
  section_id: number;
  active: number;
  created_at: string;
  updated_at: string;
}

interface Section {
  id: number;
  title: string;
  slug: string | null;
  page_id: number;
  Posts: Post[];
  active: number;
  priority: number;
  created_at: string;
  updated_at: string;
}

interface FooterProps {
  locale: string;
  section?: Section;
  settings?: any;
}

// Translation object
const translations = {
  ar: {
    contactTitle: "اذا كان لديك أي استفسار فلا تردد !",
    contactDescription: "قم بالتواصل معنا وسنرد عليك في أسرع وقت ممكن",
    whatsappButton: "التواصل عبر الواتساب",
    whatsappMessage: "مرحبا، لدي استفسار",
    brandRegistration: "العلامة التجارية Home Healers مسجل بمعروف برقم 217470",
    description:
      "تطبيق وموقع إلكتروني متخصص في تقديم خدمات العلاج الطبيعي والتأهيل الطبي للعملاء في منازلهم",
    quickLinks: "روابط سريعة",
    downloadApp: "حمل التطبيق",
    contactUs: "تواصل معنا",
    copyright: "© 2025 جميع الحقوق محفوظة | Home Healers",
    navigation: {
      home: "الرئيسية",
      about: "عن هوم هيليرز",
      services: "خدماتنا",
      categories: "تخصصاتنا",
      offers: "العروض",
      blog: "المدونة",
      contact: "تواصل معنا",
    },
    contact: {
      address: "الرياض - شارع الامير عبدالعزيز بن مساعد بن جلوي",
      email: "customer.service@home-healers.com",
      phone: "0551172232",
    },
    legal: {
      terms: "الشروط والاحكام",
      privacy: "السياسة الخصوصية",
    },
    appDownload: {
      text: "حمل التطبيق",
      googlePlay: "Google Play",
      appStore: "App Store",
    },
    partnersGosiIntro: "نحن فخورون بالتعاون مع",
  },
  en: {
    contactTitle: "If you have any questions, don't hesitate!",
    contactDescription:
      "Contact us and we will respond to you as soon as possible",
    whatsappButton: "Contact via WhatsApp",
    whatsappMessage: "Hello, I have a question",
    brandRegistration:
      "Home Healers brand is registered with Maroof number 217470",
    description:
      "An application and website specialized in providing physiotherapy and medical rehabilitation services to clients in their homes",
    quickLinks: "Quick Links",
    downloadApp: "Download App",
    contactUs: "Contact Us",
    copyright: "© 2025 All Rights Reserved | Home Healers",
    navigation: {
      home: "Home",
      about: "About Home Healers",
      services: "Our Services",
      categories: "Our Specialties",
      offers: "Offers",
      blog: "Blog",
      contact: "Contact Us",
    },
    contact: {
      address: "Riyadh - Prince Abdulaziz bin Musaed bin Jalawi Street",
      email: "customer.service@home-healers.com",
      phone: "0551172232",
    },
    legal: {
      terms: "Terms & Conditions",
      privacy: "Privacy Policy",
    },
    appDownload: {
      text: "Download App",
      googlePlay: "Google Play",
      appStore: "App Store",
    },
    partnersGosiIntro: "We are proud to cooperate with",
  },
};


function Footer({ locale = "ar", section, settings }: FooterProps) {
  const t =
    translations[locale as keyof typeof translations] || translations.ar;
  const isRTL = locale === "ar";
  // Extract dynamic content from settings
  const settingsData = settings?.data?.[0]?.setting;
  const socialMedia = settingsData?.social || {};
  const { ios: iosLink, android: androidLink } = resolveAppLinks(settings);
  const businessInfo = settingsData?.business_info || {};

  // Get business info with fallbacks
  const whatsappPhone =
    businessInfo.whatsapp || businessInfo.contact || "0118289771";
  const contactPhone = businessInfo.contact || "0118289771";
  const whatsappUrl = buildWhatsAppUrl(whatsappPhone);
  const businessEmail = businessInfo.email || t.contact.email;
  const businessAddress = businessInfo.address || t.contact.address;
  const knownNumber = businessInfo.known_number || "217470";
  const brandName = businessInfo.brand || "Home Healers";
  const commercialRegistration = businessInfo.commercial_registration || "";
  const healthLicense = businessInfo.health_license || "";

  // Format brand registration text dynamically - returns array for multi-line display
  const brandRegistrationText = (() => {
    if (locale === "ar") {
      return [
        `العلامة التجارية ${brandName} مسجل بمعروف برقم ${knownNumber}`,
        commercialRegistration && `سجل تجاري رقم: ${commercialRegistration}`,
        healthLicense && `ترخيص وزارة الصحة رقم: ${healthLicense}`,
      ].filter(Boolean) as string[];
    } else {
      return [
        `${brandName} brand is registered with Maroof number ${knownNumber}`,
        commercialRegistration &&
          `Commercial Registration: ${commercialRegistration}`,
        healthLicense && `Health Ministry License: ${healthLicense}`,
      ].filter(Boolean) as string[];
    }
  })();

  // Format copyright text dynamically
  const copyrightText =
    locale === "ar"
      ? `© 2025 جميع الحقوق محفوظة | ${brandName}`
      : `© 2025 All Rights Reserved | ${brandName}`;
  // Helper to get URL from social object or string
  const getSocialUrl = (social: any) => {
    if (typeof social === "string") return social;
    if (typeof social === "object" && social?.url) return social.url;
    return "";
  };

  // Helper to check if social should be shown
  const shouldShowSocial = (social: any) => {
    if (typeof social === "string") return true;
    if (typeof social === "object" && social?.show === false) return false;
    return true;
  };

  // Create dynamic social links from settings
  const dynamicSocialLinks = [
    {
      name: "X",
      key: "x",
      url: getSocialUrl(socialMedia.x),
      show: shouldShowSocial(socialMedia.x),
      icon: X, // Using X icon for X platform
      ariaLabel: { ar: "تابعنا على إكس", en: "Follow us on X" },
    },
    {
      name: "Facebook",
      key: "facebook",
      url: getSocialUrl(socialMedia.facebook),
      show: shouldShowSocial(socialMedia.facebook),
      icon: Facebook,
      ariaLabel: { ar: "تابعنا على فيسبوك", en: "Follow us on Facebook" },
    },
    {
      name: "Instagram",
      key: "instgram",
      url: getSocialUrl(socialMedia.instgram),
      show: shouldShowSocial(socialMedia.instgram),
      icon: Instagram,
      ariaLabel: { ar: "تابعنا على انستغرام", en: "Follow us on Instagram" },
    },
    {
      name: "LinkedIn",
      key: "linked_in",
      url: getSocialUrl(socialMedia.linked_in),
      show: shouldShowSocial(socialMedia.linked_in),
      icon: Linkedin,
      ariaLabel: { ar: "تابعنا على لينكد إن", en: "Follow us on LinkedIn" },
    },
    {
      name: "YouTube",
      key: "youtube",
      url: getSocialUrl(socialMedia.youtube),
      show: shouldShowSocial(socialMedia.youtube),
      icon: Youtube,
      ariaLabel: { ar: "تابعنا على يوتيوب", en: "Follow us on YouTube" },
    },
    {
      name: "TikTok",
      key: "tiktok",
      url: getSocialUrl(socialMedia.tiktok),
      show: shouldShowSocial(socialMedia.tiktok),
      icon: TiktokIcon,
      ariaLabel: { ar: "تابعنا على تيك توك", en: "Follow us on TikTok" },
    },
    {
      name: "Snapchat",
      key: "snapchat",
      url: getSocialUrl(socialMedia.snapchat),
      show: shouldShowSocial(socialMedia.snapchat),
      icon: Ghost,
      ariaLabel: { ar: "تابعنا على سناب شات", en: "Follow us on Snapchat" },
    },
  ].filter((item) => item.url && item.show);

  // Extract dynamic content from section data
  const contactTitle = plainText(section?.title, locale) || t.contactTitle;
  const contactDescription =
    plainText(section?.Posts?.[0]?.title, locale) || t.contactDescription;

  const prefix = locale === "ar" ? "" : "/en";
  const quickLinks = [
    { href: prefix || "/", text: t.navigation.home },
    { href: `${prefix}/about`, text: t.navigation.about },
    { href: `${prefix}/categories`, text: t.navigation.categories },
    { href: `${prefix}/offers`, text: t.navigation.offers },
    { href: `${prefix}/blog`, text: t.navigation.blog },
    { href: `${prefix}/contact`, text: t.navigation.contact },
  ];

  const headingClass = "text-body font-bold text-brand";
  const linkClass =
    "inline-flex items-center gap-2 rounded-lg text-body-sm text-ink-soft transition-colors hover:text-sky-700 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-sky/30";

  return (
    <>
      <footer className="mt-12 w-full sm:mt-16 lg:mt-20">
        <CertificationSection locale={locale} />

        {/* Contact call-to-action */}
        <section className="section-shell mb-10 sm:mb-14">
          <div className="relative isolate overflow-hidden rounded-4xl bg-brand-gradient px-6 py-8 text-white shadow-lift sm:px-10 sm:py-10 lg:px-14">
            <div aria-hidden className="pointer-events-none absolute -end-16 -top-20 -z-10 size-72 rounded-full bg-sky/30 blur-3xl" />
            <div aria-hidden className="pointer-events-none absolute -bottom-24 start-10 -z-10 size-72 rounded-full bg-white/10 blur-3xl" />
            <div className="flex flex-col items-start gap-6 lg:flex-row lg:items-center lg:justify-between">
              <div className="flex items-start gap-4 sm:gap-5">
                <div className="hidden size-16 shrink-0 rounded-2xl bg-white/95 bg-[url(/assets/images/layout/footer-contact-icon.svg)] bg-[length:70%] bg-center bg-no-repeat shadow-card sm:block" />
                <div className="flex flex-col gap-2">
                  <h2 className="text-heading text-white">{contactTitle}</h2>
                  <p className="max-w-xl text-body text-white/80">{contactDescription}</p>
                </div>
              </div>
              <div className="flex w-full flex-col gap-3 sm:w-auto sm:flex-row">
                <a
                  href={whatsappUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  data-gtm-event="whatsapp_click"
                  data-gtm-location="footer"
                  className="hh-btn h-14 bg-[#25D366] px-6 text-base text-white shadow-cta hover:bg-[#1ebe5d]"
                  aria-label={locale === "ar" ? "تواصل معنا عبر الواتساب" : "Contact us via WhatsApp"}
                >
                  <span className="size-5 bg-[url(/assets/images/layout/footer-whatsapp-icon.svg)] bg-contain bg-center bg-no-repeat" aria-hidden />
                  <span className="whitespace-nowrap">{t.whatsappButton}</span>
                </a>
                <a
                  href={`tel:+${formatWhatsAppNumber(contactPhone)}`}
                  data-gtm-event="phone_click"
                  data-gtm-location="footer_cta"
                  className="hh-btn h-14 border border-white/25 bg-white/10 px-6 text-base text-white backdrop-blur hover:bg-white/20"
                >
                  <Phone className="size-5" aria-hidden />
                  <span dir="ltr" className="whitespace-nowrap tabular-nums">{contactPhone}</span>
                </a>
              </div>
            </div>
          </div>
        </section>

        {/* Main footer */}
        <section className="w-full border-t border-line-soft bg-surface-subtle">
          <div className="section-shell grid grid-cols-1 gap-10 py-12 sm:grid-cols-2 lg:grid-cols-12 lg:gap-8 lg:py-16">
            {/* Brand */}
            <div className="flex flex-col gap-5 sm:col-span-2 lg:col-span-4">
              <div className="flex items-center gap-3" aria-hidden>
                <div className="h-[48px] w-[50px] bg-[url(/assets/images/layout/footer-logo-part1.svg)] bg-contain bg-no-repeat" />
                <div className="h-[58px] w-[46px] bg-[url(/assets/images/layout/footer-logo-part2.svg)] bg-contain bg-no-repeat" />
              </div>
              <p className="max-w-sm text-body-sm text-ink-soft">{t.description}</p>
              {dynamicSocialLinks.length > 0 ? (
                <div className="flex flex-wrap items-center gap-2">
                  {dynamicSocialLinks.map((social) => (
                    <a
                      key={social.name}
                      href={social.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      data-gtm-event="social_click"
                      data-gtm-location="footer"
                      data-gtm-label={social.name}
                      className="flex size-10 items-center justify-center rounded-xl bg-white text-brand shadow-xs ring-1 ring-line-soft transition hover:-translate-y-0.5 hover:bg-brand hover:text-white"
                      aria-label={social.ariaLabel[locale as keyof typeof social.ariaLabel]}
                    >
                      <social.icon size={18} strokeWidth={1.75} />
                    </a>
                  ))}
                </div>
              ) : null}
              <div className="flex flex-col gap-1 text-caption text-ink-muted">
                {brandRegistrationText.map((text, index) => (
                  <p key={index}>{text}</p>
                ))}
              </div>
            </div>

            {/* Quick links */}
            <nav className="flex flex-col gap-4 lg:col-span-2" aria-label={t.quickLinks}>
              <h3 className={headingClass}>{t.quickLinks}</h3>
              <ul className="flex flex-col gap-3">
                {quickLinks.map((link) => (
                  <li key={link.href}>
                    <Link href={link.href} data-gtm-event="nav_click" data-gtm-location="footer" data-gtm-label={link.text} className={linkClass}>
                      {link.text}
                    </Link>
                  </li>
                ))}
              </ul>
            </nav>

            {/* Contact */}
            <div className="flex flex-col gap-4 lg:col-span-3">
              <h3 className={headingClass}>{t.contactUs}</h3>
              <address className="flex flex-col gap-4 not-italic">
                <a
                  href={`https://www.google.com/maps/search/${encodeURIComponent(businessAddress)}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className={linkClass + " items-start"}
                  aria-label={locale === "ar" ? "موقعنا على الخريطة" : "Our location on map"}
                >
                  <MapPin className="mt-0.5 size-4 shrink-0 text-sky-700" aria-hidden />
                  <span className="max-w-[16rem]">{businessAddress}</span>
                </a>
                <a
                  href={`mailto:${businessEmail}`}
                  className={linkClass}
                  aria-label={locale === "ar" ? `راسلنا عبر البريد الإلكتروني ${businessEmail}` : `Email ${businessEmail}`}
                >
                  <Mail className="size-4 shrink-0 text-sky-700" aria-hidden />
                  <span className="break-all">{businessEmail}</span>
                </a>
                <a
                  href={`tel:+${formatWhatsAppNumber(contactPhone)}`}
                  data-gtm-event="phone_click"
                  data-gtm-location="footer_contact"
                  className={linkClass}
                  aria-label={locale === "ar" ? `اتصل بنا ${contactPhone}` : `Call ${contactPhone}`}
                >
                  <Phone className="size-4 shrink-0 text-sky-700" aria-hidden />
                  <span dir="ltr" className="tabular-nums">{contactPhone}</span>
                </a>
              </address>
            </div>

            {/* App download */}
            <div className="flex flex-col gap-4 lg:col-span-3">
              <h3 className={headingClass}>{t.downloadApp}</h3>
              <div className="flex flex-row flex-wrap gap-3 lg:flex-col">
                {[
                  { href: androidLink, label: t.appDownload.googlePlay, icon: "footer-google-play.svg" },
                  { href: iosLink, label: t.appDownload.appStore, icon: "footer-app-store.svg" },
                ].map((store) => (
                  <a
                    key={store.label}
                    href={store.href}
                    target="_blank"
                    rel="noopener noreferrer"
                    data-gtm-event="download_app_click"
                    data-gtm-location="footer"
                    data-gtm-label={store.label}
                    className="flex h-14 min-w-[10.5rem] items-center gap-3 rounded-2xl bg-brand px-4 text-white shadow-cta transition hover:-translate-y-0.5 hover:bg-brand-950"
                    aria-label={`${t.appDownload.text} ${store.label}`}
                  >
                    <span className="size-7 shrink-0 bg-contain bg-center bg-no-repeat" style={{ backgroundImage: `url(/assets/images/layout/${store.icon})` }} aria-hidden />
                    <span className="flex flex-col items-start leading-tight">
                      <span className="text-[11px] text-white/75">{t.appDownload.text}</span>
                      <span className="text-sm font-semibold">{store.label}</span>
                    </span>
                  </a>
                ))}
              </div>
            </div>
          </div>

          {/* Legal bar */}
          <div className="border-t border-line-soft">
            <div className="section-shell flex flex-col items-center justify-between gap-4 py-5 md:flex-row">
              <p className="text-caption text-ink-muted sm:text-body-sm">{copyrightText}</p>
              <div className="flex items-center gap-2" dir={isRTL ? "rtl" : "ltr"} aria-label={locale === "ar" ? "شركاء: التأمينات الاجتماعية" : "Partners: GOSI"}>
                <span className="text-caption text-ink-muted">{t.partnersGosiIntro}</span>
                <span className="relative h-8 w-[92px] shrink-0">
                  <Image
                    src="/assets/images/gosi.webp"
                    alt={locale === "ar" ? "شعار المؤسسة العامة للتأمينات الاجتماعية — برنامج تقدير" : "General Organization for Social Insurance (GOSI) — Taqdeer program logo"}
                    fill
                    className="object-contain"
                    sizes="92px"
                  />
                </span>
              </div>
              <nav className="flex items-center gap-5">
                <Link href={`${prefix}/terms`} data-gtm-event="nav_click" data-gtm-location="footer" data-gtm-label="terms" className={linkClass}>
                  {t.legal.terms}
                </Link>
                <Link href={`${prefix}/privacy`} data-gtm-event="nav_click" data-gtm-location="footer" data-gtm-label="privacy" className={linkClass}>
                  {t.legal.privacy}
                </Link>
              </nav>
            </div>
          </div>
        </section>
      </footer>
    </>
  );
}

export default Footer;
