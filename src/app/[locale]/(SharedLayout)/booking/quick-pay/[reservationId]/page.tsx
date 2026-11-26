import QuickBookingPayClient from "@/components/booking/QuickBookingPayClient";
import { createNoIndexMetadata } from "@/lib/seo";

export const dynamic = "force-dynamic";

type PageProps = {
  params: Promise<{ locale: string; reservationId: string }>;
};

export async function generateMetadata({ params }: PageProps) {
  const { locale } = await params;
  return createNoIndexMetadata(locale, "/booking/quick-pay", {
    title:
      locale === "ar"
        ? "إتمام الدفع | حجز سريع | هوم هيلرز"
        : "Complete payment | Quick booking | Home Healers",
    description:
      locale === "ar"
        ? "أكمل دفع الحجز السريع"
        : "Complete your quick booking payment",
  });
}

export default async function QuickBookingPayPage({ params }: PageProps) {
  const { locale, reservationId: rawId } = await params;
  const reservationId = Number(rawId);

  if (!Number.isFinite(reservationId) || reservationId <= 0) {
    return (
      <div className="mx-auto max-w-lg px-4 py-16 text-center text-[#4a5568]">
        {locale === "ar" ? "رقم الحجز غير صالح" : "Invalid reservation id"}
      </div>
    );
  }

  return (
    <div className="w-full overflow-x-hidden bg-[linear-gradient(180deg,#e8f6f7_0%,#f7f9fc_220px,#f7f9fc_100%)]">
      <QuickBookingPayClient locale={locale} reservationId={reservationId} />
    </div>
  );
}
