"use client";
import {
  CheckCircle,
  Calendar,
  User,
  MapPin,
  CreditCard,
  Download,
  Home,
} from "lucide-react";
import { useTranslation } from "@/lib/i18n/client";
import type { BookingData } from "@/types/booking";
import { resolveBookingSpecialtyLabel } from "@/lib/resolve-booking-specialty";
import { toast } from "sonner";
interface Step6Props {
  bookingData: BookingData;
  reservationId?: number | null;
}

export default function Step6Confirmation({ bookingData, reservationId }: Step6Props) {
  const { t, i18n } = useTranslation("booking");
  const locale = i18n.language?.startsWith("en") ? "en" : "ar";
  const specialtyLabel = resolveBookingSpecialtyLabel(
    bookingData,
    locale,
    t("step5.notSpecified"),
  );
  const isCashPending =
    bookingData.paymentStatus === "cash_pending" ||
    (bookingData.paymentMethod === "cash" && bookingData.paymentStatus !== "paid");

  const paymentMethodLabel =
    bookingData.paymentMethod === "cash"
      ? t("step5.cash")
      : bookingData.paymentMethod === "telr"
      ? t("step5.telrPayment")
      : bookingData.paymentMethod === "wallet"
      ? t("step5.wallet")
      : t("step5.notSpecified");
  const handleDownloadReceipt = async () => {
    if (!bookingData?.pricing) return;
    try {
      const { buildReceiptBlob } = await import("./receipt-pdf");
      const blob = await buildReceiptBlob({ bookingData, reservationId });
      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      link.download = `HomeHealers_Receipt_HH-${reservationId || Date.now()}.pdf`;
      document.body.appendChild(link);
      link.click();
      link.remove();
      URL.revokeObjectURL(url);
    } catch (error) {
      console.error("Error generating PDF:", error);
      toast.error(t("step6.pdfError"));
    }
  };

  const handleGoHome = () => {
    localStorage.removeItem("bookingData");
    window.location.href = "/";
  };

  return (
    <div className="max-w-4xl mx-auto space-y-8" data-tour="tour-confirmation">
      {/* Success Header */}
      <div className="text-center py-12">
        <div className="w-24 h-24 bg-green-100 rounded-full flex items-center justify-center mx-auto mb-6">
          <CheckCircle className="w-12 h-12 text-green-600" />
        </div>
        <h2 className="text-3xl font-bold text-green-800 mb-4">
          {t("step6.successTitle")}
        </h2>
        <p className="text-lg text-gray-600 mb-6">
          {t("step6.successMessage")}
        </p>
        <div className="inline-flex items-center gap-2 px-6 py-3 bg-green-50 border border-green-200 rounded-lg">
          <span className="text-green-800 font-medium">{t("step6.reservationNumber")}:</span>
          <span className="text-green-600 font-bold">HH-{reservationId || Date.now()}</span>
        </div>
      </div>

      {/* Booking Details */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        {/* Patient & Doctor Info */}
        <div className="bg-white rounded-2xl shadow-md p-6">
          <h2 className="text-xl font-bold mb-6 flex items-center gap-2">
            <User className="w-6 h-6 text-[#62a0f6]" />
            {t("step6.bookingDetails")}
          </h2>
          <div className="space-y-4">
            <div className="flex justify-between items-center p-3 bg-gray-50 rounded-lg">
              <span className="font-medium">
                {bookingData.selectedPatients?.map((p) => p.name).join(", ") || t("step5.notSpecified")}
              </span>
              <span className="text-gray-600">{t("step5.patientName")}</span>
            </div>
            <div className="flex justify-between items-center p-3 bg-gray-50 rounded-lg">
              <span className="font-medium">{specialtyLabel}</span>
              <span className="text-gray-600">{t("step6.specialty")}</span>
            </div>
            <div className="flex justify-between items-center p-3 bg-gray-50 rounded-lg">
              <span className="font-medium">
                {bookingData.healthInfo.painLocation || t("step5.notSpecified")}
              </span>
              <span className="text-gray-600">{t("step5.healthIssue")}</span>
            </div>
            {bookingData.selectedPackage && (
              <div className="flex justify-between items-center p-3 bg-blue-50 rounded-lg">
                <span className="font-medium text-blue-800">
                  {bookingData.selectedPackage.name || t("step5.notSpecified")}
                </span>
                <span className="text-blue-600">{t("step5.selectedPackage")}</span>
              </div>
            )}
          </div>
        </div>

        {/* Location & Schedule */}
        <div className="bg-white rounded-2xl shadow-md p-6">
          <h2 className="text-xl font-bold mb-6 flex items-center gap-2">
            <MapPin className="w-6 h-6 text-[#62a0f6]" />
            {t("step6.locationAndSchedule")}
          </h2>
          <div className="space-y-4">
            <div className="p-3 bg-gray-50 rounded-lg">
              <h3 className="font-medium text-gray-600 mb-1">{t("step5.visitLocation")}</h3>
              <p className="font-medium">
                {bookingData.selectedLocation?.title || t("step5.notSpecified")}
              </p>
              <p className="text-sm text-gray-600">
                {bookingData.selectedLocation?.address || t("step5.notSpecified")}
              </p>
            </div>
            <div className="p-3 bg-gray-50 rounded-lg">
              <h3 className="font-medium text-gray-600 mb-2">
                {t("step6.bookedAppointments")}
              </h3>
              <div className="space-y-2">
                {bookingData.selectedDates.map((dateTime, index) => (
                  <div key={index} className="flex items-center gap-2 text-sm">
                    <Calendar className="w-4 h-4 text-gray-500" />
                    <span>{dateTime.date}</span>
                    <span>-</span>
                    <span>{dateTime.time}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>

        {/* Payment Summary */}
        <div className="bg-white rounded-2xl shadow-md p-6">
          <h2 className="text-xl font-bold mb-6 flex items-center gap-2">
            <CreditCard className="w-6 h-6 text-[#62a0f6]" />
            {t("step6.paymentSummary")}
          </h2>
          <div className="space-y-3 p-4 bg-[#eff6fe] rounded-lg">
            <div className="flex justify-between">
              <span className="font-medium">
                {bookingData.pricing.subTotal} {t("step5.currency")}
              </span>
              <span className="text-gray-600">{t("step5.baseAmount")}</span>
            </div>
            {bookingData.pricing.tax > 0 && (
              <div className="flex justify-between">
                <span className="font-medium">
                  {bookingData.pricing.tax} {t("step5.currency")}
                </span>
                <span className="text-gray-600">{t("step5.nationalityTax")}</span>
              </div>
            )}
            {bookingData.pricing.fees > 0 && (
              <div className="flex justify-between">
                <span className="font-medium">
                  {bookingData.pricing.fees} {t("step5.currency")}
                </span>
                <span className="text-gray-600">{t("step5.providerFees")}</span>
              </div>
            )}
            {(bookingData.pricing.couponDiscount ?? 0) > 0 && (
              <div className="flex justify-between text-green-600">
                <span className="font-medium">
                  -{bookingData.pricing.couponDiscount} {t("step5.currency")}
                </span>
                <span>{t("step5.couponDiscount")}</span>
              </div>
            )}
            {bookingData.pricing.discount > 0 && (
              <div className="flex justify-between text-green-600">
                <span className="font-medium">
                  -{bookingData.pricing.discount} {t("step5.currency")}
                </span>
                <span>{t("step5.discount")}</span>
              </div>
            )}
            <div className="border-t border-gray-300 pt-3">
              <div className="flex justify-between text-lg font-bold">
                <span className="text-[#62a0f6]">
                  {bookingData.pricing.total} {t("step5.currency")}
                </span>
                <span>{t("step5.totalAmount")}</span>
              </div>
            </div>
          </div>
          <div className="mt-4 p-3 bg-green-50 border border-green-200 rounded-lg">
            <p className="text-green-800 text-sm">
              {isCashPending ? (
                <>💵 {t("step6.cashPendingMessage")}</>
              ) : (
                <>
                  ✅ {t("step6.paymentSuccess")} {t("step6.via")}{" "}
                  {paymentMethodLabel}
                </>
              )}
            </p>
          </div>
        </div>

        {/* Next Steps */}
        <div className="bg-white rounded-2xl shadow-md p-6">
          <h2 className="text-xl font-bold mb-6">{t("step6.nextSteps")}</h2>
          <div className="space-y-4">
            <div className="flex items-start gap-3 p-3 bg-blue-50 rounded-lg">
              <div className="w-6 h-6 bg-blue-600 text-white rounded-full flex items-center justify-center text-sm font-bold">
                1
              </div>
              <div>
                <h3 className="font-medium">{t("step6.confirmAppointment")}</h3>
                <p className="text-sm text-gray-600">
                  {t("step6.confirmAppointmentDesc")}
                </p>
              </div>
            </div>
            <div className="flex items-start gap-3 p-3 bg-blue-50 rounded-lg">
              <div className="w-6 h-6 bg-blue-600 text-white rounded-full flex items-center justify-center text-sm font-bold">
                2
              </div>
              <div>
                <h3 className="font-medium">{t("step6.prepareVisit")}</h3>
                <p className="text-sm text-gray-600">
                  {t("step6.prepareVisitDesc")}
                </p>
              </div>
            </div>
            <div className="flex items-start gap-3 p-3 bg-blue-50 rounded-lg">
              <div className="w-6 h-6 bg-blue-600 text-white rounded-full flex items-center justify-center text-sm font-bold">
                3
              </div>
              <div>
                <h3 className="font-medium">{t("step6.visitDay")}</h3>
                <p className="text-sm text-gray-600">
                  {t("step6.visitDayDesc")}
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Action Buttons */}
      <div className="flex flex-col sm:flex-row gap-4 justify-center">
        <button
          type="button"
          onClick={handleDownloadReceipt}
          data-gtm-event="receipt_download"
          data-gtm-location="booking_confirmation"
          className="flex items-center justify-center gap-2 px-8 py-3 border border-[#62a0f6] text-[#62a0f6] rounded-lg hover:bg-[#eff6fe] transition-colors"
        >
          <Download className="w-5 h-5" />
          {t("step6.downloadReceipt")}
        </button>
        <button
          type="button"
          onClick={handleGoHome}
          data-gtm-event="go_home_click"
          data-gtm-location="booking_confirmation"
          className="flex items-center justify-center gap-2 px-8 py-3 bg-[#143087] text-white rounded-lg hover:bg-[#0f2470] transition-colors"
        >
          <Home className="w-5 h-5" />
          {t("step6.goHome")}
        </button>
      </div>

      {/* Contact Info */}
      {/* <div className="text-center p-6 bg-gray-50 rounded-lg">
        <h3 className="font-bold mb-2">{t("step6.needHelp")}</h3>
        <p className="text-gray-600 mb-4">
          {t("step6.customerService")}
        </p>
        <div className="flex flex-col sm:flex-row gap-4 justify-center">
          <a
            href="tel:+966500000000"
            className="text-[#62a0f6] hover:underline"
          >
            📞 +966 50 000 0000
          </a>
          <a
            href="mailto:support@homehealers.com"
            className="text-[#62a0f6] hover:underline"
          >
            ✉️ support@homehealers.com
          </a>
        </div>
      </div> */}
    </div>
  );
}
