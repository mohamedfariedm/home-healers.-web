"use client";

import { MessagesSquare, Phone } from "lucide-react";
import { WhatsAppIcon as FaWhatsapp } from "@/components/icons";
import Link from "next/link";
import { usePathname } from "next/navigation";
import SupportChatProvider, { useSupportChatContext } from "@/components/SupportChat/SupportChatProvider";
import { buildWhatsAppUrl, formatWhatsAppNumber } from "@/lib/whatsapp";
import { GTM_EVENTS } from "@/lib/gtm";

interface FloatingContactProps {
  settings?: any;
  locale?: string;
}

/** Booking sticky step nav sits at bottom; lift FABs so they don't cover Next/Back. */
function isBookingRoute(pathname: string | null): boolean {
  if (!pathname) return false;
  return (
    /\/booking(\/|$)/.test(pathname) ||
    /\/offers\/[^/]+\/book(\/|$)/.test(pathname)
  );
}

const labels = {
  ar: {
    whatsapp: "واتساب",
    phone: "اتصال",
    chat: "محادثة مباشرة",
  },
  en: {
    whatsapp: "WhatsApp",
    phone: "Call",
    chat: "Live chat",
  },
};

export default function FloatingContact(props: FloatingContactProps) {
  return (
    <SupportChatProvider locale={props.locale ?? "ar"}>
      <FloatingContactButtons {...props} />
    </SupportChatProvider>
  );
}

function FloatingContactButtons({
  settings,
  locale = "ar",
}: FloatingContactProps) {
  const { chat } = useSupportChatContext();
  const pathname = usePathname();
  const onBooking = isBookingRoute(pathname);
  const isArabic = locale === "ar" || locale.startsWith("ar");
  const t = labels[isArabic ? "ar" : "en"];

  const settingsData = settings?.data?.[0]?.setting;
  const businessInfo = settingsData?.business_info || {};

  const whatsappPhone =
    businessInfo.whatsapp || businessInfo.contact || "0118289771";
  const contactPhone = businessInfo.contact || "0118289771";
  const phoneNumber = formatWhatsAppNumber(contactPhone);
  const whatsappUrl = buildWhatsAppUrl(whatsappPhone);

  const btnClass =
    "relative flex h-11 w-11 sm:h-12 sm:w-12 items-center justify-center rounded-full text-white shadow-lg transition-transform hover:scale-105";
  const iconClass = "h-5 w-5";

  const actions = [
    {
      id: "whatsapp",
      label: t.whatsapp,
      href: whatsappUrl,
      external: true,
      gtmEvent: GTM_EVENTS.WHATSAPP_CLICK,
      className: "bg-[#25D366] hover:bg-[#1ebe5d]",
      icon: <FaWhatsapp className="h-6 w-6" aria-hidden />,
    },
    {
      id: "chat",
      label: t.chat,
      onClick: () => chat.setOpen(true),
      badge: chat.unreadBadge,
      gtmEvent: GTM_EVENTS.LIVE_CHAT_CLICK,
      className: "bg-[#2f6fd6] hover:bg-[#143087]",
      icon: <MessagesSquare className={iconClass} aria-hidden />,
    },
    {
      id: "phone",
      label: t.phone,
      href: `tel:${phoneNumber}`,
      gtmEvent: GTM_EVENTS.PHONE_CLICK,
      className: "bg-blue-500 hover:bg-blue-600",
      icon: <Phone className={iconClass} aria-hidden />,
    },
  ];

  return (
    <div
      className={`fixed end-2 z-[60] flex-col items-center gap-2 sm:end-4 sm:gap-3 ${
        /* Full-screen chat on phones: hide the stack while it is open. */
        chat.open ? "hidden sm:flex" : "flex"
      } ${
        /* Booking sticky nav is taller on very narrow viewports; keep FABs clear of Next/Back. */
        onBooking ? "bottom-36 sm:bottom-32" : "bottom-[10%]"
      }`}
    >
      {actions.map((action) => (
        <div key={action.id} className="group/action relative shrink-0">
          <span
            className="pointer-events-none absolute top-1/2 end-full me-2 -translate-y-1/2 whitespace-nowrap rounded-lg bg-white px-2.5 py-1 text-xs font-medium text-gray-700 opacity-0 shadow-md transition-opacity duration-200 group-hover/action:opacity-100 group-focus-within/action:opacity-100 sm:me-3"
          >
            {action.label}
          </span>

          {action.href ? (
            <Link
              href={action.href}
              target={action.external ? "_blank" : undefined}
              rel={action.external ? "noopener noreferrer" : undefined}
              aria-label={action.label}
              data-gtm-event={action.gtmEvent}
              data-gtm-location="floating_contact"
              className={`${btnClass} ${action.className}`}
            >
              {action.icon}
            </Link>
          ) : (
            <button
              type="button"
              onClick={action.onClick}
              aria-label={
                "badge" in action && typeof action.badge === "number" && action.badge > 0
                  ? `${action.label} (${action.badge})`
                  : action.label
              }
              data-gtm-event={action.gtmEvent}
              data-gtm-location="floating_contact"
              className={`${btnClass} ${action.className}`}
            >
              {action.icon}
              {"badge" in action && typeof action.badge === "number" && action.badge > 0 && (
                <span
                  className="absolute -end-1 -top-1 flex h-5 min-w-[1.25rem] items-center justify-center rounded-full bg-red-600 px-1 text-[11px] font-bold leading-none text-white ring-2 ring-white"
                  aria-hidden
                >
                  {action.badge > 9 ? "9+" : action.badge}
                </span>
              )}
            </button>
          )}
        </div>
      ))}
    </div>
  );
}
