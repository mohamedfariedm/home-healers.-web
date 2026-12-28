"use client";
import { useState, useEffect } from "react";
import { flushSync } from "react-dom";
import Image from "next/image";
import { Search, ArrowRight, Upload, X } from "lucide-react";
import { toast } from "sonner";
import { sortSaudiFirst } from "@/lib/saudi-nationality";
import { useTranslation } from "@/lib/i18n/client";
import type { BookingData, Category, Service, Location } from "@/types/booking";
import { useRouter } from "next/navigation";
import ClientAPI from "@/lib/api";
import dynamic from "next/dynamic";
import { toSecureMediaUrl } from "@/lib/image-url";

const LocationPickerModal = dynamic(
  () => import("../modals/location-picker-modal"),
);
import { getPackageCategoryList } from "@/lib/package-categories";
import { localizedName } from "@/lib/offers";
import { persistBookingAccess } from "@/lib/checkout-storage";
import {
  defaultIdentityType,
  extractGuestIdentityError,
  guestIdentityPayload,
  identityValidationMessage,
  validateIdentity,
} from "@/lib/booking-identity";
import IdentityFields from "@/components/booking/IdentityFields";
import { GTM_EVENTS, trackEvent } from "@/lib/gtm";
import {
  quickBookingPayPath,
  saveQuickBookingCheckout,
} from "@/lib/quick-booking-checkout";
import BookingStepNav from "../booking-step-nav";

/* ------------------------------------------------------------------ */
/* -------------------------- COMPONENT ------------------------------ */
/* ------------------------------------------------------------------ */
export default function Step1SpecialtySelection({
  categoriesData,
  servicesData,
  countriesData,
  statesData,
  nationalitiesData,
  bookingData,
  updateBookingData,
  onNext,
  showServiceSelection = false,
  locale = "ar",
}: Step1Props) {
  const { t } = useTranslation("booking");
  const router = useRouter();

  /* --------------------- STATE --------------------- */
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedType, setSelectedType] = useState<"category" | "service">(
    "category",
  );
  const [isQuickBookingOpen, setIsQuickBookingOpen] = useState(false);
  const [isLocationPickerOpen, setIsLocationPickerOpen] = useState(false);
  const [savedLocations, setSavedLocations] = useState<Location[]>([]);
  const [availableCities, setAvailableCities] = useState<
    { id: number; name: string }[]
  >([]);
  const [availableStates, setAvailableStates] = useState<
    { id: number; name: string }[]
  >([]);

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [identityError, setIdentityError] = useState<string | null>(null);

  const initialQuickForm = {
    pain_location: "",
    notes: "",
    attachments: [] as File[],
    is_guest: true,
    sub_total: 500,
    total_amount: 500,
    guest_info: {
      name: "",
      email: "",
      mobile: "",
      address: "",
      city: "",
      country: "",
      nationality: "",
      nationality_id: undefined as number | undefined,
      date_of_birth: "",
      gender: "male",
      national_id: "",
      identity_type: "national_id",
      blood_group: "",
      languages_spoken: "ar",
    },
    address_city: "",
    address_country: "",
    address_state: "",
    address_link: "",
  };

  const [quickForm, setQuickForm] = useState(initialQuickForm);

  const normalizeList = (raw: any): any[] => {
    if (!raw) return [];
    if (Array.isArray(raw)) return raw;
    if (Array.isArray(raw.data)) return raw.data;
    return [];
  };

  const isPublished = (item: any) =>
    item.status === "Published" ||
    item.status === "1" ||
    item.status === 1 ||
    item.status == null;

  const nationalityOptions: { id: number; name: string }[] = sortSaudiFirst(
    normalizeList(nationalitiesData).map((n: any) => ({
      id: n.id,
      name: localizedName(n.name, locale) || (typeof n.name === "string" ? n.name : ""),
    })),
  );

  const geoLabel = (item: any) =>
    localizedName(item?.name, locale) ||
    (typeof item?.name === "string" ? item.name : "");

  const countries = normalizeList(countriesData).filter(isPublished);
  const allStates = normalizeList(statesData).filter(isPublished);

  /* ------------------- LOAD SAVED LOCATIONS ------------------- */
  useEffect(() => {
    const stored = localStorage.getItem("quickBookingSavedLocations");
    if (stored) setSavedLocations(JSON.parse(stored));
  }, []);

  /* Match tab to pre-filled booking (e.g. defaults from parent) */
  useEffect(() => {
    if (!showServiceSelection) {
      setSelectedType("category");
      return;
    }
    if (bookingData.selectedService) {
      setSelectedType("service");
      return;
    }
    if (bookingData.selectedCategory && servicesData?.data?.length) {
      const hasServicesForCategory = servicesData.data.some(
        (s: Service) => s.category?.id === bookingData.selectedCategory?.id
      );
      setSelectedType(hasServicesForCategory ? "service" : "category");
    }
  }, [
    showServiceSelection,
    bookingData.selectedCategory?.id,
    bookingData.selectedService?.id,
    servicesData?.data,
  ]);

  const updateSavedLocations = (locations: Location[]) => {
    setSavedLocations(locations);
    localStorage.setItem(
      "quickBookingSavedLocations",
      JSON.stringify(locations),
    );
  };

  /* ------------------- FILTERS ------------------- */
  const allCategories: Category[] = categoriesData?.data ?? [];
  const packageScopedCategories = getPackageCategoryList(
    bookingData.selectedPackage,
    allCategories
  );
  const visibleCategories = packageScopedCategories ?? allCategories;

  const categoryLabel = (value: unknown) =>
    localizedName(value, locale) || (typeof value === "string" ? value : "");

  const filteredCategories =
    visibleCategories.filter((c: Category) =>
      categoryLabel(c.name)
        .toLowerCase()
        .includes(searchQuery.toLowerCase()),
    ) || [];

  const filteredServices =
    servicesData?.data?.filter(
      (s: Service) =>
        (bookingData.selectedCategory
          ? s.category?.id === bookingData.selectedCategory.id
          : true) &&
        (s.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
          s.description
            .replace(/<[^>]*>/g, "")
            .toLowerCase()
            .includes(searchQuery.toLowerCase())),
    ) || [];

  /* ------------------- HANDLERS ------------------- */
  const handleCategorySelect = (category: Category) => {
    flushSync(() => {
      updateBookingData({ selectedCategory: category, selectedService: null });
    });

    if (!showServiceSelection) {
      toast.success(
        `${t("step1.categorySelected")}: ${categoryLabel(category.name)}`,
      );
      onNext();
      return;
    }

    const catServices =
      servicesData?.data?.filter(
        (s: Service) => s.category?.id === category.id,
      ) || [];

    if (catServices.length) {
      setSelectedType("service");
      setSearchQuery("");
      toast.success(
        `${t("step1.categorySelected")}: ${categoryLabel(category.name)}`,
      );
    } else {
      toast.success(
        `${t("step1.categorySelected")}: ${categoryLabel(category.name)}`,
      );
      onNext();
    }
  };

  const handleServiceSelect = (service: Service) => {
    flushSync(() => {
      updateBookingData({
        selectedService: service,
        //@ts-ignore
        selectedCategory: service.category
          ? { id: service.category.id, name: service.category.name, services: [] }
          : null,
      });
    });
    onNext();
  };

  const categoryHasServices =
    showServiceSelection &&
    !!bookingData.selectedCategory &&
    (servicesData?.data ?? []).some(
      (s: Service) => s.category?.id === bookingData.selectedCategory?.id
    );

  const canContinueStep1 = showServiceSelection
    ? !!bookingData.selectedService ||
      (!!bookingData.selectedCategory && !categoryHasServices)
    : !!bookingData.selectedCategory;

  const handleContinueStep1 = () => {
    if (!canContinueStep1) return;
    onNext();
  };

  const handleBackToCategories = () => {
    setSelectedType("category");
    setSearchQuery("");
    updateBookingData({ selectedCategory: null, selectedService: null });
  };

  const removeAttachment = (i: number) =>
    setQuickForm((p) => ({
      ...p,
      attachments: p.attachments.filter((_, idx) => idx !== i),
    }));

  const resetLocationCascade = () => {
    setAvailableCities([]);
    setAvailableStates([]);
  };

  const handleCountryChange = (countryName: string) => {
    setQuickForm((p) => ({
      ...p,
      guest_info: {
        ...p.guest_info,
        country: countryName,
        city: "",
      },
      address_country: countryName,
      address_city: "",
      address_state: "",
    }));

    if (!countryName) {
      resetLocationCascade();
      return;
    }

    const selectedCountry = countries.find(
      (c: any) => geoLabel(c) === countryName,
    );
    const embeddedCities = (selectedCountry?.cities || [])
      .filter(isPublished)
      .map((city: any) => ({ ...city, name: geoLabel(city) }));
    setAvailableCities(embeddedCities);
    setAvailableStates([]);
  };

  const handleCityChange = (cityName: string) => {
    setQuickForm((p) => ({
      ...p,
      guest_info: { ...p.guest_info, city: cityName },
      address_city: cityName,
      address_state: "",
    }));

    if (cityName) {
      setAvailableStates(allStates);
    } else {
      setAvailableStates([]);
    }
  };

  const handleStateChange = (stateName: string) => {
    setQuickForm((p) => ({
      ...p,
      address_state: stateName,
    }));
  };

  const handleNationalityChange = (value: string) => {
    const selected = nationalityOptions.find(
      (option) => String(option.id) === value,
    );
    setQuickForm((p) => ({
      ...p,
      guest_info: {
        ...p.guest_info,
        nationality: selected?.name ?? "",
        nationality_id: selected?.id,
        identity_type: defaultIdentityType(selected?.id, selected?.name),
      },
    }));
  };

  /* ------------------- QUICK BOOKING SUBMIT ------------------- */
  const handleQuickBookingSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isSubmitting) return;

    if (!quickForm.guest_info.nationality.trim()) {
      toast.error(
        t("modals.addPatient.nationalityRequired") || "الجنسية مطلوبة",
      );
      return;
    }

    if (!quickForm.guest_info.country.trim() || !quickForm.guest_info.city.trim()) {
      toast.error(t("step1.city") + " / " + t("step1.country"));
      return;
    }

    const identityCode = validateIdentity({
      nationalityId: quickForm.guest_info.nationality_id,
      nationalityName: quickForm.guest_info.nationality,
      identityType: quickForm.guest_info.identity_type,
      nationalId: quickForm.guest_info.national_id,
    });
    if (identityCode) {
      const message = identityValidationMessage(identityCode, t);
      setIdentityError(message);
      toast.error(message);
      return;
    }
    setIdentityError(null);

    setIsSubmitting(true);

    try {
      const nationalityId = quickForm.guest_info.nationality_id;
      const payload = {
        pain_location: quickForm.pain_location,
        notes: quickForm.notes,
        is_guest: true,
        sub_total: quickForm.sub_total || 500,
        total_amount: quickForm.total_amount || 500,
        ...(nationalityId != null ? { nationality_id: nationalityId } : {}),
        guest_info: {
          name: quickForm.guest_info.name,
          email: quickForm.guest_info.email,
          mobile: quickForm.guest_info.mobile,
          address: quickForm.guest_info.address,
          city: quickForm.guest_info.city,
          country: quickForm.guest_info.country,
          nationality: quickForm.guest_info.nationality,
          ...(nationalityId != null
            ? {
                nationality_id: nationalityId,
                guest_nationality_id: nationalityId,
              }
            : {}),
          date_of_birth: quickForm.guest_info.date_of_birth,
          gender: quickForm.guest_info.gender,
          ...guestIdentityPayload({
            nationalityId,
            nationalityName: quickForm.guest_info.nationality,
            identityType: quickForm.guest_info.identity_type,
            nationalId: quickForm.guest_info.national_id,
          }),
          blood_group: quickForm.guest_info.blood_group,
          languages_spoken: quickForm.guest_info.languages_spoken,
        },
        address_city: quickForm.address_city,
        address_country: quickForm.address_country,
        address_state: quickForm.address_state,
        address_link: quickForm.address_link,
      };
      const res = await ClientAPI.createQueiqReservation(payload, locale);
      const fieldError = extractGuestIdentityError(res);
      if (fieldError) {
        setIdentityError(fieldError);
        toast.error(fieldError);
        return;
      }
      const created = Array.isArray(res?.data) ? res.data[0] : res?.data;

      if (res?.status === false || !created?.id) {
        toast.error(
          (typeof res?.message === "string" && res.message) ||
            t("step1.quickBookingFailed") ||
            "فشل الإرسال، حاول مرة أخرى.",
        );
        return;
      }

      if (!created.patient && created.client_id == null && !created.client) {
        toast.error(t("messages.reservationWithoutClient"));
        return;
      }

      toast.success(
        t("step1.quickBookingSuccess") || "تم إرسال طلب الحجز السريع بنجاح!",
      );
      setIsQuickBookingOpen(false);
      setQuickForm(initialQuickForm);
      resetLocationCascade();

      persistBookingAccess(created);
      saveQuickBookingCheckout({
        reservationId: created.id,
        created,
        guest: {
          name: quickForm.guest_info.name,
          email: quickForm.guest_info.email,
          mobile: quickForm.guest_info.mobile,
          address: quickForm.guest_info.address,
          city: quickForm.guest_info.city,
          country: quickForm.guest_info.country,
          nationality: quickForm.guest_info.nationality,
          nationality_id: nationalityId,
          date_of_birth: quickForm.guest_info.date_of_birth,
          gender: quickForm.guest_info.gender as "male" | "female",
          national_id: quickForm.guest_info.national_id,
          identity_type: quickForm.guest_info.identity_type,
          blood_group: quickForm.guest_info.blood_group,
        },
        location: {
          address: quickForm.guest_info.address,
          city: quickForm.address_city || quickForm.guest_info.city,
          country: quickForm.address_country || quickForm.guest_info.country,
          state: quickForm.address_state,
          link: quickForm.address_link,
        },
        healthInfo: {
          painLocation: quickForm.pain_location,
          notes: quickForm.notes,
        },
        updatedAt: Date.now(),
      });
      trackEvent(GTM_EVENTS.RESERVATION_CREATED, {
        reservation_id: created.id,
        source: "quick_booking",
      });
      router.push(quickBookingPayPath(locale, created.id));
    } catch (err) {
      console.error(err);
      toast.error(
        err instanceof Error && err.message
          ? err.message
          : t("messages.error"),
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  /* ------------------- LOCATION PICKER CALLBACK ------------------- */
  const handleLocationSaved = (
    loc: Location & {
      address_city?: string;
      address_state?: string;
      address_link?: string;
    },
  ) => {
    const countryName = loc.country ?? "";
    const cityName = loc.address_city ?? loc.city ?? "";
    const stateName = loc.address_state ?? loc.state ?? "";

    const selectedCountry = countries.find(
      (c: any) => geoLabel(c) === countryName,
    );
    const embeddedCities = (selectedCountry?.cities || [])
      .filter(isPublished)
      .map((city: any) => ({ ...city, name: geoLabel(city) }));
    setAvailableCities(embeddedCities);
    setAvailableStates(cityName ? allStates : []);

    setQuickForm((p) => ({
      ...p,
      address_city: cityName,
      address_country: countryName,
      address_state: stateName,
      address_link: loc.address_link ?? loc.link ?? "",
      guest_info: {
        ...p.guest_info,
        address: loc.address ?? p.guest_info.address,
        city: cityName,
        country: countryName,
      },
    }));

    toast.success(t("step3.locationSelected"));
    setIsLocationPickerOpen(false);
  };

  /* ------------------- UI HELPERS ------------------- */
  const isCategoriesEmpty = !visibleCategories.length;
  const isServicesEmpty =
    showServiceSelection &&
    (!servicesData?.data?.length ||
      (selectedType === "service" && filteredServices.length === 0));

  const showCategoryGrid =
    !isCategoriesEmpty && (selectedType === "category" || !showServiceSelection);
  const showServiceGrid =
    showServiceSelection && selectedType === "service" && !isServicesEmpty;

  /* ------------------------------------------------------------------ */
  return (
    <>
      {/* ====================== MAIN UI ====================== */}
      <div
        className="flex flex-col gap-6 rounded-4xl border border-line-soft bg-white p-4 shadow-card sm:p-6"
        data-tour="tour-specialty"
        data-booking-step
      >
        {/* Quick Booking Button */}
        <div className="flex flex-col gap-4 rounded-3xl border border-sky-200 bg-gradient-to-l from-sky-50 to-white p-4 sm:flex-row sm:items-center sm:justify-between sm:p-5">
          <div className="min-w-0 text-start">
            <h2 className="text-base font-semibold text-brand sm:text-lg">
              {t("step1.quickBooking")}
            </h2>
            <p className="mt-1 text-sm leading-6 text-ink-soft">
              {t("step1.quickBookingDescription") ||
                "أرسل حالتك وسنتواصل معك لتحديد الطبيب والموعد المناسب"}
            </p>
          </div>
          <button
            onClick={() => setIsQuickBookingOpen(true)}
            className="inline-flex min-h-11 shrink-0 items-center justify-center gap-2 rounded-xl bg-brand px-5 py-3 text-sm font-semibold text-white shadow-cta transition hover:bg-brand-950 active:scale-[0.98]"
          >
            {t("step1.quickBooking")}
            <ArrowRight className="h-4 w-4 rtl:rotate-180" />
          </button>
        </div>

        <div className="w-full h-px bg-brand-100" />

        {bookingData.selectedPackage && packageScopedCategories && (
          <div className="p-4 bg-sky-50 border border-sky-200 rounded-2xl text-sm text-brand">
            {t("step1.packageCategoryHint") ||
              "اختر التخصص المناسب ضمن باقتك:"}{" "}
            <span className="font-semibold">
              {bookingData.selectedPackage.name}
            </span>
          </div>
        )}

        {/* Tabs — service selection optional via showServiceSelection */}
        {showServiceSelection && (
          <div className="flex gap-4 mb-6">
            <button
              onClick={() => setSelectedType("category")}
              disabled={selectedType === "category"}
              className={`px-6 py-3 rounded-xl font-semibold transition-colors ${
                selectedType === "category"
                  ? "bg-sky text-white"
                  : "bg-brand-50 text-ink-soft hover:bg-brand-100"
              }`}
            >
              {t("step1.selectCategory")}
            </button>
            <button
              onClick={() => setSelectedType("service")}
              disabled={selectedType === "service"}
              className={`px-6 py-3 rounded-xl font-semibold transition-colors ${
                selectedType === "service"
                  ? "bg-sky text-white"
                  : "bg-brand-50 text-ink-soft hover:bg-brand-100"
              }`}
            >
              {t("step1.selectService")}
            </button>
          </div>
        )}

        {/* Back button */}
        {showServiceSelection &&
          selectedType === "service" &&
          bookingData.selectedCategory && (
          <button
            onClick={handleBackToCategories}
            className="flex items-center gap-2 text-sky-700 hover:text-sky-600 font-medium mb-4"
          >
            <ArrowRight className="w-5 h-5" />
            {t("step2.backToSpecialty")}
          </button>
        )}

        {/* Search */}
        <div className="relative">
          <input
            type="text"
            placeholder={t("step1.searchPlaceholder")}
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full rounded-2xl border border-line bg-brand-50 py-3.5 pe-4 ps-12 text-start text-sm outline-none transition placeholder:text-ink-subtle focus:border-sky focus:ring-2 focus:ring-sky/25"
          />
          <Search className="pointer-events-none absolute start-4 top-1/2 h-5 w-5 -translate-y-1/2 text-sky" />
        </div>

        {/* Empty states */}
        {selectedType === "category" && isCategoriesEmpty && (
          <div className="text-center p-6 text-ink-soft">
            {t("step1.noCategories") ||
              "لا توجد تخصصات متاحة حاليًا. حاول لاحقًا."}
          </div>
        )}
        {selectedType === "service" && isServicesEmpty && (
          <div className="text-center p-6 text-ink-soft">
            {t("step1.noServices") ||
              "لا توجد خدمات متاحة لهذا التخصص. يمكنك العودة لاختيار تخصص آخر."}
          </div>
        )}

        {/* Grid */}
        {(showCategoryGrid || showServiceGrid) && (
          <div>
            <h2 className="text-lg sm:text-xl font-bold leading-7 text-ink mb-6">
              {selectedType === "category" || !showServiceSelection
                ? t("step1.selectCategory")
                : t("step1.selectService")}
            </h2>

            {selectedType === "category" || !showServiceSelection ? (
              <div className="grid min-h-[280px] grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-3">
                {filteredCategories.map((c: Category) => {
                  const selected = bookingData.selectedCategory?.id === c.id;
                  return (
                  <button
                    key={c.id}
                    onClick={() => handleCategorySelect(c)}
                    className={`flex w-full items-center gap-4 rounded-2xl border p-4 text-start transition hover:-translate-y-0.5 hover:border-sky hover:shadow-[0_12px_28px_rgba(20,48,135,0.1)] ${
                      selected
                        ? "border-brand bg-brand-50 shadow-[0_8px_20px_rgba(20,48,135,0.08)]"
                        : "border-line-soft bg-white"
                    }`}
                  >
                    <div className="flex h-14 w-14 shrink-0 items-center justify-center overflow-hidden rounded-2xl bg-sky-100">
                      <Image
                        src={
                          toSecureMediaUrl(c.image?.[0]?.thumbnail) ||
                          toSecureMediaUrl(c.image?.[0]?.original) ||
                          "/assets/images/doctorMale.webp"
                        }
                        alt=""
                        width={56}
                        height={56}
                        className="h-14 w-14 object-cover"
                        quality={70}
                      />
                    </div>
                    <div className="min-w-0 flex-1">
                      <h3 className="truncate font-semibold text-ink">
                        {categoryLabel(c.name)}
                      </h3>
                      <p className="mt-1 text-sm text-ink-muted">
                        {t("step1.servicesCount", {
                          count: c.services?.length || 0,
                        })}
                      </p>
                    </div>
                    <ArrowRight
                      className={`h-4 w-4 shrink-0 rtl:rotate-180 ${
                        selected ? "text-brand" : "text-ink-subtle"
                      }`}
                      aria-hidden
                    />
                  </button>
                  );
                })}
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
                {filteredServices.map((s: Service) => (
                  <button
                    key={s.id}
                    onClick={() => handleServiceSelect(s)}
                    className={`rounded-2xl border p-5 text-start transition hover:-translate-y-0.5 hover:shadow-[0_12px_28px_rgba(20,48,135,0.1)] ${
                      bookingData.selectedService?.id === s.id
                        ? "border-sky bg-sky-100"
                        : "border-line-soft bg-white hover:border-sky"
                    }`}
                  >
                    <div className="flex flex-col gap-4">
                      <div className="flex h-12 w-12 items-center justify-center rounded-lg bg-sky-100">
                        <Image
                          src={
                            toSecureMediaUrl(s.icon?.[0]?.thumbnail) ||
                            toSecureMediaUrl(s.icon?.[0]?.original) ||
                            toSecureMediaUrl(s.image?.[0]?.thumbnail) ||
                            toSecureMediaUrl(s.image?.[0]?.original) ||
                            "/assets/images/doctorMale.webp"
                          }
                          alt={s.name}
                          width={24}
                          height={24}
                          className="h-6 w-6 object-cover"
                          quality={70}
                        />
                      </div>
                      <div>
                        <h3 className="font-semibold text-ink mb-2">
                          {s.name}
                        </h3>
                        <p className="text-sm text-ink-soft line-clamp-3">
                          {s.description.replace(/<[^>]*>/g, "")}
                        </p>
                        {s.category && (
                          <p className="text-xs text-sky-700 mt-2">
                            {categoryLabel(s.category.name)}
                          </p>
                        )}
                      </div>
                    </div>
                  </button>
                ))}
              </div>
            )}
          </div>
        )}

        {/* Selected summary */}
        {(bookingData.selectedCategory || bookingData.selectedService) && (
          <div className="p-4 bg-success-soft border border-success/30 rounded-2xl">
            <p className="text-success-strong font-semibold">
              {t("step1.selected") || "تم اختيار"}:{" "}
              {showServiceSelection &&
              bookingData.selectedService ? (
                <>
                  {bookingData.selectedService?.name} (
                  {t("step1.service") || "خدمة"})
                  {bookingData.selectedService?.category && (
                    <>
                      {" "}
                      - {t("step1.category")}:{" "}
                      {categoryLabel(
                        bookingData.selectedService.category.name,
                      )}
                    </>
                  )}
                </>
              ) : bookingData.selectedCategory ? (
                <>
                  {categoryLabel(bookingData.selectedCategory.name)} (
                  {t("step1.category") || "تخصص"})
                </>
              ) : null}
            </p>
          </div>
        )}

        <BookingStepNav
          showPrev={false}
          showNext={canContinueStep1}
          onNext={handleContinueStep1}
        />
      </div>

      {/* ==================== QUICK BOOKING MODAL ==================== */}
      {isQuickBookingOpen && (
        <div className="fixed inset-0 bg-brand-950/45 backdrop-blur-sm flex items-end sm:items-center justify-center z-[9999] sm:p-4">
          <div className="bg-white rounded-t-4xl sm:rounded-3xl shadow-lift w-full sm:max-w-2xl lg:max-w-3xl max-h-[92dvh] sm:max-h-[90vh] overflow-y-auto animate-sheet-up sm:animate-none">
            {/* Header */}
            <div className="sticky top-0 bg-white/95 backdrop-blur p-4 sm:p-6 border-b border-line-soft flex justify-between items-center z-10">
              <h2 className="text-lg sm:text-xl font-bold text-ink">
                {t("step1.quickBooking")}
              </h2>
              <button
                onClick={() => setIsQuickBookingOpen(false)}
                className="w-9 h-9 sm:w-10 sm:h-10 flex items-center justify-center rounded-full bg-brand-50 text-ink-muted hover:bg-brand-100 hover:text-ink-soft transition-colors"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form
              onSubmit={handleQuickBookingSubmit}
              className="p-4 sm:p-6 space-y-5 sm:space-y-6"
            >
              {/* Pain & Notes Section */}
              <div className="bg-surface-subtle p-4 sm:p-5 rounded-2xl border border-line-soft">
                <h3 className="text-base sm:text-lg font-semibold text-ink mb-4 flex items-center gap-2">
                  <span className="w-6 h-6 sm:w-7 sm:h-7 bg-brand text-white rounded-full flex items-center justify-center text-xs sm:text-sm font-bold">
                    1
                  </span>
                  {t("step1.medicalInfo") || "المعلومات الطبية"}
                </h3>
                <div className="space-y-4">
                  <div>
                    <label className="block text-sm font-semibold text-ink-soft mb-1.5">
                      {t("step1.painLocation")} *
                    </label>
                    <input
                      type="text"
                      required
                      placeholder={
                        t("step1.painLocationPlaceholder") ||
                        "مثال: أسفل الظهر – الركبة – الرقبة"
                      }
                      value={quickForm.pain_location}
                      onChange={(e) =>
                        setQuickForm((p) => ({
                          ...p,
                          pain_location: e.target.value,
                        }))
                      }
                      className="w-full h-11 sm:h-12 px-4 border border-line rounded-xl text-start focus:outline-none focus:ring-2 focus:ring-sky/40 focus:border-sky placeholder:text-ink-subtle transition-all"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-semibold text-ink-soft mb-1.5">
                      {t("step1.notes")} *
                    </label>
                    <textarea
                      rows={3}
                      required
                      placeholder={
                        t("step1.notesPlaceholder") ||
                        "اكتب وصف دقيق للحالة – متى بدأ الألم – ما الذى يسببه – الأدوية الحالية..."
                      }
                      value={quickForm.notes}
                      onChange={(e) =>
                        setQuickForm((p) => ({ ...p, notes: e.target.value }))
                      }
                      className="w-full px-4 py-3 border border-line rounded-xl text-start focus:outline-none focus:ring-2 focus:ring-sky/40 focus:border-sky placeholder:text-ink-subtle transition-all resize-none"
                    />
                  </div>
                </div>
              </div>

              {/* Personal Info Section */}
              <div className="bg-surface-subtle p-4 sm:p-5 rounded-2xl border border-line-soft">
                <h3 className="text-base sm:text-lg font-semibold text-ink mb-4 flex items-center gap-2">
                  <span className="w-6 h-6 sm:w-7 sm:h-7 bg-brand text-white rounded-full flex items-center justify-center text-xs sm:text-sm font-bold">
                    2
                  </span>
                  {t("step1.personalInfo") || "المعلومات الشخصية"}
                </h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  {/* Full Name */}
                  <div>
                    <label className="block text-sm font-semibold text-ink-soft mb-1.5">
                      {t("step1.name")} *
                    </label>
                    <input
                      type="text"
                      required
                      placeholder={
                        t("step1.namePlaceholder") || "أدخل اسم المريض"
                      }
                      value={quickForm.guest_info.name}
                      onChange={(e) =>
                        setQuickForm((p) => ({
                          ...p,
                          guest_info: { ...p.guest_info, name: e.target.value },
                        }))
                      }
                      className="w-full h-11 sm:h-12 px-4 border border-line rounded-xl text-start focus:outline-none focus:ring-2 focus:ring-sky/40 focus:border-sky placeholder:text-ink-subtle transition-all"
                    />
                  </div>

                  {/* Email */}
                  <div>
                    <label className="block text-sm font-semibold text-ink-soft mb-1.5">
                      {t("step1.email")} *
                    </label>
                    <input
                      type="email"
                      required
                      placeholder="example@email.com"
                      value={quickForm.guest_info.email}
                      onChange={(e) =>
                        setQuickForm((p) => ({
                          ...p,
                          guest_info: {
                            ...p.guest_info,
                            email: e.target.value,
                          },
                        }))
                      }
                      className="w-full h-11 sm:h-12 px-4 border border-line rounded-xl text-start focus:outline-none focus:ring-2 focus:ring-sky/40 focus:border-sky placeholder:text-ink-subtle transition-all"
                    />
                  </div>

                  {/* Mobile */}
                  <div>
                    <label className="block text-sm font-semibold text-ink-soft mb-1.5">
                      {t("step1.mobile")} *
                    </label>
                    <input
                      type="tel"
                      required
                      placeholder="05xxxxxxxx"
                      value={quickForm.guest_info.mobile}
                      onChange={(e) =>
                        setQuickForm((p) => ({
                          ...p,
                          guest_info: {
                            ...p.guest_info,
                            mobile: e.target.value,
                          },
                        }))
                      }
                      className="w-full h-11 sm:h-12 px-4 border border-line rounded-xl text-start focus:outline-none focus:ring-2 focus:ring-sky/40 focus:border-sky placeholder:text-ink-subtle transition-all"
                    />
                  </div>

                  {/* Nationality */}
                  <div>
                    <label className="block text-sm font-semibold text-ink-soft mb-1.5">
                      {t("step1.nationality")} *
                    </label>
                    <select
                      required
                      value={
                        quickForm.guest_info.nationality_id != null
                          ? String(quickForm.guest_info.nationality_id)
                          : ""
                      }
                      onChange={(e) => handleNationalityChange(e.target.value)}
                      className="w-full h-11 sm:h-12 px-4 border border-line rounded-xl text-start focus:outline-none focus:ring-2 focus:ring-sky/40 focus:border-sky bg-white transition-all appearance-none cursor-pointer"
                    >
                      <option value="">
                        {t("step1.nationalityPlaceholder") || "اختر الجنسية"}
                      </option>
                      {nationalityOptions.map((nat) => (
                        <option key={nat.id} value={String(nat.id)}>
                          {nat.name}
                        </option>
                      ))}
                    </select>
                  </div>

                  {/* Date of Birth */}
                  <div>
                    <label className="block text-sm font-semibold text-ink-soft mb-1.5">
                      {t("step1.dateOfBirth")}
                    </label>
                    <input
                      type="date"
                      value={quickForm.guest_info.date_of_birth}
                      onChange={(e) =>
                        setQuickForm((p) => ({
                          ...p,
                          guest_info: {
                            ...p.guest_info,
                            date_of_birth: e.target.value,
                          },
                        }))
                      }
                      className="w-full h-11 sm:h-12 px-4 border border-line rounded-xl text-start focus:outline-none focus:ring-2 focus:ring-sky/40 focus:border-sky transition-all"
                    />
                  </div>

                  {/* Gender */}
                  <div>
                    <label className="block text-sm font-semibold text-ink-soft mb-1.5">
                      {t("step1.gender")}
                    </label>
                    <select
                      value={quickForm.guest_info.gender}
                      onChange={(e) =>
                        setQuickForm((p) => ({
                          ...p,
                          guest_info: {
                            ...p.guest_info,
                            gender: e.target.value as "male" | "female",
                          },
                        }))
                      }
                      className="w-full h-11 sm:h-12 px-4 border border-line rounded-xl text-start focus:outline-none focus:ring-2 focus:ring-sky/40 focus:border-sky bg-white transition-all appearance-none cursor-pointer"
                    >
                      <option value="">{t("step1.select") || "اختر"}</option>
                      <option value="male">{t("step1.male") || "ذكر"}</option>
                      <option value="female">
                        {t("step1.female") || "أنثى"}
                      </option>
                    </select>
                  </div>

                  <div className="sm:col-span-2">
                    <IdentityFields
                      nationalityId={quickForm.guest_info.nationality_id}
                      nationalityName={quickForm.guest_info.nationality}
                      identityType={quickForm.guest_info.identity_type}
                      nationalId={quickForm.guest_info.national_id}
                      onIdentityTypeChange={(type) => {
                        setIdentityError(null);
                        setQuickForm((p) => ({
                          ...p,
                          guest_info: {
                            ...p.guest_info,
                            identity_type: type,
                          },
                        }));
                      }}
                      onNationalIdChange={(value) => {
                        setIdentityError(null);
                        setQuickForm((p) => ({
                          ...p,
                          guest_info: {
                            ...p.guest_info,
                            national_id: value,
                          },
                        }));
                      }}
                      error={identityError}
                      labels={{
                        type: t("identity.type"),
                        number: t("identity.number"),
                        numberPlaceholder: t("identity.numberPlaceholder"),
                        types: {
                          national_id: t("identity.types.national_id"),
                          iqama: t("identity.types.iqama"),
                          gcc_id: t("identity.types.gcc_id"),
                          passport: t("identity.types.passport"),
                        },
                      }}
                      inputClassName="w-full h-11 sm:h-12 px-4 border border-line rounded-xl text-start focus:outline-none focus:ring-2 focus:ring-sky/40 focus:border-sky placeholder:text-ink-subtle transition-all"
                      selectClassName="w-full h-11 sm:h-12 px-4 border border-line rounded-xl text-start focus:outline-none focus:ring-2 focus:ring-sky/40 focus:border-sky bg-white transition-all appearance-none cursor-pointer"
                    />
                  </div>

                  {/* Blood Group */}
                  <div>
                    <label className="block text-sm font-semibold text-ink-soft mb-1.5">
                      {t("step1.bloodGroup")}
                    </label>
                    <select
                      value={quickForm.guest_info.blood_group}
                      onChange={(e) =>
                        setQuickForm((p) => ({
                          ...p,
                          guest_info: {
                            ...p.guest_info,
                            blood_group: e.target.value,
                          },
                        }))
                      }
                      className="w-full h-11 sm:h-12 px-4 border border-line rounded-xl text-start focus:outline-none focus:ring-2 focus:ring-sky/40 focus:border-sky bg-white transition-all appearance-none cursor-pointer"
                    >
                      <option value="">
                        {t("step1.selectBloodGroup") || "اختر فصيلة الدم"}
                      </option>
                      <option value="A+">A+</option>
                      <option value="A-">A-</option>
                      <option value="B+">B+</option>
                      <option value="B-">B-</option>
                      <option value="AB+">AB+</option>
                      <option value="AB-">AB-</option>
                      <option value="O+">O+</option>
                      <option value="O-">O-</option>
                    </select>
                  </div>
                </div>
              </div>

              {/* Address Section */}
              <div className="bg-surface-subtle p-4 sm:p-5 rounded-2xl border border-line-soft">
                <h3 className="text-base sm:text-lg font-semibold text-ink mb-4 flex items-center gap-2">
                  <span className="w-6 h-6 sm:w-7 sm:h-7 bg-brand text-white rounded-full flex items-center justify-center text-xs sm:text-sm font-bold">
                    3
                  </span>
                  {t("step1.addressInfo") || "معلومات العنوان"}
                </h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  {/* Address */}
                  <div className="sm:col-span-2">
                    <label className="block text-sm font-semibold text-ink-soft mb-1.5">
                      {t("step1.address")} *
                    </label>
                    <input
                      type="text"
                      required
                      placeholder="الحي – الشارع – رقم المبنى"
                      value={quickForm.guest_info.address}
                      onChange={(e) =>
                        setQuickForm((p) => ({
                          ...p,
                          guest_info: {
                            ...p.guest_info,
                            address: e.target.value,
                          },
                        }))
                      }
                      className="w-full h-11 sm:h-12 px-4 border border-line rounded-xl text-start focus:outline-none focus:ring-2 focus:ring-sky/40 focus:border-sky placeholder:text-ink-subtle transition-all"
                    />
                  </div>

                  {/* Country */}
                  <div>
                    <label className="block text-sm font-semibold text-ink-soft mb-1.5">
                      {t("step1.country")} *
                    </label>
                    <select
                      required
                      value={quickForm.guest_info.country}
                      onChange={(e) => handleCountryChange(e.target.value)}
                      className="w-full h-11 sm:h-12 px-4 border border-line rounded-xl text-start focus:outline-none focus:ring-2 focus:ring-sky/40 focus:border-sky bg-white transition-all appearance-none cursor-pointer"
                    >
                      <option value="">
                        {t("step1.countryPlaceholder") || "اختر الدولة"}
                      </option>
                      {countries.map((c: any) => (
                        <option key={c.id ?? geoLabel(c)} value={geoLabel(c)}>
                          {geoLabel(c)}
                        </option>
                      ))}
                      {quickForm.guest_info.country &&
                        !countries.some(
                          (c: any) => geoLabel(c) === quickForm.guest_info.country,
                        ) && (
                          <option value={quickForm.guest_info.country}>
                            {quickForm.guest_info.country}
                          </option>
                        )}
                    </select>
                  </div>

                  {/* City */}
                  <div>
                    <label className="block text-sm font-semibold text-ink-soft mb-1.5">
                      {t("step1.city")} *
                    </label>
                    <select
                      required
                      value={quickForm.guest_info.city}
                      onChange={(e) => handleCityChange(e.target.value)}
                      disabled={!quickForm.guest_info.country}
                      className="w-full h-11 sm:h-12 px-4 border border-line rounded-xl text-start focus:outline-none focus:ring-2 focus:ring-sky/40 focus:border-sky bg-white transition-all appearance-none cursor-pointer disabled:bg-brand-50 disabled:cursor-not-allowed"
                    >
                      <option value="">
                        {!quickForm.guest_info.country
                          ? t("step1.selectCountryFirst") ||
                            "اختر الدولة أولاً"
                          : availableCities.length === 0 &&
                              !quickForm.guest_info.city
                            ? t("step1.noCitiesAvailable") ||
                              "لا توجد مدن متاحة"
                            : t("step1.cityPlaceholder") || "اختر المدينة"}
                      </option>
                      {availableCities.map((city) => (
                        <option key={city.id ?? city.name} value={city.name}>
                          {city.name}
                        </option>
                      ))}
                      {quickForm.guest_info.city &&
                        !availableCities.some(
                          (c) => c.name === quickForm.guest_info.city,
                        ) && (
                          <option value={quickForm.guest_info.city}>
                            {quickForm.guest_info.city}
                          </option>
                        )}
                    </select>
                  </div>

                  {/* State / Area */}
                  <div>
                    <label className="block text-sm font-semibold text-ink-soft mb-1.5">
                      {t("step1.state") || "المنطقة / الولاية"}
                    </label>
                    <select
                      value={quickForm.address_state}
                      onChange={(e) => handleStateChange(e.target.value)}
                      disabled={!quickForm.guest_info.city}
                      className="w-full h-11 sm:h-12 px-4 border border-line rounded-xl text-start focus:outline-none focus:ring-2 focus:ring-sky/40 focus:border-sky bg-white transition-all appearance-none cursor-pointer disabled:bg-brand-50 disabled:cursor-not-allowed"
                    >
                      <option value="">
                        {!quickForm.guest_info.city
                          ? t("step1.selectCityFirst") || "اختر المدينة أولاً"
                          : availableStates.length === 0 &&
                              !quickForm.address_state
                            ? t("step1.noStatesAvailable") ||
                              "لا توجد مناطق متاحة"
                            : t("step1.statePlaceholder") || "اختر المنطقة"}
                      </option>
                      {availableStates.map((state) => (
                        <option key={state.id ?? state.name} value={state.name}>
                          {state.name}
                        </option>
                      ))}
                      {quickForm.address_state &&
                        !availableStates.some(
                          (s) => s.name === quickForm.address_state,
                        ) && (
                          <option value={quickForm.address_state}>
                            {quickForm.address_state}
                          </option>
                        )}
                    </select>
                  </div>

                  {/* Location Picker */}
                  <div className="sm:col-span-2">
                    <label className="block text-sm font-semibold text-ink-soft mb-1.5">
                      {t("step3.selectLocation")}
                    </label>
                    <div className="flex flex-col sm:flex-row gap-2">
                      <input
                        type="text"
                        placeholder="https://maps.google.com/?q=..."
                        value={quickForm.address_link}
                        readOnly
                        className="flex-1 h-11 sm:h-12 px-4 border border-line rounded-xl text-start bg-surface-subtle text-ink-soft focus:outline-none"
                      />
                      <button
                        type="button"
                        onClick={() => setIsLocationPickerOpen(true)}
                        className="h-11 sm:h-12 px-5 bg-brand text-white rounded-xl hover:bg-brand-950 transition-colors font-medium flex items-center justify-center gap-2 whitespace-nowrap"
                      >
                        <svg
                          xmlns="http://www.w3.org/2000/svg"
                          className="w-4 h-4"
                          viewBox="0 0 24 24"
                          fill="none"
                          stroke="currentColor"
                          strokeWidth="2"
                          strokeLinecap="round"
                          strokeLinejoin="round"
                        >
                          <path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z" />
                          <circle cx="12" cy="10" r="3" />
                        </svg>
                        {t("step3.selectLocation")}
                      </button>
                    </div>
                  </div>
                </div>
              </div>

              {/* Submit Buttons */}
              <div className="flex flex-col-reverse sm:flex-row justify-end gap-3 pt-4 border-t border-line-soft">
                <button
                  type="button"
                  onClick={() => setIsQuickBookingOpen(false)}
                  className="h-11 sm:h-12 px-6 border-2 border-line rounded-xl text-ink-soft font-medium hover:bg-surface-subtle transition-colors"
                >
                  {t("modals.addPatient.cancel")}
                </button>
                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="h-11 sm:h-12 px-8 bg-brand text-white rounded-xl font-semibold hover:bg-brand-950 disabled:opacity-60 disabled:cursor-not-allowed transition-all shadow-cta flex items-center justify-center gap-2"
                >
                  {isSubmitting ? (
                    <>
                      <svg
                        className="animate-spin h-5 w-5"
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
                      {t("step1.submitting") || "جاري الإرسال..."}
                    </>
                  ) : (
                    <>
                      <ArrowRight className="w-5 h-5 rotate-180" />
                      {t("step1.submit") || "إرسال الطلب"}
                    </>
                  )}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ==================== LOCATION PICKER MODAL ==================== */}
      <LocationPickerModal
        isOpen={isLocationPickerOpen}
        onClose={() => setIsLocationPickerOpen(false)}
        onSave={handleLocationSaved}
        savedLocations={savedLocations}
        updateSavedLocations={updateSavedLocations}
        countriesData={countriesData}
        statesData={statesData}
      />
    </>
  );
}

/* ------------------------------------------------------------------ */
/* -------------------------- TYPES & STYLES ------------------------ */
/* ------------------------------------------------------------------ */
interface Step1Props {
  categoriesData: any;
  servicesData: any;
  countriesData?: any;
  statesData?: any;
  nationalitiesData?: any;
  bookingData: BookingData;
  updateBookingData: (updates: Partial<BookingData>) => void;
  onNext: () => void;
  showServiceSelection?: boolean;
  locale?: string;
}

/* Form styles are now inline using Tailwind classes for better consistency */
