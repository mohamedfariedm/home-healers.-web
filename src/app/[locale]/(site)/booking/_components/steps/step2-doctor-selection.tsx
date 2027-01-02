"use client";
import { useState, useMemo, useEffect, useRef } from "react";
import {
  Search,
  Star,
  Clock,
  MapPin,
  Info,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Check,
  X,
  Gift,
  SlidersHorizontal,
} from "lucide-react";

const filterSelectClass =
  "h-11 w-full appearance-none rounded-xl border border-line-soft bg-white px-4 ps-4 pe-10 text-sm text-ink shadow-xs transition-all hover:border-sky/40 focus:border-sky focus:outline-none focus:ring-2 focus:ring-sky/25 cursor-pointer";

const filterLabelClass = "mb-1.5 block text-xs font-semibold tracking-wide text-ink-muted uppercase";
import Image from "next/image";
import { toast } from "sonner";
import { useTranslation } from "@/lib/i18n/client";
import { useSearchParams, useRouter, usePathname } from "next/navigation";
import type { BookingData, Category, Doctor, Package } from "@/types/booking";
import { doctorMatchesCategoryId } from "@/lib/doctor-matches-category";
import { getDoctorCityName, isDoctorInCity } from "@/lib/doctor-city";
import { getPackageCategoryList } from "@/lib/package-categories";
import { toSecureMediaUrl } from "@/lib/image-url";
import BookingStepNav from "../booking-step-nav";

// ===== Helpers for the new data shape =====
const isImageUrl = (url?: string | null) =>
  !!url && /\.(png|jpg|jpeg|gif|webp|svg)$/i.test(url);

const pickFirstImageFromServices = (services?: any[]) => {
  if (!Array.isArray(services)) return null;
  for (const srv of services) {
    const original = srv?.image?.[0]?.original as string | undefined;
    if (isImageUrl(original)) return original!;
  }
  return null;
};

const pickFirstImageFromAttachments = (attachments?: string | null) => {
  if (!attachments) return null;
  // attachments may be: "url1, url2, file.pdf"
  const parts = attachments.split(",").map((s) => s.trim());
  const firstImg = parts.find((p) => isImageUrl(p));
  return firstImg ?? null;
};

const toNum = (val: any, fallback = 0) => {
  const n = Number(val);
  return Number.isFinite(n) ? n : fallback;
};

const DOCTORS_PAGE_SIZE = 6;

interface Step2Props {
  doctorsData: any;
  packagesData: any;
  categoriesData?: { data?: Category[] };
  citiesData?: { data?: Array<{ id: number; name: string }> };
  bookingData: BookingData;
  updateBookingData: (updates: Partial<BookingData>) => void;
  onNext: () => void;
  onPrev: () => void;
  onOpenProfile: (doctor: Doctor) => void;
  isLoading: boolean;
  locale: string;
  sortCityId?: number;
}

export default function Step2DoctorSelection({
  doctorsData,
  packagesData,
  categoriesData,
  citiesData,
  bookingData,
  updateBookingData,
  onNext,
  onPrev,
  onOpenProfile,
  isLoading,
  locale,
  sortCityId,
}: Step2Props) {
  const { t } = useTranslation("booking");
  const [searchQuery, setSearchQuery] = useState("");
  const [currentPage, setCurrentPage] = useState(1);
  const [filtersOpen, setFiltersOpen] = useState(false);
  const resultsRef = useRef<HTMLDivElement>(null);
  const searchParams = useSearchParams();
  const router = useRouter();
  const pathname = usePathname();
  const genderFromUrlSynced = useRef(false);
  const citySelectRef = useRef<HTMLSelectElement>(null);
  const pendingCityFocus = useRef(false);
  const packagesScroller = useRef<HTMLDivElement>(null);
  const scrollPackages = (towardStart: boolean) => {
    const el = packagesScroller.current;
    if (!el) return;
    const rtl = locale !== "en";
    const sign = (towardStart ? -1 : 1) * (rtl ? -1 : 1);
    el.scrollBy({ left: sign * el.clientWidth * 0.9, behavior: "smooth" });
  };

  const hasCityFilter =
    bookingData.searchFilters.cityId !== "" &&
    bookingData.searchFilters.cityId != null;

  const selectedCityName = hasCityFilter
    ? (citiesData?.data ?? []).find(
        (c) => Number(c.id) === Number(bookingData.searchFilters.cityId)
      )?.name
    : null;

  const nearbyDoctorsCount = useMemo(() => {
    if (!hasCityFilter || sortCityId == null) return 0;
    const list: any[] = doctorsData?.data ?? [];
    return list.filter((doc) => isDoctorInCity(doc, sortCityId)).length;
  }, [doctorsData, hasCityFilter, sortCityId]);

  const activeFilterCount = [
    hasCityFilter,
    Boolean(bookingData.searchFilters.gender),
    Boolean(bookingData.searchFilters.experience),
    bookingData.selectedCategory?.id != null,
  ].filter(Boolean).length;

  const focusCitySelect = () => {
    pendingCityFocus.current = true;
    setFiltersOpen(true);
  };

  useEffect(() => {
    if (!filtersOpen || !pendingCityFocus.current) return;
    pendingCityFocus.current = false;
    citySelectRef.current?.scrollIntoView({ behavior: "smooth", block: "center" });
    citySelectRef.current?.focus();
  }, [filtersOpen]);

  const syncGenderToUrl = (gender: "" | "male" | "female") => {
    const params = new URLSearchParams(searchParams.toString());
    if (gender) params.set("gender", gender);
    else params.delete("gender");
    const qs = params.toString();
    router.replace(qs ? `${pathname}?${qs}` : pathname, { scroll: false });
  };

  useEffect(() => {
    if (genderFromUrlSynced.current) return;
    const urlGender = searchParams.get("gender");
    if (urlGender === "male" || urlGender === "female") {
      if (bookingData.searchFilters.gender !== urlGender) {
        updateBookingData({
          searchFilters: {
            ...bookingData.searchFilters,
            gender: urlGender,
          },
        });
      }
    }
    genderFromUrlSynced.current = true;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Build a robust image picker for the doctor
  const getDoctorImage = (doctor: any) => {
    // 1) doctor.image
    const doctorOriginal = doctor?.image?.[0]?.original as string | undefined;
    if (isImageUrl(doctorOriginal)) return doctorOriginal!;

    // 2) any service image
    // const fromService = pickFirstImageFromServices(doctor?.services);
    // if (fromService) return fromService;

    // // 3) upload_attachments (first imageish URL)
    // const fromAttachments = pickFirstImageFromAttachments(doctor?.upload_attachments);
    // if (fromAttachments) return fromAttachments;

    // 4) fallback
    if (doctor?.gender?.toLowerCase() === "male") {
      return "/assets/images/doctorMale.webp";
    }

    if (doctor?.gender?.toLowerCase() === "female") {
      return "/assets/images/doctorFemale.webp";
    }

    return "/assets/images/doctorMale.webp";
  };

  const handleSearch = (query: string) => {
    setSearchQuery(query);
    updateBookingData({
      searchFilters: {
        ...bookingData.searchFilters,
      },
    });
  };

  const handleFilterChange = (key: string, value: any) => {
    const nextFilters = {
      ...bookingData.searchFilters,
      [key]: value,
    };
    updateBookingData({ searchFilters: nextFilters });
    if (key === "gender") {
      syncGenderToUrl(value as "" | "male" | "female");
    }
    toast.info(t("step2.filtersUpdated"));
  };

  const allCategories: Category[] = categoriesData?.data ?? [];
  const packageScopedCategories = getPackageCategoryList(
    bookingData.selectedPackage,
    allCategories
  );
  const categories: Category[] = packageScopedCategories ?? allCategories;

  const handleCategoryFilterChange = (categoryIdStr: string) => {
    if (categoryIdStr === "") {
      updateBookingData({
        selectedCategory: null,
        selectedService: null,
        selectedDoctor: null,
      });
    } else {
      const cat = categories.find((c) => String(c.id) === categoryIdStr);
      if (cat) {
        updateBookingData({
          selectedCategory: cat,
          selectedService: null,
          selectedDoctor: null,
        });
      }
    }
    toast.info(t("step2.filtersUpdated"));
  };

  const handleDoctorSelect = (doctor: any) => {
    updateBookingData({ selectedDoctor: doctor });
    toast.success(`${t("step2.doctorSelected")}: ${doctor?.name ?? ""}`);
    onNext();
  };

const handlePackageSelect = (pkg: Package) => {
  const currentPkgId = bookingData.selectedPackage?.id ? Number(bookingData.selectedPackage.id) : null;
  const pkgId = Number(pkg.id);
  
  if (currentPkgId === pkgId) {
    updateBookingData({ 
      selectedPackage: null,
      sessionsCount: 1,
      selectedCategory: null,
      selectedService: null,
    });
    toast.info(`${t("step2.packageUnselected")}: ${pkg.name}`);
    return;
  }

  const packageCategories = getPackageCategoryList(pkg, allCategories);
  const updates: Partial<BookingData> = {
    selectedPackage: pkg,
    sessionsCount: pkg.sessions_count || 1,
    selectedService: null,
  };

  if (packageCategories?.length === 1) {
    updates.selectedCategory = packageCategories[0];
  } else if (packageCategories && packageCategories.length > 1) {
    const stillValid = packageCategories.some(
      (c) => c.id === bookingData.selectedCategory?.id
    );
    if (!stillValid) {
      updates.selectedCategory = null;
    }
  }

  updateBookingData(updates);
  toast.success(`${t("step2.packageSelected")}: ${pkg.name}`);
};

  // Main filtering
  const filteredDoctors = useMemo(() => {
    const list: any[] = doctorsData?.data ?? [];
    if (!Array.isArray(list)) return [];

    const q = searchQuery.trim().toLowerCase();

    const selectedCategory = bookingData?.selectedCategory;
    const categoryId = selectedCategory?.id;

    
    const expFilter = bookingData?.searchFilters?.experience
      ? parseInt(String(bookingData.searchFilters.experience))
      : null;

    return list.filter((doc) => {
      // --- Text search (name / clinic_name) ---
      const name = String(doc?.name ?? "").toLowerCase();
      const clinic = String(doc?.clinic_name ?? "").toLowerCase();
      const matchesSearch = q === "" || name.includes(q) || clinic.includes(q);

      // --- Experience filter (>= expFilter) ---
      const exp = toNum(doc?.experience, 0);
      const matchesExp = !expFilter || exp >= expFilter;

      // --- Step 1: always by selected category id (not selected service id) ---
      let matchesStep1 = true;
      if (categoryId != null && selectedCategory) {
        matchesStep1 = doctorMatchesCategoryId(doc, categoryId);
      }

      return matchesSearch && matchesExp && matchesStep1;
    });
  }, [doctorsData, searchQuery, bookingData]);

  useEffect(() => {
    setCurrentPage(1);
  }, [
    searchQuery,
    bookingData.searchFilters.cityId,
    bookingData.searchFilters.gender,
    bookingData.searchFilters.experience,
    bookingData.selectedCategory?.id,
  ]);

  const totalPages = Math.max(
    1,
    Math.ceil(filteredDoctors.length / DOCTORS_PAGE_SIZE),
  );

  useEffect(() => {
    setCurrentPage((page) => Math.min(page, totalPages));
  }, [totalPages]);

  const paginatedDoctors = useMemo(() => {
    const start = (currentPage - 1) * DOCTORS_PAGE_SIZE;
    return filteredDoctors.slice(start, start + DOCTORS_PAGE_SIZE);
  }, [filteredDoctors, currentPage]);

  const resultsFrom =
    filteredDoctors.length === 0
      ? 0
      : (currentPage - 1) * DOCTORS_PAGE_SIZE + 1;
  const resultsTo = Math.min(
    currentPage * DOCTORS_PAGE_SIZE,
    filteredDoctors.length,
  );

  const visiblePages = Array.from({ length: totalPages }, (_, index) => index + 1).filter(
    (page) =>
      page === 1 ||
      page === totalPages ||
      Math.abs(page - currentPage) <= 1,
  );

  const goToPage = (page: number) => {
    const next = Math.min(Math.max(page, 1), totalPages);
    setCurrentPage(next);
    resultsRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
  };

  const isDoctorsEmpty = !doctorsData?.data?.length || !filteredDoctors.length;
  const isPackagesEmpty = !packagesData?.data?.length;

  return (
    <div className="flex flex-col gap-5" data-booking-step>
      {/* City selection guide — shown until the client picks a city */}
      {!hasCityFilter && (citiesData?.data?.length ?? 0) > 0 && (
        <div
          className="flex flex-col gap-3 rounded-2xl border border-sky/30 bg-sky-100/80 px-4 py-3 sm:flex-row sm:items-center sm:justify-between"
          role="status"
        >
          <div className="flex items-center gap-3">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-sky">
              <MapPin className="h-4 w-4 text-white" aria-hidden />
            </div>
            <div>
              <h3 className="font-semibold text-brand">
                {t("step2.cityGuideTitle")}
              </h3>
              <p className="text-sm text-ink-soft">
                {t("step2.cityGuideDescription")}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={focusCitySelect}
            className="min-h-10 shrink-0 rounded-xl bg-brand px-4 py-2 text-sm font-semibold text-white shadow-cta hover:bg-brand-950"
          >
            {t("step2.cityGuideCta")}
          </button>
        </div>
      )}

      {hasCityFilter && selectedCityName && (
        <div
          className="flex flex-wrap items-center gap-2 rounded-2xl border border-success/30 bg-success-soft px-4 py-3 text-sm font-medium text-success-strong"
          role="status"
        >
          <Info className="w-4 h-4 shrink-0" aria-hidden />
          <span>{t("step2.citySelectedHint", { city: selectedCityName })}</span>
          {nearbyDoctorsCount > 0 && (
            <span className="text-success-strong/80">
              · {t("step2.nearbyDoctorsCount", { count: nearbyDoctorsCount })}
            </span>
          )}
        </div>
      )}

      <div
        dir="ltr"
        className="flex flex-col gap-5 lg:flex-row lg:items-start"
      >
        <aside
          dir={locale === "en" ? "ltr" : "rtl"}
          className="order-1 w-full shrink-0 lg:sticky lg:top-24 lg:order-2 lg:w-[300px] lg:self-start xl:w-[340px]"
        >
      {/* Search & Filters */}
      <div
        className="overflow-hidden rounded-3xl border border-line-soft bg-white shadow-soft lg:max-h-[calc(100vh-7rem)] lg:overflow-y-auto"
        data-tour="tour-doctor-filters"
      >
        {/* Search */}
        <div className="border-b border-line-soft bg-gradient-to-l from-sky-100/80 to-white px-4 py-4 sm:px-5">
          <label htmlFor="doctor-search" className={filterLabelClass}>
            {t("step2.searchLabel")}
          </label>
          <div className="relative">
            <input
              id="doctor-search"
              type="text"
              placeholder={t("step2.searchPlaceholder")}
              value={searchQuery}
              onChange={(e) => handleSearch(e.target.value)}
              className="h-12 w-full rounded-xl border border-line-soft bg-white pe-12 ps-4 text-sm shadow-xs transition-all placeholder:text-ink-subtle hover:border-sky/40 focus:border-sky focus:outline-none focus:ring-2 focus:ring-sky/25"
              aria-label={t("step2.searchLabel")}
            />
            <span className="pointer-events-none absolute end-3 top-1/2 flex h-8 w-8 -translate-y-1/2 items-center justify-center rounded-lg bg-sky-100 text-sky">
              <Search className="h-4 w-4" aria-hidden />
            </span>
          </div>
        </div>

        <button
          type="button"
          aria-expanded={filtersOpen}
          aria-controls="doctor-filters-panel"
          aria-label={t("step2.toggleFilters")}
          onClick={() => setFiltersOpen((open) => !open)}
          className="flex w-full items-center justify-between gap-3 px-4 py-3 text-start transition hover:bg-sky-100/70 sm:px-5"
        >
          <span className="inline-flex items-center gap-2 text-sm font-semibold text-brand">
            <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-sky-100">
              <SlidersHorizontal className="h-4 w-4 text-sky" aria-hidden />
            </span>
            {t("step2.filters")}
            {activeFilterCount > 0 ? (
              <span className="rounded-full bg-sky px-2 py-0.5 text-[11px] font-bold text-white">
                {activeFilterCount}
              </span>
            ) : null}
          </span>
          <span className="inline-flex items-center gap-1 text-xs font-medium text-ink-muted">
            {filtersOpen ? t("step2.hideAdvancedFilters") : t("step2.showAdvancedFilters")}
            <ChevronDown
              className={`h-4 w-4 transition-transform ${filtersOpen ? "rotate-180" : ""}`}
              aria-hidden
            />
          </span>
        </button>

        {filtersOpen ? (
        <div id="doctor-filters-panel" className="border-t border-line-soft p-4 sm:p-5">
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-1">
            {/* City */}
            <div
              className={`${
                !hasCityFilter ? "rounded-2xl bg-sky-100/60 p-3 ring-1 ring-sky/30" : ""
              }`}
            >
              <label
                htmlFor="doctor-city-filter"
                className={`${filterLabelClass} ${
                  !hasCityFilter ? "!text-brand" : ""
                }`}
              >
                <span className="inline-flex items-center gap-1">
                  <MapPin className="h-3.5 w-3.5" />
                  {t("step2.citySort")}
                  {!hasCityFilter && <span className="text-sky">*</span>}
                </span>
              </label>
              <div className="relative">
                <select
                  id="doctor-city-filter"
                  ref={citySelectRef}
                  value={
                    bookingData.searchFilters.cityId === ""
                      ? ""
                      : String(bookingData.searchFilters.cityId)
                  }
                  onChange={(e) =>
                    handleFilterChange(
                      "cityId",
                      e.target.value === "" ? "" : Number(e.target.value)
                    )
                  }
                  className={`${filterSelectClass} ${
                    !hasCityFilter
                      ? "!border-sky/60 !bg-white !ring-2 !ring-sky/20"
                      : ""
                  }`}
                  aria-label={t("step2.citySort")}
                  aria-describedby={!hasCityFilter ? "city-filter-hint" : undefined}
                >
                  <option value="">{t("step2.allCities")}</option>
                  {(citiesData?.data ?? []).map((city) => (
                    <option key={city.id} value={String(city.id)}>
                      {city.name}
                    </option>
                  ))}
                </select>
                <ChevronDown
                  className="pointer-events-none absolute end-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-subtle"
                  aria-hidden
                />
              </div>
              {!hasCityFilter && (
                <p id="city-filter-hint" className="mt-1.5 text-xs leading-snug text-sky-700">
                  {t("step2.cityFilterHint")}
                </p>
              )}
            </div>

            {/* Gender */}
            <div>
              <label htmlFor="doctor-gender-filter" className={filterLabelClass}>
                {t("step2.genderPreference")}
              </label>
              <div className="relative">
                <select
                  id="doctor-gender-filter"
                  value={bookingData.searchFilters.gender}
                  onChange={(e) =>
                    handleFilterChange("gender", e.target.value as "" | "male" | "female")
                  }
                  className={filterSelectClass}
                  aria-label={t("step2.genderPreference")}
                >
                  <option value="">{t("step2.genderAny")}</option>
                  <option value="male">{t("step1.male")}</option>
                  <option value="female">{t("step1.female")}</option>
                </select>
                <ChevronDown
                  className="pointer-events-none absolute end-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-subtle"
                  aria-hidden
                />
              </div>
            </div>

            {/* Specialty (category) */}
            <div>
              <label htmlFor="doctor-specialty-filter" className={filterLabelClass}>
                {t("step2.specialty")}
              </label>
              <div className="relative">
                <select
                  id="doctor-specialty-filter"
                  value={
                    bookingData.selectedCategory?.id != null
                      ? String(bookingData.selectedCategory.id)
                      : ""
                  }
                  onChange={(e) => handleCategoryFilterChange(e.target.value)}
                  className={filterSelectClass}
                  aria-label={t("step2.specialty")}
                >
                  <option value="">{t("step2.allSpecialties")}</option>
                  {categories.map((cat) => (
                    <option key={cat.id} value={String(cat.id)}>
                      {cat.name}
                    </option>
                  ))}
                </select>
                <ChevronDown
                  className="pointer-events-none absolute end-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-subtle"
                  aria-hidden
                />
              </div>
            </div>

            {/* Experience */}
            <div>
              <label htmlFor="doctor-experience-filter" className={filterLabelClass}>
                {t("step2.experience")}
              </label>
              <div className="relative">
                <select
                  id="doctor-experience-filter"
                  value={bookingData.searchFilters.experience}
                  onChange={(e) => handleFilterChange("experience", e.target.value)}
                  className={filterSelectClass}
                  aria-label={t("step2.experience")}
                >
                  <option value="">{t("step2.experienceYears")}</option>
                  <option value="2">{t("step2.moreThan2")}</option>
                  <option value="5">{t("step2.moreThan5")}</option>
                  <option value="10">{t("step2.moreThan10")}</option>
                </select>
                <ChevronDown
                  className="pointer-events-none absolute end-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-subtle"
                  aria-hidden
                />
              </div>
            </div>
          </div>
        </div>
        ) : null}
      </div>
        </aside>

        <div
          dir={locale === "en" ? "ltr" : "rtl"}
          className="order-2 min-w-0 flex-1 space-y-5 lg:order-1"
        >
      <section>
        <div className="mb-3 flex items-end justify-between gap-3">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-sky-100 text-sky">
                <Gift className="h-4 w-4" aria-hidden />
              </span>
              <h3 className="text-lg font-bold text-brand">{t("step2.packages")}</h3>
              <span className="rounded-full bg-sky-100 px-2.5 py-0.5 text-[11px] font-semibold text-sky-700">
                {t("step2.packagesOptional")}
              </span>
            </div>
            <p className="mt-1 text-sm text-ink-muted">{t("step2.packagesHint")}</p>
          </div>
          {!isPackagesEmpty && (packagesData?.data?.length ?? 0) > 1 ? (
            <div className="flex shrink-0 gap-2">
              <button
                type="button"
                onClick={() => scrollPackages(true)}
                className="booking-step2-pkg-prev flex h-10 w-10 items-center justify-center rounded-full border border-line-soft bg-white text-brand shadow-xs transition hover:border-sky hover:bg-sky-100 disabled:opacity-30"
                aria-label={t("step2.previous")}
              >
                <ChevronLeft className="h-5 w-5 rtl:rotate-180" aria-hidden />
              </button>
              <button
                type="button"
                onClick={() => scrollPackages(false)}
                className="booking-step2-pkg-next flex h-10 w-10 items-center justify-center rounded-full border border-line-soft bg-white text-brand shadow-xs transition hover:border-sky hover:bg-sky-100 disabled:opacity-30"
                aria-label={t("step2.next")}
              >
                <ChevronRight className="h-5 w-5 rtl:rotate-180" aria-hidden />
              </button>
            </div>
          ) : null}
        </div>

        {bookingData.selectedPackage ? (
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-sky/30 bg-sky-100 px-4 py-2.5">
            <p className="text-sm text-brand">
              <span className="font-semibold">{bookingData.selectedPackage.name}</span>
              <span className="mx-1.5 text-sky">·</span>
              <span className="font-bold">
                {bookingData.selectedPackage.price} {t("step2.price")}
              </span>
            </p>
            <button
              type="button"
              onClick={() => handlePackageSelect(bookingData.selectedPackage as Package)}
              className="inline-flex items-center gap-1 rounded-full bg-white px-3 py-1 text-xs font-medium text-ink-soft ring-1 ring-line-soft hover:text-brand"
            >
              <X className="h-3.5 w-3.5" aria-hidden />
              {t("step2.clearPackage")}
            </button>
          </div>
        ) : null}

        {isPackagesEmpty ? (
          <p className="rounded-3xl border border-dashed border-line-soft bg-white px-5 py-8 text-center text-sm text-ink-muted">
            {t("step2.noPackages")}
          </p>
        ) : (
          <div
            ref={packagesScroller}
            dir={locale === "en" ? "ltr" : "rtl"}
            className="scrollbar-none flex snap-x snap-mandatory gap-3 overflow-x-auto scroll-smooth pb-1 [--spv:1.2] min-[480px]:[--spv:2.1] md:[--spv:3.2] lg:[--spv:4] xl:[--spv:5]"
          >
            {packagesData?.data?.map((pkg: Package) => {
              const isSelected =
                Number(bookingData.selectedPackage?.id) === Number(pkg.id);
              const pkgImage = toSecureMediaUrl(
                pkg.image?.[0]?.thumbnail || pkg.image?.[0]?.original,
              );

              return (
                <div key={pkg.id} className="h-auto snap-start" style={{ flex: "0 0 calc((100% - 12px * (var(--spv) - 1)) / var(--spv))" }}>
                  <button
                    type="button"
                    onClick={() => handlePackageSelect(pkg)}
                    className={`group flex h-full w-full flex-col overflow-hidden rounded-3xl border bg-white text-start shadow-xs transition-all duration-300 hover:-translate-y-1 hover:shadow-card-hover ${
                      isSelected
                        ? "border-sky ring-2 ring-sky/25"
                        : "border-line-soft"
                    }`}
                    aria-pressed={isSelected}
                    aria-label={`${t("step2.selectPackage")} ${pkg.name}`}
                  >
                    <div className="relative h-28 w-full bg-sky-100 sm:h-32">
                      {pkgImage ? (
                        <img
                          src={pkgImage}
                          alt=""
                          className="h-full w-full object-cover transition duration-300 group-hover:scale-[1.03]"
                        />
                      ) : (
                        <div className="flex h-full items-center justify-center text-sky">
                          <Gift className="h-10 w-10" aria-hidden />
                        </div>
                      )}
                      <span
                        className={`absolute end-3 top-3 rounded-full px-2.5 py-1 text-[10px] font-semibold text-white ${
                          String(pkg.type).toLowerCase() === "offer"
                            ? "bg-success"
                            : "bg-sky"
                        }`}
                      >
                        {String(pkg.type).toLowerCase() === "offer"
                          ? t("step2.offerType")
                          : t("step2.packageType")}
                      </span>
                      {isSelected ? (
                        <span className="absolute start-3 top-3 inline-flex items-center gap-1 rounded-full bg-brand px-2.5 py-1 text-[11px] font-semibold text-white">
                          <Check className="h-3.5 w-3.5" aria-hidden />
                          {t("step2.packageChosen")}
                        </span>
                      ) : null}
                    </div>
                    <div className="flex flex-1 flex-col p-4">
                      <p className="line-clamp-2 min-h-10 text-sm font-semibold leading-snug text-ink sm:text-base">
                        {pkg.name}
                      </p>
                      {pkg.sessions_count ? (
                        <p className="mt-1 text-xs text-ink-muted">
                          {t("step2.sessionsCountShort", { count: pkg.sessions_count })}
                        </p>
                      ) : null}
                      <div className="mt-auto flex items-end justify-between gap-2 pt-3">
                        <div>
                          <p className="text-lg font-bold text-sky">
                            {pkg.price}{" "}
                            <span className="text-xs font-medium text-ink-muted">
                              {t("step2.price")}
                            </span>
                          </p>
                          {pkg.discount ? (
                            <p className="text-xs text-ink-subtle line-through">{pkg.discount}</p>
                          ) : null}
                        </div>
                        <span
                          className={`rounded-xl px-3 py-1.5 text-xs font-semibold ${
                            isSelected
                              ? "bg-brand text-white"
                              : "bg-sky-100 text-brand"
                          }`}
                        >
                          {isSelected ? t("step2.packageChosen") : t("step2.selectPackage")}
                        </span>
                      </div>
                    </div>
                  </button>
                </div>
              );
            })}
          </div>
        )}
      </section>

      <div ref={resultsRef} className="scroll-mt-24">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-xl font-bold text-brand">{t("step2.results")}</h2>
            <span className="rounded-full bg-white px-3 py-1 text-sm text-ink-soft ring-1 ring-line-soft">
              {filteredDoctors.length
                ? `${t("step2.showingDoctors", {
                    from: resultsFrom,
                    to: resultsTo,
                    total: filteredDoctors.length,
                  })} ${t("step2.doctorsCount")}`
                : `(0 ${t("step2.doctorsCount")})`}
            </span>
          </div>

          {isLoading ? (
            <div className="flex justify-center items-center rounded-3xl border border-line-soft bg-white py-12 shadow-xs">
              <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-sky"></div>
            </div>
          ) : isDoctorsEmpty ? (
            <div className="rounded-3xl border border-dashed border-line bg-white p-8 text-center text-ink-soft">
              {t("step2.noDoctors")}
              <button
                type="button"
                onClick={onPrev}
                className="mt-4 min-h-11 rounded-xl bg-brand px-6 py-3 font-semibold text-white hover:bg-brand-950"
              >
                {t("step2.backToSpecialty")}
              </button>
            </div>
          ) : (
            <div>
            <div className="grid grid-cols-2 gap-3 sm:gap-4 xl:grid-cols-3">
              {paginatedDoctors.map((doctor: any) => {
                const img = getDoctorImage(doctor);
                const rateNum = toNum(doctor?.rate, 4);
                const cityName = getDoctorCityName(doctor, locale);
                const inYourCity =
                  sortCityId != null && isDoctorInCity(doctor, sortCityId);
                const isSelected = bookingData.selectedDoctor?.id === doctor.id;
                const specialist =
                  doctor?.doctor_role ??
                  doctor?.specialist ??
                  doctor?.department ??
                  t("step2.doctorRole");
                const starCount = Math.max(1, Math.min(5, Math.round(rateNum)));

                return (
                  <article
                    key={doctor.id}
                    className={`group flex h-full flex-col overflow-hidden rounded-3xl border bg-white shadow-soft transition-all duration-300 ${
                      isSelected
                        ? "border-sky ring-2 ring-sky/20"
                        : "border-line-soft hover:-translate-y-0.5 hover:border-sky/40 hover:shadow-card-hover"
                    }`}
                    aria-selected={isSelected}
                  >
                    <div className="relative aspect-[4/3] w-full overflow-hidden bg-sky-100">
                      <Image
                        src={img}
                        alt={doctor?.name ?? ""}
                        width={400}
                        height={300}
                        className="h-full w-full object-cover object-top transition duration-500 group-hover:scale-[1.03]"
                      />
                      {isSelected ? (
                        <span className="absolute end-2 top-2 flex h-7 w-7 items-center justify-center rounded-full bg-brand text-white shadow">
                          <Check className="h-4 w-4" aria-hidden />
                        </span>
                      ) : null}
                      {inYourCity ? (
                        <span className="absolute start-2 top-2 rounded-full border border-sky/30 bg-white/95 px-2 py-0.5 text-[10px] font-medium text-sky-700">
                          {t("step2.inYourCity")}
                        </span>
                      ) : null}
                    </div>

                    <div className="flex flex-1 flex-col p-3 sm:p-4">
                      <h3 className="line-clamp-1 text-sm font-bold text-ink sm:text-body">
                        {doctor?.name}
                      </h3>
                      <p className="mt-0.5 line-clamp-1 text-xs text-ink-soft">{specialist}</p>
                      <div className="mt-1.5 flex items-center gap-1">
                        <div className="flex">
                          {Array.from({ length: 5 }).map((_, i) => (
                            <Star
                              key={i}
                              className={`h-3 w-3 ${
                                i < starCount
                                  ? "fill-amber-400 text-amber-400"
                                  : "text-line"
                              }`}
                              aria-hidden
                            />
                          ))}
                        </div>
                        <span className="text-[11px] font-medium text-ink-soft">{rateNum}</span>
                      </div>
                      <div className="mt-2 flex flex-col gap-1 text-[11px] text-ink-muted">
                        <span className="inline-flex items-center gap-1">
                          <Clock className="h-3 w-3 shrink-0 text-sky" aria-hidden />
                          {toNum(doctor?.experience, 0)} {t("step2.years")}
                        </span>
                        {cityName ? (
                          <span className="inline-flex items-center gap-1">
                            <MapPin className="h-3 w-3 shrink-0 text-sky" aria-hidden />
                            <span className="line-clamp-1">{cityName}</span>
                          </span>
                        ) : null}
                      </div>

                      <div className="mt-auto border-t border-line-soft pt-3">
                        <p className="text-lg font-bold text-brand">
                          {toNum(doctor?.session_price, 0)}
                          <span className="ms-1 text-xs font-medium text-ink-muted">
                            {t("step2.price")}
                          </span>
                        </p>
                        <div className="mt-2 flex flex-col gap-1.5">
                          <button
                            type="button"
                            onClick={() => handleDoctorSelect(doctor)}
                            className="min-h-10 w-full rounded-xl bg-brand px-3 py-2 text-sm font-semibold text-white shadow-cta transition hover:bg-brand-950 active:scale-[0.98]"
                            aria-label={`${t("step2.selectDoctor")} ${doctor?.name ?? ""}`}
                          >
                            {t("step2.selectDoctor")}
                          </button>
                          <button
                            type="button"
                            onClick={() => onOpenProfile(doctor)}
                            className="min-h-10 w-full rounded-xl border border-line px-3 py-1.5 text-sm font-semibold text-brand transition hover:border-sky hover:bg-sky-50"
                            aria-label={`${t("step2.viewProfile")} ${doctor?.name ?? ""}`}
                          >
                            {t("step2.viewProfile")}
                          </button>
                        </div>
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>

              {totalPages > 1 && (
                <nav
                  aria-label={t("step2.pageLabel", { page: currentPage })}
                  className="mt-8 flex flex-wrap items-center justify-center gap-1.5 sm:gap-2"
                >
                  <button
                    type="button"
                    onClick={() => goToPage(currentPage - 1)}
                    disabled={currentPage <= 1}
                    className="inline-flex min-h-10 items-center gap-1 rounded-xl border border-line bg-white px-3 py-2 text-sm font-semibold text-brand transition hover:border-sky disabled:cursor-not-allowed disabled:opacity-40"
                  >
                    <ChevronLeft className="h-4 w-4 rtl:rotate-180" aria-hidden />
                    {t("step2.previous")}
                  </button>
                  {visiblePages.map((page, index) => {
                    const prev = visiblePages[index - 1];
                    return (
                      <span key={page} className="flex items-center gap-1.5">
                        {prev && page - prev > 1 ? (
                          <span className="px-1 text-ink-soft">…</span>
                        ) : null}
                        <button
                          type="button"
                          onClick={() => goToPage(page)}
                          aria-current={page === currentPage ? "page" : undefined}
                          aria-label={t("step2.pageLabel", { page })}
                          className={`min-h-10 min-w-10 rounded-xl px-3 py-2 text-sm font-semibold transition ${
                            page === currentPage
                              ? "bg-brand text-white shadow-cta"
                              : "border border-line bg-white text-ink-soft hover:border-sky"
                          }`}
                        >
                          {page}
                        </button>
                      </span>
                    );
                  })}
                  <button
                    type="button"
                    onClick={() => goToPage(currentPage + 1)}
                    disabled={currentPage >= totalPages}
                    className="inline-flex min-h-10 items-center gap-1 rounded-xl border border-line bg-white px-3 py-2 text-sm font-semibold text-brand transition hover:border-sky disabled:cursor-not-allowed disabled:opacity-40"
                  >
                    {t("step2.next")}
                    <ChevronRight className="h-4 w-4 rtl:rotate-180" aria-hidden />
                  </button>
                </nav>
              )}
            </div>
          )}
      </div>
        </div>
      </div>

      <BookingStepNav
        onPrev={onPrev}
        onNext={() => {
          if (!bookingData.selectedDoctor || isDoctorsEmpty) {
            toast.error(t("step2.selectDoctorFirst"));
            return;
          }
          onNext();
        }}
        nextDisabled={!bookingData.selectedDoctor || isDoctorsEmpty}
      />
    </div>
  );
}
