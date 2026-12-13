"use client";
import Portal from "@/components/Portal";

import React from "react";
import {
  X,
  MapPin,
  Clock,
  Award,
  Languages,
  Phone,
  Mail,
  GraduationCap,
  Building,
  Calendar,
  Star,
  Stethoscope,
} from "lucide-react";
import type { Doctor } from "@/types/doctors";
import {
  getDoctorImage,
  getNationalityName,
  formatWorkingHours,
  formatDate,
  getExperienceText,
  getDoctorRating,
} from "@/utils/doctor-helpers";
import type { DoctorsTranslations } from "@/translations/doctors";

interface DoctorModalProps {
  doctor: Doctor | null;
  isOpen: boolean;
  onClose: () => void;
  locale: string;
  translations: DoctorsTranslations;
}

const DoctorModal: React.FC<DoctorModalProps> = ({
  doctor,
  isOpen,
  onClose,
  locale,
  translations,
}) => {
  if (!doctor) return null;

  const doctorImage = getDoctorImage(doctor);
  const nationalityName = getNationalityName(doctor.nationality, locale);
  const workingHours = formatWorkingHours(doctor.from, doctor.to, locale);
  const licenseExpiry = formatDate(doctor.medical_license_expiry, locale);
  const experienceText = getExperienceText(doctor.experience, locale);
  const rating = getDoctorRating(doctor);

  const InfoItem = ({
    icon: Icon,
    label,
    value,
    href,
  }: {
    icon: any;
    label: string;
    value: string;
    href?: string;
  }) => {
    const content = (
      <div className="flex items-start gap-3 rounded-2xl bg-surface-subtle p-3">
        <span className="mt-0.5 inline-flex size-9 shrink-0 items-center justify-center rounded-xl bg-white text-brand shadow-xs">
          <Icon size={16} />
        </span>
        <div className="min-w-0 flex-1">
          <span className="block text-caption font-medium text-ink-muted">
            {label}
          </span>
          <span className="break-words text-sm font-semibold text-ink">
            {value || translations.notSpecified}
          </span>
        </div>
      </div>
    );

    if (href) {
      return (
        <a
          href={href}
          className="block hover:no-underline"
          target="_blank"
          rel="noopener noreferrer"
        >
          {content}
        </a>
      );
    }

    return content;
  };

  return (
    <>
      {isOpen && (
        <Portal>
          <div
            className="fixed inset-0 z-[1500] flex items-end justify-center bg-brand-950/45 p-0 backdrop-blur-sm sm:items-center sm:p-4"
            onClick={onClose}
          >
            <div
              className="flex max-h-[92dvh] w-full max-w-5xl flex-col overflow-hidden rounded-t-4xl bg-white shadow-lift animate-sheet-up sm:rounded-4xl"
              onClick={(e) => e.stopPropagation()}
              role="dialog"
              aria-modal="true"
              aria-label={doctor.name}
            >
              <div className="relative bg-brand-gradient p-5 text-white sm:p-7">
                <button
                  type="button"
                  onClick={onClose}
                  className="absolute end-4 top-4 z-10 inline-flex size-10 items-center justify-center rounded-full bg-white/15 text-white transition-colors hover:bg-white/25"
                  aria-label={translations.close}
                >
                  <X size={20} />
                </button>

                <div className="flex flex-col items-center gap-4 pe-10 sm:flex-row sm:items-center sm:gap-6">
                  <div className="relative">
                    <div
                      className="size-24 rounded-full border-4 border-white/80 bg-cover bg-center shadow-card sm:size-28"
                      style={{ backgroundImage: `url(${doctorImage})` }}
                    />
                    <div className="absolute -bottom-1 -end-1 rounded-full bg-white p-1.5 shadow-card">
                      <Stethoscope size={16} className="text-brand" />
                    </div>
                  </div>

                  <div className="min-w-0 flex-1 text-center sm:text-start">
                    <h2 className="text-heading-sm font-bold sm:text-heading">{doctor.name}</h2>
                    <p className="mt-1 text-body text-white/85">
                      {doctor.specialist || doctor.department}
                    </p>
                    {doctor.clinic_name ? (
                      <p className="mt-1 text-sm text-white/70">{doctor.clinic_name}</p>
                    ) : null}

                    <div className="mt-3 flex flex-wrap items-center justify-center gap-2 text-sm sm:justify-start">
                      <span className="inline-flex items-center gap-1.5 rounded-full bg-white/15 px-3 py-1">
                        <Award size={14} />
                        {experienceText}
                      </span>
                      <span className="inline-flex items-center gap-1.5 rounded-full bg-white/15 px-3 py-1">
                        <Star size={14} className="fill-amber-400 text-amber-400" />
                        {rating} {translations.rating}
                      </span>
                      <span className="inline-flex items-center rounded-full bg-white px-3 py-1 font-bold text-brand">
                        {doctor.session_price} {translations.currency}
                      </span>
                    </div>
                  </div>
                </div>
              </div>

              <div className="min-h-0 flex-1 overflow-y-auto">
                <div className="space-y-6 p-4 sm:space-y-8 sm:p-6">
                  <div className="grid gap-6 lg:grid-cols-2">
                    <div className="space-y-3">
                      <h3 className="flex items-center gap-2 text-base font-bold text-brand">
                        <Mail size={18} className="text-sky-700" />
                        {translations.basicInformation}
                      </h3>
                      <div className="space-y-2">
                        <InfoItem
                          icon={GraduationCap}
                          label={translations.degree}
                          value={doctor.degree}
                        />
                        <InfoItem
                          icon={MapPin}
                          label={translations.nationality}
                          value={nationalityName}
                        />
                        <InfoItem
                          icon={Languages}
                          label={translations.languages}
                          value={doctor.languages_spoken}
                        />
                      </div>
                    </div>

                    <div className="space-y-3">
                      <h3 className="flex items-center gap-2 text-base font-bold text-brand">
                        <GraduationCap size={18} className="text-sky-700" />
                        {translations.professionalDetails}
                      </h3>
                      <div className="space-y-2">
                        <InfoItem
                          icon={Building}
                          label={translations.medicalSchool}
                          value={doctor.medical_school}
                        />
                        <InfoItem
                          icon={Award}
                          label={translations.registrationNumber}
                          value={doctor.medical_registration_number}
                        />
                        <InfoItem
                          icon={Calendar}
                          label={translations.licenseExpiry}
                          value={licenseExpiry}
                        />
                      </div>
                    </div>
                  </div>

                  <div className="space-y-3">
                    <h3 className="flex items-center gap-2 text-base font-bold text-brand">
                      <Stethoscope size={18} className="text-sky-700" />
                      {translations.specialization}
                    </h3>
                    <div className="grid gap-3 md:grid-cols-2">
                      <div className="rounded-2xl bg-surface-subtle p-4">
                        <span className="mb-1 block text-caption font-medium text-ink-muted">
                          {translations.specializedIn}
                        </span>
                        <p className="font-semibold text-ink">
                          {doctor.specialized_in || translations.notSpecified}
                        </p>
                      </div>
                      {doctor.sub_specialist && (
                        <div className="rounded-2xl bg-surface-subtle p-4">
                          <span className="mb-1 block text-caption font-medium text-ink-muted">
                            {translations.subSpecialist}
                          </span>
                          <p className="font-semibold text-ink">{doctor.sub_specialist}</p>
                        </div>
                      )}
                    </div>
                  </div>

                  {(doctor.awards || doctor.memberships) && (
                    <div className="space-y-3">
                      <h3 className="flex items-center gap-2 text-base font-bold text-brand">
                        <Award size={18} className="text-sky-700" />
                        {translations.awardsAndMemberships}
                      </h3>
                      <div className="grid gap-3 md:grid-cols-2">
                        {doctor.awards && (
                          <div className="rounded-2xl border border-warning/20 bg-warning-soft p-4">
                            <span className="mb-2 block text-caption font-medium text-warning-strong">
                              {translations.awards}
                            </span>
                            <p className="text-ink">{doctor.awards}</p>
                          </div>
                        )}
                        {doctor.memberships && (
                          <div className="rounded-2xl border border-success/20 bg-success-soft p-4">
                            <span className="mb-2 block text-caption font-medium text-success-strong">
                              {translations.memberships}
                            </span>
                            <p className="text-ink">{doctor.memberships}</p>
                          </div>
                        )}
                      </div>
                    </div>
                  )}
                </div>
              </div>

              <div className="border-t border-line-soft bg-white p-4 pb-safe sm:p-5">
                <a
                  href={`${locale === "ar" ? "" : "/en"}/booking?doctorId=${doctor.id}`}
                  data-gtm-event="booking_click"
                  data-gtm-location="doctor_modal"
                  data-gtm-label={doctor.name}
                  className="inline-flex min-h-12 w-full items-center justify-center rounded-2xl bg-brand px-6 font-semibold text-white shadow-cta transition hover:bg-brand-950 active:scale-[0.98]"
                >
                  {translations.bookAppointment}
                </a>
              </div>
            </div>
          </div>
        </Portal>
      )}
    </>
  );
};

export default DoctorModal;
