"use client";

import React, { useState } from "react";
import { Users } from "lucide-react";
import ScrollCarousel from "@/components/ScrollCarousel";
import { SectionHeader } from "@/components/Shared/Section";
import EmptyState from "@/components/Shared/EmptyState";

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
      <section className="section-y bg-surface-subtle">
        <div className="section-shell">
          <EmptyState icon={<Users />} title={translations.noData} />
        </div>
      </section>
    );
  }

  return (
    <>
      <section className="section-y bg-surface-subtle">
        <div className="section-shell">
          <SectionHeader
            eyebrow={data?.title || translations.sectionTitle}
            title={
              <>
                {subtitleParts.before && <span>{subtitleParts.before} </span>}
                {subtitleParts.highlight && (
                  <span className="text-sky-700">{subtitleParts.highlight}</span>
                )}
                {subtitleParts.after && <span> {subtitleParts.after}</span>}
              </>
            }
          />

          <ScrollCarousel
            arrows
            autoplayMs={4000}
            gap={16}
            perView="[--spv:1.15] sm:[--spv:2] lg:[--spv:3]"
            slideClassName="h-auto"
            label={translations.sectionTitle}
          >
            {doctorsData.map((doctor) => (
              <DoctorCard
                key={doctor.id}
                doctor={doctor}
                onClick={() => handleDoctorClick(doctor)}
                translations={translations}
                locale={locale}
              />
            ))}
          </ScrollCarousel>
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
