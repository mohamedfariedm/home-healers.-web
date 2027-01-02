import ScrollCarousel from "@/components/ScrollCarousel";
import { Star } from "lucide-react";
import { getTranslations } from "@/lib/i18n";
import { SectionHeader } from "@/components/Shared/Section";

interface Review {
  id: number;
  reservation_id: number;
  client_id: number;
  doctor_id: number;
  doctor_rate: number | null;
  doctor_comment: string | null;
  reservation_rate: number | null;
  reservation_comment: string | null;
  status: boolean;
  client: {
    id: number;
    name: string;
  };
  doctor: {
    id: number;
    name: string;
  };
  reservation: {
    id: number;
    status: number;
  };
  created_at: string;
  updated_at: string;
}

interface ReservationReviewsSectionProps {
  reviews: Review[];
  locale: string;
}

async function ReservationReviewsSection({
  reviews,
  locale,
}: ReservationReviewsSectionProps) {
  const { t } = await getTranslations(locale, ["homepage"]);

  // Filter reviews that have at least one rating or comment
  const validReviews =
    reviews?.filter(
      (review) =>
        review.doctor_rate ||
        review.doctor_comment ||
        review.reservation_rate ||
        review.reservation_comment
    ) || [];

  if (!validReviews || validReviews.length === 0) {
    return null;
  }

  const renderStars = (rating: number | null) => {
    if (!rating) return null;
    return (
      <div className="flex gap-1 justify-center items-center" dir="ltr">
        {[1, 2, 3, 4, 5].map((star) => (
          <Star
            key={star}
            className={`w-4 h-4 ${
              star <= rating ? "text-amber-400 fill-amber-400" : "text-line-strong"
            }`}
          />
        ))}
      </div>
    );
  };

  const getReviewText = (review: Review) => {
    // Prioritize doctor comment, then reservation comment
    if (review.doctor_comment) {
      return review.doctor_comment;
    }
    if (review.reservation_comment) {
      return review.reservation_comment;
    }
    return "";
  };

  const getReviewRating = (review: Review) => {
    // Use doctor rating if available, otherwise reservation rating
    return review.doctor_rate || review.reservation_rate || 0;
  };

  return (
    <section className="section-shell section-y relative z-[5] flex flex-col items-center">
      <SectionHeader
        className="reveal"
        eyebrow={locale === "ar" ? "تقييمات موثّقة" : "Verified reviews"}
        title={t("reservationReviews.title")}
        description={t("reservationReviews.description")}
      />

      {/* Swiper */}
      <ScrollCarousel perView="[--spv:1] md:[--spv:2] lg:[--spv:3]" label={t("reservationReviews.title")}>
        {validReviews.map((review) => {
          const reviewText = getReviewText(review);
          const reviewRating = getReviewRating(review);

          return (
            <div key={review.id}>
              <div className="relative bg-white shadow-card rounded-3xl overflow-hidden w-[300px] h-[420px] flex flex-col mx-auto border border-line-soft hover:shadow-card-hover transition-shadow duration-300">
                {/* Header with Avatar */}
                <div className="relative w-full h-[120px] bg-gradient-to-br from-sky-600 to-brand flex flex-col items-center justify-center pt-6">
                  <div className="w-20 h-20 rounded-full bg-white flex items-center justify-center mb-3 shadow-card">
                    <span className="text-primary font-bold text-2xl">
                      {review.client?.name?.charAt(0)?.toUpperCase() || "C"}
                    </span>
                  </div>
                  <h3 className="text-white font-semibold text-lg">
                    {review.client?.name || t("reservationReviews.anonymous")}
                  </h3>
                  {review.doctor?.name && (
                    <p className="text-white/80 text-sm mt-1">
                      {locale === "ar" ? "مع" : "With"} {review.doctor.name}
                    </p>
                  )}
                </div>

                {/* Content */}
                <div className="p-5 flex flex-col justify-between flex-1">
                  <div className="flex-1">
                    {/* Rating Stars */}
                    {reviewRating > 0 && (
                      <div className="flex justify-center mb-4">
                        {renderStars(reviewRating)}
                      </div>
                    )}

                    {/* Review Text */}
                    {reviewText && (
                      <p className="text-ink-soft text-sm leading-relaxed line-clamp-6 text-center">
                        &ldquo;{reviewText}&rdquo;
                      </p>
                    )}

                    {/* Doctor Info */}
                    {review.doctor?.name && (
                      <div className="mt-4 pt-4 border-t border-line-soft">
                        <div className="flex items-center justify-center gap-2">
                          <div className="w-8 h-8 rounded-full bg-primary/10 flex items-center justify-center">
                            <svg
                              className="w-4 h-4 text-primary"
                              fill="none"
                              stroke="currentColor"
                              viewBox="0 0 24 24"
                            >
                              <path
                                strokeLinecap="round"
                                strokeLinejoin="round"
                                strokeWidth={2}
                                d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z"
                              />
                            </svg>
                          </div>
                          <span className="text-ink-soft text-sm font-medium">
                            {review.doctor.name}
                          </span>
                        </div>
                      </div>
                    )}
                  </div>

                  {/* Footer */}
                  <div className="mt-4 pt-4 border-t border-line-soft">
                    <div className="flex items-center justify-between text-xs text-ink-muted">
                      <span>
                        {locale === "ar" ? "الحجز" : "Reservation"} #
                        {review.reservation_id}
                      </span>
                      <span>
                        {new Date(review.created_at).toLocaleDateString(
                          locale === "ar" ? "ar-SA" : "en-US",
                          {
                            year: "numeric",
                            month: "short",
                          }
                        )}
                      </span>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          );
        })}
      </ScrollCarousel>
    </section>
  );
}

export default ReservationReviewsSection;
