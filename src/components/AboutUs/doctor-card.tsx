"use client";

import React from "react";
import { MapPin, Clock, ArrowLeft } from "lucide-react";
import type { Doctor } from "@/types/doctors";
import { getDoctorImage, getExperienceText, getDoctorRating } from "@/utils/doctor-helpers";
import { getDoctorCityName } from "@/lib/doctor-city";
import type { DoctorsTranslations } from "@/translations/doctors";

interface DoctorCardProps {
  doctor: Doctor;
  onClick: () => void;
  translations: DoctorsTranslations;
  locale: string;
  simplifyMotion?: boolean;
}

const DoctorCard: React.FC<DoctorCardProps> = ({
  doctor,
  onClick,
  translations,
  locale,
}) => {
  const doctorImage = getDoctorImage(doctor);
  const rating = getDoctorRating(doctor);
  const experienceText = getExperienceText(doctor.experience, locale);
  const cityName = getDoctorCityName(doctor, locale);

  return (
    <article
      className="group flex h-full cursor-pointer flex-col overflow-hidden rounded-3xl border border-line-soft bg-white shadow-soft transition-all duration-300 ease-out-expo hover:-translate-y-1 hover:border-sky/40 hover:shadow-card-hover reveal"
      role="button"
      tabIndex={0}
      data-gtm-event="doctor_profile_click"
      data-gtm-location="about_doctors"
      data-gtm-label={doctor.name}
      onClick={onClick}
      onKeyDown={(e) => {
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          onClick();
        }
      }}
    >
      <div className="relative aspect-[4/3] overflow-hidden bg-sky-50">
        <div
          className="absolute inset-0 bg-cover bg-center bg-no-repeat transition-transform duration-500 ease-out-expo group-hover:scale-[1.04]"
          style={{ backgroundImage: `url(${doctorImage})` }}
        />
        <div className="absolute start-3 top-3 rounded-full bg-white/95 px-3 py-1 text-sm font-bold text-brand shadow-soft backdrop-blur-sm">
          {doctor.session_price} {translations.currency}
        </div>
      </div>

      <div className="flex flex-1 flex-col gap-3 p-4 sm:p-5">
        <div className="min-w-0">
          <h3 className="truncate text-base font-bold text-brand sm:text-lg">{doctor.name}</h3>
          <p className="mt-0.5 truncate text-sm text-ink-soft">
            {doctor.specialist || doctor.department}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 text-xs text-ink-soft">
          <span className="inline-flex items-center gap-1 rounded-full bg-surface-subtle px-2.5 py-1">
            <Clock className="size-3.5 text-sky-700" aria-hidden />
            {experienceText}
          </span>
          {(cityName || doctor.clinic_name) && (
            <span className="inline-flex max-w-full items-center gap-1 rounded-full bg-surface-subtle px-2.5 py-1">
              <MapPin className="size-3.5 shrink-0 text-sky-700" aria-hidden />
              <span className="truncate">{cityName || doctor.clinic_name}</span>
            </span>
          )}
        </div>

        <div className="mt-auto flex items-center justify-between gap-3 border-t border-line-soft pt-3">
          <div className="flex items-center gap-1.5">
            <div className="flex items-center gap-0.5 text-[13px] leading-none" aria-hidden>
              {[...Array(5)].map((_, i) => (
                <span
                  key={i}
                  className={i < Math.floor(rating) ? "text-amber-400" : "text-line-strong"}
                >
                  ★
                </span>
              ))}
            </div>
            <span className="text-sm font-semibold text-ink">{rating}</span>
          </div>
          <span className="inline-flex items-center gap-1 text-sm font-semibold text-brand">
            {translations.viewProfile}
            <ArrowLeft className="hh-forward size-4" aria-hidden />
          </span>
        </div>
      </div>
    </article>
  );
};

export default DoctorCard;
