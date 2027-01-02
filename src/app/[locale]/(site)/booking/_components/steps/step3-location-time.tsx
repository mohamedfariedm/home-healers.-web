"use client";
import { useState } from "react";
import {
  MapPin,
  Calendar,
  CalendarPlus,
  Check,
  Clock,
  Plus,
  AlertCircle,
  Pencil,
  Trash2,
  Sunrise,
  Sun,
  Moon,
  X,
} from "lucide-react";
import { toast } from "sonner";
import { useTranslation } from "@/lib/i18n/client";
import type { BookingData, Location } from "@/types/booking";
import BookingStepNav from "../booking-step-nav";

function toLocalISO(d: Date): string {
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${d.getFullYear()}-${m}-${day}`;
}

interface Step3Props {
  bookingData: BookingData;
  updateBookingData: (updates: Partial<BookingData>) => void;
  savedLocations: Location[];
  onNext: () => void;
  onPrev: () => void;
  onOpenLocationPicker: () => void;
  onEditLocation: (location: Location) => void;
  onDeleteLocation: (id: number) => void;
}

export default function Step3LocationTime({
  bookingData,
  updateBookingData,
  savedLocations,
  onNext,
  onPrev,
  onOpenLocationPicker,
  onEditLocation,
  onDeleteLocation,
}: Step3Props) {
  const { t, i18n } = useTranslation("booking");
  const isArabic = i18n.language === "ar";
  const [selectedDate, setSelectedDate] = useState("");
  const [selectedTime, setSelectedTime] = useState("09:00");

  const timeSlots = [
    { time: "09:00", period: "morning", label: `9:00 ${t("step3.morning")}` },
    { time: "10:00", period: "morning", label: `10:00 ${t("step3.morning")}` },
    { time: "11:00", period: "morning", label: `11:00 ${t("step3.morning")}` },
    { time: "14:00", period: "afternoon", label: `2:00 ${t("step3.afternoon")}` },
    { time: "15:00", period: "afternoon", label: `3:00 ${t("step3.afternoon")}` },
    { time: "16:00", period: "afternoon", label: `4:00 ${t("step3.afternoon")}` },
    { time: "19:00", period: "evening", label: `7:00 ${t("step3.evening")}` },
    { time: "20:00", period: "evening", label: `8:00 ${t("step3.evening")}` },
  ];

  // Determine sessions count from package or user selection
  const sessionsCount = bookingData.selectedPackage?.sessions_count ?? bookingData.sessionsCount;

  const handleLocationSelect = (location: Location) => {
    updateBookingData({ selectedLocation: location });
    toast.success(t("step3.locationSelected"));
  };

  const handleAddDateTime = () => {
    if (!selectedDate || !selectedTime) {
      toast.error(t("step3.selectDateAndTime"));
      return;
    }

    // Check if date is already selected
    if (bookingData.selectedDates.some((d) => d.date === selectedDate)) {
      toast.error(t("step3.dateAlreadySelected"));
      return;
    }

    const timeSlot = timeSlots.find((slot) => slot.time === selectedTime);
    if (timeSlot) {
      const newDate = {
        date: selectedDate,
        time: selectedTime,
        start_time: `${selectedDate} ${selectedTime}:00`,
        end_time: `${selectedDate} ${Number.parseInt(selectedTime.split(":")[0]) + 1}:00:00`,
        time_period: timeSlot.period as "morning" | "afternoon" | "evening",
      };

      updateBookingData({
        selectedDates: [...bookingData.selectedDates, newDate],
      });

      setSelectedDate("");
      setSelectedTime("");
      toast.success(t("step3.appointmentAdded"));
    }
  };

  const handleRemoveDateTime = (index: number) => {
    const newDates = bookingData.selectedDates.filter((_, i) => i !== index);
    updateBookingData({ selectedDates: newDates });
    toast.info(t("step3.appointmentRemoved"));
  };

  const handleSessionsCountChange = (count: number) => {
    if (!bookingData.selectedPackage) {
      updateBookingData({ sessionsCount: count });
      toast.info(`${t("step3.sessionsCountSet")}: ${count}`);
    }
  };

  const handleNext = () => {
    if (!bookingData.selectedLocation) {
      toast.error(t("step3.selectLocationFirst"));
      return;
    }
    if (bookingData.selectedDates.length < 1) {
  toast.error(t("step3.selectAtLeastOneAppointment"));
  return;
}
    onNext();
  };

  const dayFormatter = new Intl.DateTimeFormat(isArabic ? "ar-SA-u-ca-gregory-nu-latn" : "en-US", {
    weekday: "short",
  });
  const monthFormatter = new Intl.DateTimeFormat(isArabic ? "ar-SA-u-ca-gregory-nu-latn" : "en-US", {
    month: "short",
  });
  const longFormatter = new Intl.DateTimeFormat(isArabic ? "ar-SA-u-ca-gregory-nu-latn" : "en-US", {
    weekday: "long",
    day: "numeric",
    month: "long",
  });
  const upcomingDays = Array.from({ length: 14 }, (_, i) => {
    const d = new Date();
    d.setDate(d.getDate() + i);
    return { iso: toLocalISO(d), date: d, offset: i };
  });
  const formatLong = (iso: string) => {
    const [y, m, d] = iso.split("-").map(Number);
    return y && m && d ? longFormatter.format(new Date(y, m - 1, d)) : iso;
  };
  const bookedDates = new Set(bookingData.selectedDates.map((d) => d.date));
  const slotsFull = bookingData.selectedDates.length >= sessionsCount;
  const periodGroups = [
    { period: "morning", label: t("step3.morningGroup"), icon: Sunrise },
    { period: "afternoon", label: t("step3.afternoonGroup"), icon: Sun },
    { period: "evening", label: t("step3.eveningGroup"), icon: Moon },
  ] as const;
  const isCustomDate =
    !!selectedDate && !upcomingDays.some((day) => day.iso === selectedDate);

  return (
    <div className="space-y-5" data-tour="tour-location" data-booking-step>
      {/* Location Selection */}
      <section className="rounded-4xl border border-line-soft bg-white p-4 shadow-card sm:p-6">
        <h2 className="mb-5 flex items-center gap-3 text-heading-sm font-bold text-brand">
          <span className="flex size-10 items-center justify-center rounded-2xl bg-sky-100 text-sky-700">
            <MapPin className="size-5" aria-hidden />
          </span>
          {t("step3.selectLocation")}
        </h2>

        {savedLocations.length === 0 ? (
          <div className="mb-4 rounded-3xl border border-dashed border-line bg-surface-subtle p-5 text-center">
            <p className="font-semibold text-ink-soft">{t("step3.noLocationSelected")}</p>
          </div>
        ) : (
          <div className="mb-4 grid grid-cols-1 gap-3 md:grid-cols-2" role="radiogroup" aria-label={t("step3.selectLocation")}>
            {savedLocations.map((location) => {
              const selected = bookingData.selectedLocation?.id === location.id;
              return (
                <div
                  key={location.id}
                  role="radio"
                  aria-checked={selected}
                  tabIndex={0}
                  onClick={() => handleLocationSelect(location)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" || e.key === " ") {
                      e.preventDefault();
                      handleLocationSelect(location);
                    }
                  }}
                  className={`group relative flex cursor-pointer gap-3 rounded-3xl border-2 p-4 text-start transition-all focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-sky/30 ${
                    selected
                      ? "border-brand bg-sky-50 shadow-soft"
                      : "border-line-soft bg-white hover:border-sky/60"
                  }`}
                >
                  <span
                    className={`mt-0.5 flex size-6 shrink-0 items-center justify-center rounded-full border-2 transition ${
                      selected ? "border-brand bg-brand text-white" : "border-line bg-white"
                    }`}
                    aria-hidden
                  >
                    {selected ? <Check className="size-3.5" /> : null}
                  </span>
                  <div className="min-w-0 flex-1">
                    <h4 className="truncate font-bold text-ink">{location.title}</h4>
                    <p className="mt-1 line-clamp-2 text-sm text-ink-soft">{location.address}</p>
                    <p className="mt-0.5 text-xs text-ink-muted">
                      {[location.city, location.country].filter(Boolean).join("، ")}
                    </p>
                    <div className="mt-3 flex gap-2">
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          onEditLocation(location);
                        }}
                        className="inline-flex min-h-8 items-center gap-1 rounded-full border border-line-soft bg-white px-3 text-xs font-semibold text-sky-700 transition hover:border-sky hover:bg-sky-50"
                      >
                        <Pencil className="size-3" aria-hidden />
                        {t("step3.edit")}
                      </button>
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          onDeleteLocation(location.id);
                        }}
                        className="inline-flex min-h-8 items-center gap-1 rounded-full border border-line-soft bg-white px-3 text-xs font-semibold text-danger transition hover:border-danger/40 hover:bg-danger-soft"
                      >
                        <Trash2 className="size-3" aria-hidden />
                        {t("step3.delete")}
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}

        <button
          type="button"
          onClick={onOpenLocationPicker}
          className="flex min-h-14 w-full items-center justify-center gap-2 rounded-3xl border-2 border-dashed border-sky/50 bg-sky-50/50 p-4 font-semibold text-brand transition hover:border-sky hover:bg-sky-50"
        >
          <span className="flex size-7 items-center justify-center rounded-full bg-brand text-white">
            <Plus className="size-4" aria-hidden />
          </span>
          {t("step3.addLocation")}
        </button>
      </section>

      {/* Date and Time Selection */}
      <section className="rounded-4xl border border-line-soft bg-white p-4 shadow-card sm:p-6">
        <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
          <h2 className="flex items-center gap-3 text-heading-sm font-bold text-brand">
            <span className="flex size-10 items-center justify-center rounded-2xl bg-sky-100 text-sky-700">
              <Calendar className="size-5" aria-hidden />
            </span>
            {t("step3.scheduleTitle")}
          </h2>
          <span
            className={`rounded-full px-3 py-1 text-xs font-bold ${
              slotsFull ? "bg-success-soft text-success-strong" : "bg-sky-50 text-sky-700"
            }`}
          >
            {t("step3.appointmentsProgress", {
              count: bookingData.selectedDates.length,
              total: sessionsCount,
            })}
          </span>
        </div>

        {/* Sessions Count */}
        <div className="mb-6">
          <p className="mb-2.5 text-sm font-bold text-ink">{t("step3.sessionsCount")}</p>
          {bookingData.selectedPackage ? (
            <p className="inline-flex rounded-full bg-surface-subtle px-3 py-1.5 text-sm font-semibold text-ink-soft">
              {t("step3.sessionsCount")}: {sessionsCount}
            </p>
          ) : (
            <div className="scrollbar-none -mx-4 flex gap-2 overflow-x-auto px-4 pb-1 sm:mx-0 sm:flex-wrap sm:px-0">
              {[1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12].map((count) => {
                const active = bookingData.sessionsCount === count;
                return (
                  <button
                    type="button"
                    key={count}
                    onClick={() => handleSessionsCountChange(count)}
                    aria-pressed={active}
                    className={`size-11 shrink-0 rounded-2xl border-2 text-sm font-bold transition-all ${
                      active
                        ? "border-brand bg-brand text-white shadow-cta"
                        : "border-line-soft bg-white text-ink-soft hover:border-sky"
                    }`}
                  >
                    {count}
                  </button>
                );
              })}
            </div>
          )}
        </div>

        {/* Date chips */}
        <div className="mb-6">
          <div className="mb-2.5 flex items-center justify-between gap-3">
            <p className="text-sm font-bold text-ink">{t("step3.selectDate")}</p>
            <label className="relative inline-flex min-h-9 cursor-pointer items-center gap-1.5 rounded-full border border-line-soft px-3 text-xs font-semibold text-sky-700 transition focus-within:ring-2 focus-within:ring-sky/40 hover:border-sky">
              <CalendarPlus className="size-3.5" aria-hidden />
              {isCustomDate ? formatLong(selectedDate) : t("step3.otherDate")}
              <input
                type="date"
                value={selectedDate}
                onChange={(e) => setSelectedDate(e.target.value)}
                min={new Date().toISOString().split("T")[0]}
                className="absolute inset-0 cursor-pointer opacity-0"
                aria-label={t("step3.selectDate")}
              />
            </label>
          </div>
          <div className="scrollbar-none -mx-4 flex snap-x gap-2 overflow-x-auto px-4 pb-1 sm:mx-0 sm:px-0">
            {upcomingDays.map(({ iso, date, offset }) => {
              const active = selectedDate === iso;
              const booked = bookedDates.has(iso);
              return (
                <button
                  type="button"
                  key={iso}
                  onClick={() => setSelectedDate(iso)}
                  disabled={booked}
                  aria-pressed={active}
                  className={`relative flex w-[4.5rem] shrink-0 snap-start flex-col items-center gap-0.5 rounded-2xl border-2 px-2 py-2.5 transition-all disabled:cursor-not-allowed ${
                    active
                      ? "border-brand bg-brand text-white shadow-cta"
                      : booked
                        ? "border-success/30 bg-success-soft text-success-strong"
                        : "border-line-soft bg-white text-ink hover:border-sky"
                  }`}
                >
                  <span className={`text-[11px] font-semibold ${active ? "text-white/80" : "text-ink-muted"}`}>
                    {offset === 0
                      ? t("step3.today")
                      : offset === 1
                        ? t("step3.tomorrow")
                        : dayFormatter.format(date)}
                  </span>
                  <span className="text-lg font-bold leading-6">{date.getDate()}</span>
                  <span className={`text-[11px] ${active ? "text-white/80" : "text-ink-muted"}`}>
                    {monthFormatter.format(date)}
                  </span>
                  {booked ? (
                    <Check className="absolute end-1.5 top-1.5 size-3" aria-hidden />
                  ) : null}
                </button>
              );
            })}
          </div>
        </div>

        {/* Time slots */}
        <div className="mb-6 space-y-4">
          <p className="text-sm font-bold text-ink">{t("step3.selectTime")}</p>
          {periodGroups.map(({ period, label, icon: Icon }) => (
            <div key={period}>
              <p className="mb-2 flex items-center gap-1.5 text-xs font-semibold text-ink-muted">
                <Icon className="size-3.5 text-sky" aria-hidden />
                {label}
              </p>
              <div className="flex flex-wrap gap-2">
                {timeSlots
                  .filter((slot) => slot.period === period)
                  .map((slot) => {
                    const active = selectedTime === slot.time;
                    return (
                      <button
                        type="button"
                        key={slot.time}
                        onClick={() => setSelectedTime(slot.time)}
                        aria-pressed={active}
                        className={`min-h-11 min-w-[6.5rem] rounded-2xl border-2 px-4 text-sm font-bold transition-all ${
                          active
                            ? "border-brand bg-sky-50 text-brand"
                            : "border-line-soft bg-white text-ink-soft hover:border-sky"
                        }`}
                      >
                        {slot.label}
                      </button>
                    );
                  })}
              </div>
            </div>
          ))}
        </div>

        {/* Add Date/Time Button */}
        <button
          type="button"
          onClick={handleAddDateTime}
          disabled={!selectedDate || !selectedTime || slotsFull}
          className="flex min-h-12 w-full items-center justify-center gap-2 rounded-2xl bg-sky px-4 font-bold text-white shadow-soft transition hover:bg-sky-600 active:scale-[0.99] disabled:cursor-not-allowed disabled:bg-line disabled:text-ink-muted disabled:shadow-none"
        >
          <Plus className="size-5" aria-hidden />
          {t("step3.addDateTime")}
        </button>

        {bookingData.selectedDates.length < 1 && (
          <div className="mt-3 flex items-center gap-2 rounded-2xl bg-warning-soft px-3 py-2.5 text-warning-strong">
            <AlertCircle className="size-4 shrink-0" aria-hidden />
            <p className="text-sm font-medium">{t("step3.selectAtLeastOneAppointment")}</p>
          </div>
        )}

        {/* Selected Dates */}
        {bookingData.selectedDates.length > 0 && (
          <div className="mt-6">
            <h3 className="mb-3 text-sm font-bold text-ink">{t("step3.appointments")}</h3>
            <ul className="space-y-2">
              {bookingData.selectedDates.map((dateTime, index) => (
                <li
                  key={index}
                  className="flex items-center justify-between gap-3 rounded-2xl border border-line-soft bg-surface-subtle p-3"
                >
                  <div className="flex min-w-0 items-center gap-3">
                    <span className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-white text-sm font-bold text-brand shadow-xs">
                      {index + 1}
                    </span>
                    <div className="min-w-0">
                      <p className="truncate text-sm font-bold text-ink">{formatLong(dateTime.date)}</p>
                      <p className="flex items-center gap-1 text-xs text-ink-muted">
                        <Clock className="size-3" aria-hidden />
                        {timeSlots.find((slot) => slot.time === dateTime.time)?.label ?? dateTime.time}
                      </p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleRemoveDateTime(index)}
                    className="inline-flex min-h-9 shrink-0 items-center gap-1 rounded-full px-3 text-xs font-semibold text-danger transition hover:bg-danger-soft"
                  >
                    <X className="size-3.5" aria-hidden />
                    {t("step3.remove")}
                  </button>
                </li>
              ))}
            </ul>
          </div>
        )}
      </section>

      <BookingStepNav
        onPrev={onPrev}
        onNext={handleNext}
        nextDisabled={
          !bookingData.selectedLocation || bookingData.selectedDates.length < 1
        }
      />
    </div>
  );
}