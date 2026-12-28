"use client";

import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import type { LucideIcon } from "lucide-react";
import {
  MapPin,
  Calendar as CalendarIcon,
  ChevronDown,
  Clock,
  StickyNote,
  User,
  Plus,
  Star,
} from "lucide-react";
import { arSA, enUS } from "react-day-picker/locale";
import { useTranslation } from "@/lib/i18n/client";
import type { Location } from "@/types/booking";
import {
  NOTE_TAGS,
  NOTES_MAX_LENGTH,
  OFFER_TIME_SLOTS,
  addDays,
  formatDayNumber,
  formatFullDate,
  formatTimeLabel,
  formatWeekdayShort,
  isSlotInPast,
  parseDateKey,
  startOfLocalDay,
  toDateKey,
  toggleNoteTag,
} from "@/lib/offer-booking";
import { Calendar } from "@/components/ui/calendar";
import { cn } from "@/lib/utils";
import IdentityFields from "@/components/booking/IdentityFields";
import {
  defaultIdentityType,
  type IdentityType,
} from "@/lib/booking-identity";

export type OfferGuestForm = {
  name: string;
  phone: string;
  email: string;
  nationality: string;
  nationalityId?: number;
  gender: "male" | "female";
  birthDate: string;
  nationalId: string;
  identityType?: IdentityType;
};

type OfferBookingFormProps = {
  locale: string;
  guest: OfferGuestForm;
  onGuestChange: (updates: Partial<OfferGuestForm>) => void;
  nationalityOptions: { id: number; name: string }[];
  addresses: Location[];
  selectedAddressId?: number | null;
  onSelectAddress: (location: Location) => void;
  onAddAddress: () => void;
  dateKey: string | null;
  onSelectDate: (dateKey: string) => void;
  time: string | null;
  onSelectTime: (time: string) => void;
  notes: string;
  onNotesChange: (notes: string) => void;
  clockOffset: number;
  disabled?: boolean;
  /** Highlights the field that failed validation (matches `data-offer-field`). */
  errorField?: string | null;
  identityError?: string | null;
};

const fieldClass =
  "h-12 w-full rounded-2xl border border-line-soft bg-brand-50 px-4 text-base font-normal text-ink outline-none transition-colors placeholder:text-ink-subtle focus:border-brand focus:bg-white focus:ring-2 focus:ring-brand/15";

function SectionCard({
  icon: Icon,
  title,
  extra,
  children,
  className,
  dataOfferField,
}: {
  icon: LucideIcon;
  title: ReactNode;
  extra?: ReactNode;
  children: ReactNode;
  className?: string;
  dataOfferField?: string;
}) {
  return (
    <section
      data-offer-field={dataOfferField}
      className={cn(
        "flex min-h-full min-w-0 flex-col overflow-hidden rounded-[28px] border border-line-soft bg-white p-5 shadow-[0_12px_40px_rgba(20,48,135,0.06)] sm:p-6",
        className,
      )}
    >
      <div className="mb-5 flex items-center justify-between gap-3">
        <h2 className="flex items-center gap-3 text-lg font-bold text-brand">
          <span className="flex size-11 items-center justify-center rounded-2xl bg-brand-100 text-brand">
            <Icon className="size-5" aria-hidden />
          </span>
          {title}
        </h2>
        {extra}
      </div>
      <div className="flex flex-1 flex-col">{children}</div>
    </section>
  );
}

function ChoiceTile({
  active,
  disabled,
  children,
  onClick,
  className,
}: {
  active?: boolean;
  disabled?: boolean;
  children: ReactNode;
  onClick?: () => void;
  className?: string;
}) {
  return (
    <button
      type="button"
      disabled={disabled}
      onClick={onClick}
      className={cn(
        "flex min-h-[4.75rem] w-full flex-col items-start justify-center rounded-2xl border px-4 py-3 text-start transition-all",
        active
          ? "border-brand bg-brand text-white shadow-soft shadow-brand/20"
          : "border-line-soft bg-brand-50 text-ink hover:border-brand/40 hover:bg-white",
        disabled && "cursor-not-allowed opacity-40 hover:border-line-soft hover:bg-brand-50",
        className,
      )}
    >
      {children}
    </button>
  );
}

const errorRing =
  "ring-2 ring-danger/60 border-danger/60 focus:border-danger focus:ring-red-400/30";

export default function OfferBookingForm({
  locale,
  guest,
  onGuestChange,
  nationalityOptions,
  addresses,
  selectedAddressId,
  onSelectAddress,
  onAddAddress,
  dateKey,
  onSelectDate,
  time,
  onSelectTime,
  notes,
  onNotesChange,
  clockOffset,
  disabled = false,
  errorField = null,
  identityError = null,
}: OfferBookingFormProps) {
  const { t } = useTranslation("offers");
  const { t: tBooking } = useTranslation("booking");
  const isRtl = locale === "ar";
  const today = startOfLocalDay(new Date());
  const maxDate = addDays(today, 365);
  const quickDates = useMemo(
    () =>
      Array.from({ length: 14 }, (_, offset) => {
        const date = addDays(today, offset);
        return { key: toDateKey(date), date, offset };
      }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [toDateKey(today)],
  );
  const selectedDate = dateKey ? parseDateKey(dateKey) ?? undefined : undefined;
  const isQuickDate = quickDates.some((option) => option.key === dateKey);
  const [showCalendar, setShowCalendar] = useState(
    Boolean(dateKey && !isQuickDate),
  );
  const [calendarMonth, setCalendarMonth] = useState<Date>(
    selectedDate ?? today,
  );
  const stripRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!dateKey) return;
    if (!isQuickDate) {
      setShowCalendar(true);
      if (selectedDate) setCalendarMonth(selectedDate);
    }
  }, [dateKey, isQuickDate, selectedDate]);

  useEffect(() => {
    if (!dateKey || !stripRef.current) return;
    const active = stripRef.current.querySelector<HTMLElement>(
      `[data-date-key="${dateKey}"]`,
    );
    active?.scrollIntoView({
      behavior: "smooth",
      inline: "center",
      block: "nearest",
    });
  }, [dateKey]);

  const isPresetTime = time
    ? OFFER_TIME_SLOTS.includes(time as (typeof OFFER_TIME_SLOTS)[number])
    : false;

  const handleSelectDate = (date: Date) => {
    const key = toDateKey(date);
    onSelectDate(key);
    setCalendarMonth(date);
    if (!quickDates.some((option) => option.key === key)) {
      setShowCalendar(true);
    }
  };

  return (
    <div
      className={cn(
        "grid w-full grid-cols-1 gap-4 md:grid-cols-2 md:gap-5 lg:gap-6",
        disabled && "pointer-events-none opacity-60",
      )}
    >
      <SectionCard icon={User} title={t("booking.patient")}>
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <label className="flex scroll-mt-28 flex-col gap-1.5 text-sm font-medium text-ink">
            {t("booking.name")}
            <input
              data-offer-field="name"
              value={guest.name}
              onChange={(event) => onGuestChange({ name: event.target.value })}
              placeholder={t("booking.namePlaceholder")}
              className={cn(fieldClass, errorField === "name" && errorRing)}
              autoComplete="name"
              aria-invalid={errorField === "name"}
            />
          </label>
          <label className="flex scroll-mt-28 flex-col gap-1.5 text-sm font-medium text-ink">
            {t("booking.phone")}
            <input
              data-offer-field="phone"
              value={guest.phone}
              onChange={(event) => onGuestChange({ phone: event.target.value })}
              placeholder={t("booking.phonePlaceholder")}
              className={cn(fieldClass, errorField === "phone" && errorRing)}
              inputMode="tel"
              autoComplete="tel"
              aria-invalid={errorField === "phone"}
            />
          </label>
          <label className="flex scroll-mt-28 flex-col gap-1.5 text-sm font-medium text-ink">
            {t("booking.nationality")}
            <select
              data-offer-field="nationality"
              value={guest.nationalityId != null ? String(guest.nationalityId) : ""}
              onChange={(event) => {
                const selected = nationalityOptions.find(
                  (item) => String(item.id) === event.target.value,
                );
                onGuestChange({
                  nationalityId: selected?.id,
                  nationality: selected?.name ?? "",
                  identityType: defaultIdentityType(selected?.id, selected?.name),
                });
              }}
              className={cn(fieldClass, errorField === "nationality" && errorRing)}
              aria-invalid={errorField === "nationality"}
            >
              <option value="">{t("booking.nationalityPlaceholder")}</option>
              {nationalityOptions.map((item) => (
                <option key={item.id} value={item.id}>
                  {item.name}
                </option>
              ))}
            </select>
          </label>
          <div className="sm:col-span-2">
            <IdentityFields
              nationalityId={guest.nationalityId}
              nationalityName={guest.nationality}
              identityType={guest.identityType}
              nationalId={guest.nationalId}
              onIdentityTypeChange={(type) => onGuestChange({ identityType: type })}
              onNationalIdChange={(value) => onGuestChange({ nationalId: value })}
              error={
                identityError ||
                (errorField === "idNumber" ? t("booking.errors.id_required") : null)
              }
              dataField="idNumber"
              labels={{
                type: t("booking.identityType"),
                number: t("booking.idNumber"),
                numberPlaceholder: t("booking.idNumberPlaceholder"),
                types: {
                  national_id: tBooking("identity.types.national_id"),
                  iqama: tBooking("identity.types.iqama"),
                  gcc_id: tBooking("identity.types.gcc_id"),
                  passport: tBooking("identity.types.passport"),
                },
              }}
              labelClassName="text-sm font-medium text-ink"
              inputClassName={cn(fieldClass, errorField === "idNumber" && errorRing)}
              selectClassName={fieldClass}
            />
          </div>
          <label className="flex scroll-mt-28 flex-col gap-1.5 text-sm font-medium text-ink">
            {t("booking.birthDate")}
            <input
              data-offer-field="birthDate"
              type="date"
              value={guest.birthDate || ""}
              onChange={(event) =>
                onGuestChange({ birthDate: event.target.value })
              }
              className={cn(fieldClass, errorField === "birthDate" && errorRing)}
              autoComplete="bday"
              max={new Date().toISOString().slice(0, 10)}
              aria-invalid={errorField === "birthDate"}
            />
          </label>
          <div className="flex flex-col gap-1.5 sm:col-span-2">
            <span className="text-sm font-medium text-ink">{t("booking.gender")}</span>
            <div className="grid grid-cols-2 gap-3">
              <ChoiceTile
                active={guest.gender === "male"}
                onClick={() => onGuestChange({ gender: "male" })}
                className="min-h-[3.5rem] items-center"
              >
                <span className="w-full text-center text-sm font-semibold">
                  {t("booking.male")}
                </span>
              </ChoiceTile>
              <ChoiceTile
                active={guest.gender === "female"}
                onClick={() => onGuestChange({ gender: "female" })}
                className="min-h-[3.5rem] items-center"
              >
                <span className="w-full text-center text-sm font-semibold">
                  {t("booking.female")}
                </span>
              </ChoiceTile>
            </div>
          </div>
        </div>
      </SectionCard>

      <SectionCard
        icon={MapPin}
        title={t("booking.address")}
        dataOfferField="address"
        className={cn(
          "scroll-mt-28",
          errorField === "address" && "ring-2 ring-danger/60",
        )}
        extra={
          addresses.length > 0 ? (
            <button
              type="button"
              onClick={onAddAddress}
              className="inline-flex items-center gap-1 rounded-full bg-brand-100 px-3 py-1.5 text-sm font-semibold text-brand hover:bg-brand-200"
            >
              <Plus className="size-4" aria-hidden />
              {t("booking.addAddress")}
            </button>
          ) : null
        }
      >
        {addresses.length === 0 ? (
          <button
            type="button"
            onClick={onAddAddress}
            className={cn(
              "flex min-h-[10rem] flex-1 flex-col items-center justify-center rounded-2xl border-2 border-dashed border-line bg-brand-50 px-4 py-8 text-center transition-colors hover:border-brand hover:bg-white",
              errorField === "address" && "border-danger/60 bg-danger-soft",
            )}
          >
            <span className="mb-3 flex size-12 items-center justify-center rounded-2xl bg-white text-brand shadow-xs">
              <Plus className="size-5" aria-hidden />
            </span>
            <p className="text-sm font-semibold text-brand">{t("booking.addAddress")}</p>
            <p className="mt-1 text-sm text-ink-soft">{t("booking.noAddresses")}</p>
          </button>
        ) : (
          <div className="grid grid-cols-2 gap-3">
            {addresses.map((location) => {
              const active = location.id === selectedAddressId;
              return (
                <button
                  key={location.id}
                  type="button"
                  onClick={() => onSelectAddress(location)}
                  className={cn(
                    "flex min-h-[7.5rem] w-full flex-col rounded-2xl border p-4 text-start transition-all",
                    active
                      ? "border-brand bg-brand text-white shadow-soft shadow-brand/20"
                      : "border-line-soft bg-brand-50 text-ink hover:border-brand/40 hover:bg-white",
                  )}
                >
                  <p className="flex items-center gap-1.5 font-semibold">
                    {location.title || location.address}
                    {addresses[0]?.id === location.id ? (
                      <Star
                        className={cn(
                          "size-3.5",
                          active ? "fill-amber-300 text-amber-300" : "fill-amber-400 text-amber-400",
                        )}
                        aria-hidden
                      />
                    ) : null}
                  </p>
                  <p
                    className={cn(
                      "mt-2 line-clamp-2 text-sm",
                      active ? "text-white/80" : "text-ink-soft",
                    )}
                  >
                    {[location.address, location.city, location.country]
                      .filter(Boolean)
                      .join(" · ")}
                  </p>
                </button>
              );
            })}
          </div>
        )}
      </SectionCard>

      <SectionCard
        icon={CalendarIcon}
        title={t("booking.date")}
        dataOfferField="date"
        className={cn(
          "scroll-mt-28",
          errorField === "date" && "ring-2 ring-danger/60",
        )}
      >
        <div
          className={cn(
            "mb-4 rounded-2xl border px-4 py-3 transition-colors",
            selectedDate
              ? "border-brand/25 bg-brand-100"
              : "border-dashed border-line bg-brand-50",
            errorField === "date" && !selectedDate && "border-danger/60 bg-danger-soft",
          )}
        >
          <p className="text-xs font-medium text-ink-soft">
            {selectedDate ? t("booking.selectedDate") : t("booking.pickDateHint")}
          </p>
          <p className="mt-1 text-base font-bold text-brand">
            {selectedDate ? formatFullDate(selectedDate, locale) : "—"}
          </p>
        </div>

        <div className="mb-2 flex items-center justify-between gap-2">
          <p className="text-sm font-semibold text-ink">
            {t("booking.quickDates")}
          </p>
          <button
            type="button"
            onClick={() => setShowCalendar((open) => !open)}
            className="inline-flex items-center gap-1 rounded-full bg-brand-100 px-3 py-1.5 text-sm font-semibold text-brand transition-colors hover:bg-brand-200"
          >
            {showCalendar ? t("booking.hideCalendar") : t("booking.openCalendar")}
            <ChevronDown
              className={cn(
                "size-4 transition-transform duration-200",
                showCalendar && "rotate-180",
              )}
              aria-hidden
            />
          </button>
        </div>

        <div
          ref={stripRef}
          className="flex max-w-full gap-2 overflow-x-auto overscroll-x-contain pb-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden snap-x snap-mandatory"
          dir={isRtl ? "rtl" : "ltr"}
        >
          {quickDates.map((option) => {
            const active = dateKey === option.key;
            const label =
              option.offset === 0
                ? t("booking.today")
                : option.offset === 1
                  ? t("booking.tomorrow")
                  : formatWeekdayShort(option.date, locale);

            return (
              <button
                key={option.key}
                type="button"
                data-date-key={option.key}
                onClick={() => handleSelectDate(option.date)}
                aria-pressed={active}
                className={cn(
                  "flex h-[4.75rem] w-[4.25rem] shrink-0 snap-center flex-col items-center justify-center rounded-2xl border px-1.5 transition-all",
                  active
                    ? "border-brand bg-brand text-white shadow-soft shadow-brand/20"
                    : "border-line-soft bg-white text-ink hover:border-brand/40 hover:bg-brand-50",
                )}
              >
                <span
                  className={cn(
                    "max-w-full truncate text-[11px] font-medium",
                    active ? "text-white/80" : "text-ink-soft",
                  )}
                >
                  {label}
                </span>
                <span className="mt-1 text-xl font-bold leading-none tabular-nums">
                  {formatDayNumber(option.date, locale)}
                </span>
              </button>
            );
          })}
        </div>

        {showCalendar ? (
          <div
            className="mt-4 flex animate-in fade-in-0 slide-in-from-top-2 justify-center rounded-2xl border border-line-soft bg-white p-4 shadow-[0_8px_24px_rgba(20,48,135,0.06)] duration-200"
            dir={isRtl ? "rtl" : "ltr"}
          >
            <Calendar
              mode="single"
              locale={isRtl ? arSA : enUS}
              dir={isRtl ? "rtl" : "ltr"}
              selected={selectedDate}
              month={calendarMonth}
              onMonthChange={setCalendarMonth}
              onSelect={(date) => {
                if (!date) return;
                handleSelectDate(date);
              }}
              disabled={{ before: today, after: maxDate }}
              className="mx-auto bg-transparent [--cell-size:2.75rem]"
              classNames={{
                root: "mx-auto w-fit",
                months: "relative mx-auto flex justify-center",
                month: "mx-auto w-fit gap-3",
                nav: "absolute inset-x-0 top-0 z-10 flex h-11 w-full items-center justify-between",
                button_previous:
                  "z-10 inline-flex size-[2.75rem] items-center justify-center rounded-xl border border-line-soft bg-white p-0 text-brand hover:bg-brand-100 rtl:[&>svg]:rotate-180",
                button_next:
                  "z-10 inline-flex size-[2.75rem] items-center justify-center rounded-xl border border-line-soft bg-white p-0 text-brand hover:bg-brand-100 rtl:[&>svg]:rotate-180",
                month_caption:
                  "relative mx-auto flex h-11 w-full items-center justify-center px-12",
                caption_label: "text-center text-base font-bold text-brand",
                weekdays: "flex w-full justify-center",
                weekday:
                  "flex size-[2.75rem] items-center justify-center rounded-md text-center text-[0.75rem] font-semibold text-[#7b879c]",
                week: "mt-2 flex w-full justify-center",
                day: "relative flex size-[2.75rem] items-center justify-center p-0 text-center group/day select-none",
                today: "rounded-xl bg-brand-100 text-brand",
                selected: "rounded-xl bg-brand text-white",
              }}
            />
          </div>
        ) : null}
      </SectionCard>

      <SectionCard
        icon={Clock}
        title={t("booking.time")}
        dataOfferField="time"
        className={cn(
          "scroll-mt-28",
          errorField === "time" && "ring-2 ring-danger/60",
        )}
      >
        <div className="grid grid-cols-2 gap-3">
          {OFFER_TIME_SLOTS.map((slot) => {
            const past = Boolean(dateKey && isSlotInPast(dateKey, slot, clockOffset));
            return (
              <ChoiceTile
                key={slot}
                active={time === slot}
                disabled={past}
                onClick={() => onSelectTime(slot)}
                className="min-h-[3.75rem] items-center"
              >
                <span className="w-full text-center text-base font-bold">
                  {formatTimeLabel(slot, locale)}
                </span>
              </ChoiceTile>
            );
          })}
          <label
            className={cn(
              "flex min-h-[3.75rem] w-full cursor-pointer flex-col items-center justify-center rounded-2xl border px-4 py-3",
              time && !isPresetTime
                ? "border-brand bg-brand text-white shadow-soft shadow-brand/20"
                : "border-line-soft bg-brand-50 text-ink",
            )}
          >
            <span className={cn("text-xs font-medium", time && !isPresetTime ? "text-white/80" : "text-ink-soft")}>
              {t("booking.customTime")}
            </span>
            <input
              type="time"
              value={time && !isPresetTime ? time : ""}
              onChange={(event) => {
                if (event.target.value) onSelectTime(event.target.value);
              }}
              className="mt-0.5 w-full bg-transparent text-center text-sm font-bold outline-none [color-scheme:inherit]"
            />
          </label>
        </div>
        <p className="mt-4 text-xs leading-relaxed text-ink-soft">
          {t("booking.sessionLength")}
        </p>
      </SectionCard>

      <SectionCard
        icon={StickyNote}
        title={
          <span className="flex flex-wrap items-baseline gap-2">
            {t("booking.notes")}
            <span className="text-sm font-normal text-ink-soft">
              {t("booking.optional")}
            </span>
          </span>
        }
        className="md:col-span-2"
      >
        <div className="mb-4 grid grid-cols-2 gap-3 sm:grid-cols-3">
          {NOTE_TAGS.map((tag) => {
            const label = locale === "ar" ? tag.ar : tag.en;
            const active = notes
              .split(/\r?\n/)
              .map((line) => line.trim())
              .includes(label);
            return (
              <ChoiceTile
                key={tag.en}
                active={active}
                onClick={() => onNotesChange(toggleNoteTag(notes, label))}
                className="min-h-[3.5rem] items-center"
              >
                <span className="w-full text-center text-sm font-semibold">{label}</span>
              </ChoiceTile>
            );
          })}
        </div>
        <textarea
          value={notes}
          maxLength={NOTES_MAX_LENGTH}
          onChange={(event) =>
            onNotesChange(event.target.value.slice(0, NOTES_MAX_LENGTH))
          }
          placeholder={t("booking.notesPlaceholder")}
          rows={4}
          className="w-full rounded-2xl border border-line-soft bg-brand-50 px-4 py-3 text-sm outline-none transition-colors placeholder:text-ink-subtle focus:border-brand focus:bg-white focus:ring-2 focus:ring-brand/15"
        />
        <p className="mt-2 text-end text-xs text-ink-soft">
          {notes.length}/{NOTES_MAX_LENGTH}
        </p>
      </SectionCard>
    </div>
  );
}
