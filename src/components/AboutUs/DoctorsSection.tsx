"use client";

import React, { useState } from "react";
import ScrollCarousel from "@/components/ScrollCarousel";

import DoctorCard from "./doctor-card";
import DoctorModal from "./doctor-modal";
import { doctorsTranslations } from "@/translations/doctors";
import { Doctor, DoctorsSectionData } from "@/types/doctors";

interface DoctorsSectionProps {
  data?: DoctorsSectionData;
  locale: string;
  doctorsData: Doctor[];
}

const DoctorsSection: React.FC<DoctorsSectionProps> = ({
  data,
  locale = "ar",
  doctorsData = [],
}) => {
  const [selectedDoctor, setSelectedDoctor] = useState<Doctor | null>(null);
  const [isModalOpen, setIsModalOpen] = useState(false);

  const translations =
    doctorsTranslations[locale as keyof typeof doctorsTranslations] ||
    doctorsTranslations.ar;
  const isRTL = locale === "ar";

  const handleDoctorClick = (doctor: Doctor) => {
    setSelectedDoctor(doctor);
    setIsModalOpen(true);
  };

  const handleCloseModal = () => {
    setIsModalOpen(false);
    setSelectedDoctor(null);
  };

  const subtitle = data?.Posts?.[0]?.title || translations.sectionTitle;
  const words = subtitle.split(" ");
  const subtitleParts = {
    before: words.slice(0, 3).join(" "),
    highlight: words[3] || "",
    after: words.slice(4).join(" "),
  };

  if (!doctorsData || doctorsData.length === 0) {
    return (
      <div className="mx-auto mt-12 w-full max-w-screen-xl px-4 py-10 text-center sm:mt-16 lg:mt-24">
        <div className="text-lg text-gray-500">{translations.noData}</div>
      </div>
    );
  }

  return (
    <>
      <section className="mx-auto mt-12 w-full max-w-screen-xl overflow-x-hidden px-4 py-6 sm:mt-16 sm:py-8 lg:mt-24">
        <div className="flex flex-col items-center gap-10 sm:gap-14 lg:gap-16">
          <div className="flex max-w-4xl flex-col items-center gap-3 text-center sm:gap-4 reveal">
            <span className="text-sm font-semibold uppercase leading-6 tracking-wide text-[#62a0f6] sm:text-base">
              {data?.title || translations.sectionTitle}
            </span>
            <h2 className="text-[22px] font-bold leading-tight text-[#1e1e1e] sm:text-3xl">
              {subtitleParts.before && <span>{subtitleParts.before} </span>}
              {subtitleParts.highlight && (
                <span className="relative text-[#62a0f6]">
                  {subtitleParts.highlight}
                  <div className="absolute -bottom-2 left-0 right-0 h-1 bg-[#62a0f6] opacity-30 reveal" />
                </span>
              )}
              {subtitleParts.after && <span> {subtitleParts.after}</span>}
            </h2>
          </div>

          <div className="relative w-full overflow-hidden">
            <ScrollCarousel arrows autoplayMs={4000} gap={24} perView="[--spv:1] md:[--spv:2] lg:[--spv:3]" slideClassName="h-auto px-1 sm:px-2" label={translations.sectionTitle}>
              {doctorsData.map((doctor) => (
                <DoctorCard key={doctor.id} doctor={doctor} onClick={() => handleDoctorClick(doctor)} translations={translations} locale={locale} />
              ))}
            </ScrollCarousel>
          </div>
        </div>
      </section>

      <DoctorModal
        doctor={selectedDoctor}
        isOpen={isModalOpen}
        onClose={handleCloseModal}
        locale={locale}
        translations={translations}
      />
    </>
  );
};

export default DoctorsSection;
