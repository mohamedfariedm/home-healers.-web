"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { useTranslation } from "@/lib/i18n/client";
import {
  Star,
  Send,
  Stethoscope,
  Calendar,
  CheckCircle2,
  Sparkles,
  Heart,
} from "lucide-react";
import ClientAPI from "@/lib/api";
import { GTM_EVENTS, trackEvent } from "@/lib/gtm";

interface ReservationReviewFormProps {
  reservationId: string;
  locale: string;
}

export default function ReservationReviewForm({
  reservationId,
  locale,
}: ReservationReviewFormProps) {
  const { t } = useTranslation("review");
  const router = useRouter();

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isSubmitted, setIsSubmitted] = useState(false);
  const [formData, setFormData] = useState({
    doctor_rate: 0,
    doctor_comment: "",
    reservation_rate: 0,
    reservation_comment: "",
  });

  const [hoverRating, setHoverRating] = useState({
    doctor: 0,
    reservation: 0,
  });

  const handleStarClick = (
    type: "doctor_rate" | "reservation_rate",
    rating: number
  ) => {
    setFormData((prev) => ({ ...prev, [type]: rating }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    // Validation
    if (formData.doctor_rate === 0) {
      toast.error(t("validation.doctorRateRequired"));
      return;
    }
    if (formData.reservation_rate === 0) {
      toast.error(t("validation.reservationRateRequired"));
      return;
    }

    setIsSubmitting(true);

    try {
      const response = await ClientAPI.submitReservationReview(
        reservationId,
        formData,
        locale
      );

      if (response?.success || response?.data) {
        setIsSubmitted(true);
        trackEvent(GTM_EVENTS.REVIEW_SUBMIT, {
          reservation_id: reservationId,
          click_location: "reservation_review",
        });
        toast.success(t("messages.success"));
      } else {
        toast.error(t("messages.error"));
      }
    } catch (error) {
      console.error("Review submission error:", error);
      toast.error(t("messages.error"));
    } finally {
      setIsSubmitting(false);
    }
  };

  const renderStars = (
    type: "doctor_rate" | "reservation_rate",
    hoverKey: "doctor" | "reservation"
  ) => {
    const currentRating = formData[type];
    const currentHover = hoverRating[hoverKey];

    return (
      <div className="flex justify-center gap-1 sm:gap-2" dir="ltr">
        {[1, 2, 3, 4, 5].map((star) => {
          const isActive = star <= (currentHover || currentRating);
          return (
            <button
              key={star}
              type="button"
              onClick={() => handleStarClick(type, star)}
              onMouseEnter={() =>
                setHoverRating((prev) => ({ ...prev, [hoverKey]: star }))
              }
              onMouseLeave={() =>
                setHoverRating((prev) => ({ ...prev, [hoverKey]: 0 }))
              }
              className={`p-1.5 sm:p-2 rounded-full transition-all duration-200 transform hover:scale-110 ${
                isActive
                  ? "text-amber-400 bg-warning-soft"
                  : "text-ink-subtle hover:text-amber-300 hover:bg-warning-soft/50"
              }`}
            >
              <Star
                className={`w-7 h-7 sm:w-9 sm:h-9 transition-all ${
                  isActive ? "fill-amber-400" : ""
                }`}
              />
            </button>
          );
        })}
      </div>
    );
  };

  const getRatingLabel = (rating: number) => {
    if (rating === 0) return t("rating.notSelected");
    if (rating === 1) return t("rating.poor");
    if (rating === 2) return t("rating.fair");
    if (rating === 3) return t("rating.good");
    if (rating === 4) return t("rating.veryGood");
    return t("rating.excellent");
  };

  // Success state
  if (isSubmitted) {
    return (
      <div className="rounded-4xl border border-line-soft bg-white p-6 text-center shadow-card animate-fade-up sm:p-10">
        <div className="relative">
          <div className="w-24 h-24 bg-success ring-8 ring-success/15 rounded-full flex items-center justify-center mx-auto mb-6 shadow-card">
            <CheckCircle2 className="w-12 h-12 text-white" />
          </div>
          <Sparkles className="w-6 h-6 text-amber-400 absolute top-0 right-1/4 animate-pulse" />
          <Sparkles className="w-4 h-4 text-success absolute top-4 left-1/4 animate-pulse delay-100" />
        </div>
        <h2 className="text-2xl sm:text-3xl font-bold text-ink mb-3">
          {t("success.title")}
        </h2>
        <p className="text-ink-soft mb-8 max-w-md mx-auto leading-relaxed">
          {t("success.message")}
        </p>
        <div className="flex flex-col sm:flex-row gap-3 justify-center">
          <button
            onClick={() => router.push(`/${locale}`)}
            className="inline-flex min-h-12 items-center justify-center gap-2 rounded-2xl bg-brand px-8 font-semibold text-white shadow-cta transition hover:bg-brand-950 active:scale-[0.98]"
          >
            <Heart className="w-5 h-5" />
            {t("success.backToHome")}
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="overflow-hidden rounded-4xl border border-line-soft bg-white shadow-card">
      {/* Header */}
      <div className="bg-brand-gradient p-6 sm:p-8 text-center text-white relative overflow-hidden">
        <div className="absolute inset-0 opacity-30 bg-[radial-gradient(circle,_rgba(255,255,255,0.15)_1px,_transparent_1px)] bg-[length:20px_20px]" />
        <div className="relative">
          <div className="w-16 h-16 sm:w-20 sm:h-20 bg-white/20 backdrop-blur-sm rounded-full flex items-center justify-center mx-auto mb-4">
            <Sparkles className="w-8 h-8 sm:w-10 sm:h-10 text-white" />
          </div>
          <h1 className="text-2xl sm:text-3xl font-bold mb-2">
            {t("title")}
          </h1>
          <p className="text-white/90 text-sm sm:text-base max-w-md mx-auto">
            {t("subtitle")}
          </p>
          <div className="mt-4 inline-flex items-center gap-2 bg-white/20 backdrop-blur-sm rounded-full px-4 py-1.5 text-sm">
            <Calendar className="w-4 h-4" />
            {t("reservationId")}: #{reservationId}
          </div>
        </div>
      </div>

      {/* Form */}
      <form onSubmit={handleSubmit} className="p-5 sm:p-8 space-y-6">
        {/* Doctor Rating Section */}
        <div className="bg-sky-50 p-5 sm:p-6 rounded-3xl border border-sky-100">
          <div className="flex items-center justify-center gap-3 mb-4">
            <div className="w-10 h-10 sm:w-12 sm:h-12 bg-sky rounded-full flex items-center justify-center">
              <Stethoscope className="w-5 h-5 sm:w-6 sm:h-6 text-white" />
            </div>
            <h2 className="text-lg sm:text-xl font-bold text-ink">
              {t("doctor.title")}
            </h2>
          </div>

          <p className="text-ink-soft text-center text-sm mb-4">
            {t("doctor.subtitle")}
          </p>

          {renderStars("doctor_rate", "doctor")}

          <p
            className={`text-center mt-3 font-medium transition-all ${
              formData.doctor_rate > 0 ? "text-amber-500" : "text-ink-subtle"
            }`}
          >
            {getRatingLabel(formData.doctor_rate)}
          </p>

          <div className="mt-4">
            <label className="block text-sm font-semibold text-ink-soft mb-2">
              {t("doctor.commentLabel")}
            </label>
            <textarea
              value={formData.doctor_comment}
              onChange={(e) =>
                setFormData((prev) => ({
                  ...prev,
                  doctor_comment: e.target.value,
                }))
              }
              placeholder={t("doctor.commentPlaceholder")}
              rows={3}
              className="w-full min-h-12 px-4 py-3 border border-line rounded-2xl bg-white text-start focus:outline-none focus:ring-4 focus:ring-sky/20 focus:border-sky placeholder:text-ink-subtle transition-all resize-none"
            />
          </div>
        </div>

        {/* Reservation Rating Section */}
        <div className="bg-brand-50 p-5 sm:p-6 rounded-3xl border border-brand-100">
          <div className="flex items-center justify-center gap-3 mb-4">
            <div className="w-10 h-10 sm:w-12 sm:h-12 bg-brand rounded-full flex items-center justify-center">
              <Calendar className="w-5 h-5 sm:w-6 sm:h-6 text-white" />
            </div>
            <h2 className="text-lg sm:text-xl font-bold text-ink">
              {t("reservation.title")}
            </h2>
          </div>

          <p className="text-ink-soft text-center text-sm mb-4">
            {t("reservation.subtitle")}
          </p>

          {renderStars("reservation_rate", "reservation")}

          <p
            className={`text-center mt-3 font-medium transition-all ${
              formData.reservation_rate > 0 ? "text-amber-500" : "text-ink-subtle"
            }`}
          >
            {getRatingLabel(formData.reservation_rate)}
          </p>

          <div className="mt-4">
            <label className="block text-sm font-semibold text-ink-soft mb-2">
              {t("reservation.commentLabel")}
            </label>
            <textarea
              value={formData.reservation_comment}
              onChange={(e) =>
                setFormData((prev) => ({
                  ...prev,
                  reservation_comment: e.target.value,
                }))
              }
              placeholder={t("reservation.commentPlaceholder")}
              rows={3}
              className="w-full min-h-12 px-4 py-3 border border-line rounded-2xl bg-white text-start focus:outline-none focus:ring-4 focus:ring-sky/20 focus:border-sky placeholder:text-ink-subtle transition-all resize-none"
            />
          </div>
        </div>

        {/* Submit Button */}
        <button
          type="submit"
          disabled={isSubmitting}
          data-gtm-event="review_submit"
          data-gtm-location="reservation_review"
          className="w-full h-14 bg-brand text-white rounded-2xl font-bold text-lg hover:bg-brand-950 active:scale-[0.99] disabled:opacity-60 disabled:cursor-not-allowed transition shadow-cta flex items-center justify-center gap-3"
        >
          {isSubmitting ? (
            <>
              <svg
                className="animate-spin h-6 w-6"
                xmlns="http://www.w3.org/2000/svg"
                fill="none"
                viewBox="0 0 24 24"
              >
                <circle
                  className="opacity-25"
                  cx="12"
                  cy="12"
                  r="10"
                  stroke="currentColor"
                  strokeWidth="4"
                ></circle>
                <path
                  className="opacity-75"
                  fill="currentColor"
                  d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"
                ></path>
              </svg>
              {t("submitting")}
            </>
          ) : (
            <>
              <Send className="w-6 h-6" />
              {t("submit")}
            </>
          )}
        </button>

        {/* Footer note */}
        <p className="text-center text-ink-muted text-sm">
          {t("footer.note")}
        </p>
      </form>
    </div>
  );
}
