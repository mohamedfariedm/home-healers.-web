"use client";
import { useState, useEffect, useRef } from "react";
import { toast } from "sonner";
import { useTranslation } from "@/lib/i18n/client";
import type { BookingData, Location, Patient, Doctor, Category } from "@/types/booking";
import Link from "next/link";
import { isClientApiError } from "@/lib/client-api-error";
import { localePath, OFFERS_WEBSITE_BASE_PATH } from "@/lib/offers";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";

import dynamic from "next/dynamic";
import Step1SpecialtySelection from "./steps/step1-specialty-selection";
import { useLocalStorage } from "@/Hooks/use-local-storage";
import ClientAPI from "@/lib/api";
import { useRouter, useSearchParams } from "next/navigation";
import { doctorMatchesCategoryId } from "@/lib/doctor-matches-category";
import { applyReservationPricingFromApi } from "@/lib/reservation-pricing";
import {
  applyPaymentSummaryToBooking,
  extractApiMessage,
  type PaymentSummaryData,
} from "@/lib/payment-summary";
import { extractTelrRedirectUrl } from "@/lib/payment-api";
import {
  persistReservationId,
  persistPendingPayment,
  clearCheckoutStorage,
} from "@/lib/checkout-storage";
import {
  mapTamaraStartError,
  startTamaraCheckoutRedirect,
  TamaraAlreadyPaidError,
} from "@/lib/tamara";
import {
  mapMispayStartError,
  startMispayCheckoutRedirect,
  MispayAlreadyPaidError,
} from "@/lib/mispay";
import {
  resolveNationalityId,
  sortSaudiFirst,
} from "@/lib/saudi-nationality";
import { GTM_EVENTS, trackEvent } from "@/lib/gtm";
import {
  isBookingTourCompleted,
  resetBookingTour,
} from "@/lib/booking-tour-storage";
import { Check, Compass } from "lucide-react";
import { localizedName } from "@/lib/offers";
import { SHOW_SERVICE_SELECTION_STEP } from "@/lib/booking-config";
import {
  getPackageCategoryList,
  type PackageWithCategories,
} from "@/lib/package-categories";

// Step 1 stays eager for first-paint; later steps/modals load on demand
const Step2DoctorSelection = dynamic(
  () => import("./steps/step2-doctor-selection"),
);
const Step3LocationTime = dynamic(() => import("./steps/step3-location-time"));
const Step4PatientInfo = dynamic(() => import("./steps/step4-patient-info"));
const Step5Payment = dynamic(() => import("./steps/step5-payment"));
const Step6Confirmation = dynamic(() => import("./steps/step6-confirmation"));
const AddPatientModal = dynamic(() => import("./modals/add-patient-modal"));
const LocationPickerModal = dynamic(
  () => import("./modals/location-picker-modal"),
);
const SymptomsSearchModal = dynamic(
  () => import("./modals/symptoms-search-modal"),
);
const DoctorProfileModal = dynamic(
  () => import("./modals/doctor-profile-modal"),
);
const BookingReservationTour = dynamic(
  () => import("@/components/booking/BookingReservationTour"),
);

function normalizePaymentMethod(method: string | undefined): string {
  if (!method || method === "cash_on_delivery") return "cash";
  if (method === "telr") return "card";
  if (method === "wallet") return "apple_pay";
  return method;
}

function addDaysLocalISO(daysFromToday: number): string {
  const d = new Date();
  d.setDate(d.getDate() + daysFromToday);
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

type BookingStep = 1 | 2 | 3 | 4 | 5 | 6;

interface BookingFlowProps {
  locale: string;
  heading?: string;
  doctorsData: any;
  servicesData: any;
  packagesData: any;
  categoriesData: any;
  countriesData: any;
  statesData: any;
  citiesData: any;
  nationalitiesData: any;
}

export default function BookingFlow({
  locale,
  heading,
  doctorsData,
  servicesData,
  packagesData,
  categoriesData,
  countriesData,
  statesData,
  citiesData,
  nationalitiesData,
}: BookingFlowProps) {
  const { t } = useTranslation("booking");
  const [currentStep, setCurrentStep] = useState<BookingStep>(1);

  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [profileDoctor, setProfileDoctor] = useState<Doctor | null>(null);
  const [editingPatient, setEditingPatient] = useState<Patient | null>(null);
  const [editingLocation, setEditingLocation] = useState<Location | null>(null);
  const [reservationId, setReservationId] = useState<number | null>(null); // Store reservation ID
  const [tourActive, setTourActive] = useState(false);
  // Read after mount so server HTML and first client render match (avoids a full-tree hydration retry).
  const [tourCompleted, setTourCompleted] = useState(false);
  useEffect(() => {
    setTourCompleted(isBookingTourCompleted());
  }, [tourActive]);
  const [outOfStock, setOutOfStock] = useState(false);
  const searchParams = useSearchParams();
  let route = useRouter();
  const [bookingData, setBookingData] = useLocalStorage<BookingData>(
    "bookingData",
    {
      selectedCategory: null,
      selectedService: null,
      selectedSymptoms: [],
      selectedDoctor: null,
      selectedPackage: null,
      searchFilters: {
        cityId: "",
        gender: "",
        district: "",
        specialty: "",
        experience: "",
        rating: 0,
        priceRange: [0, 1000],
      },
      selectedLocation: null,
      selectedDates: [],
      sessionsCount: 1,
      selectedPatients: [],
      patients: [],
      healthInfo: {
        painLocation: "",
        symptoms: "",
        medicalHistory: "",
        currentMedications: "",
        allergies: "",
        notes: "",
        attachments: [],
      },
      paymentMethod: "cash",
      couponCode: "",
      couponId: undefined,
      couponType: undefined,
      couponValue: undefined,
      pricing: {
        subTotal: 0,
        fees: 0,
        tax: 0,
        discount: 0,
        couponDiscount: 0,
        total: 0,
      },
    },
    {
      // Preserve specialty/service with the rest of the draft. Clearing them on hydrate
      // while keeping selectedDoctor caused missing category_id on submit and wrong
      // confirmation specialty (doctor.specialist faker fallback).
      deserialize: (parsed) => {
        const filters = parsed.searchFilters ?? {};
        const { city: _legacyCity, ...restFilters } = filters;
        return {
          ...parsed,
          paymentMethod: normalizePaymentMethod(parsed.paymentMethod),
          selectedCategory: parsed.selectedCategory ?? null,
          selectedService: parsed.selectedService ?? null,
          searchFilters: {
            cityId: restFilters.cityId ?? "",
            gender: restFilters.gender ?? "",
            district: restFilters.district ?? "",
            specialty: restFilters.specialty ?? "",
            experience: restFilters.experience ?? "",
            rating: restFilters.rating ?? 0,
            priceRange: restFilters.priceRange ?? [0, 1000],
          },
        };
      },
    }
  );

  const [savedLocations, setSavedLocations] = useLocalStorage<Location[]>(
    "savedLocations",
    []
  );
  const [savedPatients, setSavedPatients] = useLocalStorage<Patient[]>(
    "savedPatients",
    []
  );
  const [modals, setModals] = useState({
    addPatient: false,
    locationPicker: false,
    symptomsSearch: false,
    doctorProfile: false,
  });
  const [doctorsList, setDoctorsList] = useState(doctorsData?.data || []);
  const [filteredDoctors, setFilteredDoctors] = useState(
    doctorsData?.data || []
  );
  const [doctorsLoading, setDoctorsLoading] = useState(false);

  const defaultDatesSeededRef = useRef(false);
  const step1DefaultsAppliedRef = useRef(false);
  const packageInitRef = useRef(false);
  const submittingRef = useRef(false);
  const bookingDataRef = useRef(bookingData);
  bookingDataRef.current = bookingData;

  useEffect(() => {
    if (searchParams.get("booking_tour") === "1") {
      resetBookingTour();
    }
    if (!isBookingTourCompleted()) {
      const timer = window.setTimeout(() => setTourActive(true), 600);
      return () => window.clearTimeout(timer);
    }
  }, [searchParams]);

  // Auto-select package from URL and handle category scoping / auto-advance
  useEffect(() => {
    const packageId =
      searchParams.get("packageId") || searchParams.get("packageid");
    if (!packageId || !packagesData?.data || packageInitRef.current) return;

    const pkgId = Number.parseInt(packageId, 10);
    if (Number.isNaN(pkgId)) return;

    const selectedPkg = packagesData.data.find(
      (p: PackageWithCategories) => Number(p.id) === pkgId
    );
    if (!selectedPkg) return;

    packageInitRef.current = true;
    step1DefaultsAppliedRef.current = true;

    const allCategories: Category[] = categoriesData?.data ?? [];
    const packageCategories = getPackageCategoryList(
      selectedPkg,
      allCategories
    );

    const baseUpdates: Partial<BookingData> = {
      selectedPackage: selectedPkg,
      sessionsCount: selectedPkg.sessions_count || 1,
      selectedService: null,
    };

    if (packageCategories?.length === 1) {
      setBookingData((prev) => ({
        ...prev,
        ...baseUpdates,
        selectedCategory: packageCategories[0],
      }));
      setCurrentStep(2);
      toast.success(
        `${t("step2.packageSelected")}: ${selectedPkg.name}`
      );
    } else {
      setBookingData((prev) => ({
        ...prev,
        ...baseUpdates,
        selectedCategory: null,
      }));
      toast.success(
        `${t("step2.packageSelected")}: ${selectedPkg.name}`
      );
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [searchParams, packagesData, categoriesData]);

  const clearTransientReservationData = () => {
    setBookingData((prev) => ({
      ...prev,
      couponCode: "",
      couponId: undefined,
      couponType: undefined,
      couponValue: undefined,
    }));
  };

  // Avoid conflicts from old reservation/coupon data saved in localStorage
  useEffect(() => {
    if (
      bookingData.couponCode ||
      bookingData.couponId ||
      bookingData.couponType ||
      bookingData.couponValue
    ) {
      clearTransientReservationData();
    }
    // run once on mount
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const resolveCityIdForDoctorSort = (): number | undefined => {
    const fromFilter = bookingData.searchFilters?.cityId;
    if (fromFilter !== "" && fromFilter != null) {
      return Number(fromFilter);
    }
    const fromLocation = bookingData.selectedLocation?.cityId;
    if (fromLocation != null) return Number(fromLocation);
    const locationCityName = bookingData.selectedLocation?.city?.trim();
    if (locationCityName && citiesData?.data) {
      const match = citiesData.data.find(
        (c: { id: number; name: string }) =>
          String(c.name).toLowerCase() === locationCityName.toLowerCase()
      );
      if (match) return Number(match.id);
    }
    return undefined;
  };

  // Refetch doctors when sort hints change (server-side sort, not filter)
  useEffect(() => {
    let cancelled = false;
    const loadDoctors = async () => {
      setDoctorsLoading(true);
      try {
        const cityId = resolveCityIdForDoctorSort();
        const gender = bookingData.searchFilters?.gender;
        const params: { city_id?: number; gender?: "male" | "female" } = {};
        if (cityId != null && !Number.isNaN(cityId)) params.city_id = cityId;
        if (gender === "male" || gender === "female") params.gender = gender;

        const response = await ClientAPI.getDoctors(locale, params);
        if (!cancelled && Array.isArray(response?.data)) {
          setDoctorsList(response.data);
        }
      } catch (err) {
        console.error("Failed to load doctors:", err);
        if (!cancelled) setDoctorsList(doctorsData?.data || []);
      } finally {
        if (!cancelled) setDoctorsLoading(false);
      }
    };
    loadDoctors();
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [
    locale,
    bookingData.searchFilters?.cityId,
    bookingData.searchFilters?.gender,
    bookingData.selectedLocation?.cityId,
    bookingData.selectedLocation?.city,
  ]);

  useEffect(() => {
    handleDoctorSearch();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [doctorsList, bookingData.selectedCategory]);

  // Keep selected category/service display names aligned with the active
  // locale catalog (IDs stay stable; name may be locale-specific from API).
  useEffect(() => {
    const catalog: Category[] = categoriesData?.data ?? [];
    if (!catalog.length) return;

    setBookingData((prev) => {
      let next = prev;
      let changed = false;

      if (prev.selectedCategory?.id != null) {
        const fresh = catalog.find(
          (c) => Number(c.id) === Number(prev.selectedCategory?.id),
        );
        if (
          fresh &&
          JSON.stringify(fresh.name) !== JSON.stringify(prev.selectedCategory.name)
        ) {
          next = {
            ...next,
            selectedCategory: {
              ...prev.selectedCategory,
              ...fresh,
              services: prev.selectedCategory.services ?? fresh.services ?? [],
            },
          };
          changed = true;
        }
      }

      if (prev.selectedService?.category?.id != null) {
        const freshCat = catalog.find(
          (c) => Number(c.id) === Number(prev.selectedService?.category?.id),
        );
        if (
          freshCat &&
          prev.selectedService &&
          JSON.stringify(freshCat.name) !==
            JSON.stringify(prev.selectedService.category?.name)
        ) {
          next = {
            ...next,
            selectedService: {
              ...prev.selectedService,
              category: {
                ...prev.selectedService.category,
                id: freshCat.id,
                name: freshCat.name,
              },
            },
          };
          changed = true;
        }
      }

      return changed ? next : prev;
    });
  }, [categoriesData, locale, setBookingData]);

  // Step 1: prefer category/service from URL, else default first category (once per visit).
  // Deep links from category/service pages (?categoryId=&serviceId=) skip to step 2.
  useEffect(() => {
    const packageId =
      searchParams.get("packageId") || searchParams.get("packageid");
    if (packageId || packageInitRef.current) return;

    const categories = categoriesData?.data ?? [];
    if (!categories.length || step1DefaultsAppliedRef.current) return;

    const categoryIdParam =
      searchParams.get("categoryId") || searchParams.get("categoryid");
    const serviceIdParam =
      searchParams.get("serviceId") || searchParams.get("serviceid");
    const categoryId = categoryIdParam
      ? Number.parseInt(categoryIdParam, 10)
      : NaN;
    const serviceId = serviceIdParam
      ? Number.parseInt(serviceIdParam, 10)
      : NaN;
    const hasExplicitCategory = Number.isFinite(categoryId);

    const matchedCategory = hasExplicitCategory
      ? categories.find((cat: Category) => Number(cat.id) === categoryId)
      : undefined;

    // URL had a categoryId we can't resolve — stay on step 1 for manual pick.
    if (hasExplicitCategory && !matchedCategory) {
      step1DefaultsAppliedRef.current = true;
      return;
    }

    const targetCategory = matchedCategory ?? categories[0];
    if (!targetCategory) return;

    const catServices = (servicesData?.data ?? []).filter(
      (s: any) => Number(s.category?.id) === Number(targetCategory.id)
    );
    const matchedService = Number.isFinite(serviceId)
      ? catServices.find((s: any) => Number(s.id) === serviceId)
      : undefined;

    setBookingData((prev: any) => {
      // No deep-link: keep an existing draft instead of overwriting it.
      if (
        !hasExplicitCategory &&
        (prev.selectedCategory || prev.selectedService || prev.selectedPackage)
      ) {
        step1DefaultsAppliedRef.current = true;
        return prev;
      }

      step1DefaultsAppliedRef.current = true;

      const categoryChanged =
        Number(prev.selectedCategory?.id) !== Number(targetCategory.id);
      // Deep-link override: clear doctor when category changes so step 2 re-filters.
      const doctorReset =
        hasExplicitCategory && categoryChanged
          ? { selectedDoctor: null as Doctor | null }
          : {};

      if (!SHOW_SERVICE_SELECTION_STEP) {
        return {
          ...prev,
          ...doctorReset,
          selectedCategory: targetCategory,
          selectedService: matchedService ?? null,
        };
      }

      if (matchedService) {
        return {
          ...prev,
          ...doctorReset,
          selectedCategory: {
            id: matchedService.category?.id ?? targetCategory.id,
            name: matchedService.category?.name ?? targetCategory.name,
            services: [],
          },
          selectedService: matchedService,
        };
      }

      if (catServices.length > 0 && !matchedCategory) {
        const s0 = catServices[0];
        return {
          ...prev,
          ...doctorReset,
          selectedCategory: {
            id: s0.category.id,
            name: s0.category.name,
            services: [],
          },
          selectedService: s0,
        };
      }

      return {
        ...prev,
        ...doctorReset,
        selectedCategory: targetCategory,
        selectedService: null,
      };
    });

    if (hasExplicitCategory) {
      setCurrentStep(2);
    }
  }, [categoriesData, servicesData, searchParams]);

  // Step 2: keep selectedDoctor in sync with the filtered list.
  // Empty list must clear a stale doctor so Next cannot proceed with an invalid selection.
  useEffect(() => {
    setBookingData((prev) => {
      if (!filteredDoctors?.length) {
        if (!prev.selectedDoctor) return prev;
        return { ...prev, selectedDoctor: null };
      }
      if (
        prev.selectedDoctor &&
        filteredDoctors.some((d: Doctor) => d.id === prev.selectedDoctor?.id)
      ) {
        return prev;
      }
      return { ...prev, selectedDoctor: filteredDoctors[0] };
    });
  }, [filteredDoctors]);

  // Step 3: default first saved location
  useEffect(() => {
    if (!savedLocations?.length) return;
    setBookingData((prev) => {
      if (prev.selectedLocation) return prev;
      return { ...prev, selectedLocation: savedLocations[0] };
    });
  }, [savedLocations]);

  // Step 3: default one appointment (tomorrow, first morning slot) when none stored
  useEffect(() => {
    if (defaultDatesSeededRef.current) return;
    defaultDatesSeededRef.current = true;
    setBookingData((prev) => {
      if (prev.selectedDates.length > 0) return prev;
      const dateStr = addDaysLocalISO(1);
      const time = "09:00";
      return {
        ...prev,
        selectedDates: [
          {
            date: dateStr,
            time,
            start_time: `${dateStr} ${time}:00`,
            end_time: `${dateStr} 10:00:00`,
            time_period: "morning",
          },
        ],
      };
    });
  }, []);

  // Step 4: default first saved patient when none selected
  useEffect(() => {
    if (!savedPatients?.length) return;
    setBookingData((prev) => {
      if (prev.selectedPatients.length > 0) return prev;
      return { ...prev, selectedPatients: [savedPatients[0]] };
    });
  }, [savedPatients]);

  // Step 5: ensure a payment method (default to cash)
  useEffect(() => {
    setBookingData((prev) => {
      const method = normalizePaymentMethod(prev.paymentMethod);
      if (method !== prev.paymentMethod) {
        return { ...prev, paymentMethod: method };
      }
      if (prev.paymentMethod) return prev;
      return { ...prev, paymentMethod: "cash" };
    });
  }, []);

  const isRTL = locale === "ar" || locale?.startsWith("ar");
  const stepLabels = [
    t("shell.steps.specialty"),
    t("shell.steps.doctor"),
    t("shell.steps.visit"),
    t("shell.steps.patient"),
    t("shell.steps.payment"),
    t("shell.steps.done"),
  ];
  const steps = stepLabels.map((label, index) => {
    const n = (index + 1) as BookingStep;
    const state: "done" | "current" | "upcoming" =
      currentStep > n ? "done" : currentStep === n ? "current" : "upcoming";
    return { label, n, state };
  });
  const reassurance = t("shell.points");
  const reassurancePoints = Array.isArray(reassurance)
    ? reassurance.filter((item): item is string => typeof item === "string")
    : [];
  const summarySpecialty =
    localizedName(bookingData.selectedCategory?.name, locale) ||
    bookingData.selectedService?.name ||
    "";
  const summaryDoctor = localizedName(bookingData.selectedDoctor?.name, locale);
  const firstVisit = bookingData.selectedDates[0];
  const summaryWhen = firstVisit
    ? `${firstVisit.date} · ${firstVisit.time}${
        bookingData.selectedDates.length > 1
          ? ` +${bookingData.selectedDates.length - 1}`
          : ""
      }`
    : "";
  const summaryWhere =
    bookingData.selectedLocation?.title ||
    bookingData.selectedLocation?.address ||
    bookingData.selectedLocation?.city ||
    "";
  const summaryPatient = bookingData.selectedPatients[0]?.name || "";
  const summaryTotal =
    bookingData.pricing?.total > 0
      ? new Intl.NumberFormat(isRTL ? "ar-SA" : "en-SA", {
          style: "currency",
          currency: "SAR",
          maximumFractionDigits: 0,
        }).format(bookingData.pricing.total)
      : "";
  const summaryItems = [
    { label: t("shell.specialty"), value: summarySpecialty },
    { label: t("shell.doctor"), value: summaryDoctor },
    { label: t("shell.when"), value: summaryWhen },
    { label: t("shell.where"), value: summaryWhere },
    { label: t("shell.patient"), value: summaryPatient },
    { label: t("shell.total"), value: summaryTotal },
  ];

  useEffect(() => {
    calculatePricing();
  }, [
    bookingData.selectedPackage,
    bookingData.selectedDoctor,
    bookingData.sessionsCount,
    bookingData.selectedPatients,
  ]);

  const nationalityOptions: { id: number; name: string }[] = Array.isArray(
    nationalitiesData?.data
  )
    ? sortSaudiFirst(nationalitiesData.data)
    : [];

  const getPatientNationalityContext = () => {
    const patient = bookingData.selectedPatients?.[0];
    const nationalityName = patient?.nationality;
    const nationalityId =
      patient?.nationality_id ??
      resolveNationalityId(nationalityName, nationalityOptions);
    return { nationalityName, nationalityId };
  };

  const calculatePricing = () => {
    let subTotal = 0;
    const hasPackage = !!bookingData.selectedPackage;

    // 1. Calculate base subtotal
    if (hasPackage && bookingData.selectedPackage) {
      // For packages, the price is already after discount
      subTotal = Number.parseFloat(bookingData.selectedPackage.price);
    } else {
      const sessionPrice = Number(bookingData.selectedDoctor?.session_price) || 0;
      subTotal = sessionPrice * bookingData.sessionsCount;
    }

    // Nationality fee comes from payment summary after reservation is created
    const tax = 0;

    // 5. Discount from package + coupon
    let discount = 0;

    // For packages: don't apply package discount again (price is already discounted)
    // Only apply coupon discounts if any
    if (!hasPackage && bookingData.selectedPackage?.discount) {
      discount += Number.parseFloat(bookingData.selectedPackage.discount);
    }

    // For packages: show the discount amount for display purposes only
    // but don't subtract it from total (price is already discounted)
    const packageDiscount =
      hasPackage && bookingData.selectedPackage
        ? Math.max(
            0,
            (Number.parseFloat(bookingData.selectedPackage.discount) || 0) -
              (Number.parseFloat(bookingData.selectedPackage.price) || 0)
          )
        : 0;

    const payableBeforeDiscount = hasPackage
      ? Math.max(0, subTotal)
      : Math.max(0, subTotal - discount);

    const total = Math.max(0, payableBeforeDiscount);

    setBookingData((prev) => ({
      ...prev,
      pricing: {
        subTotal,
        fees: prev.paymentSummaryMethods?.length ? prev.pricing.fees : 0,
        tax: prev.paymentSummaryMethods?.length ? prev.pricing.tax : tax,
        discount: hasPackage ? packageDiscount : discount,
        couponDiscount: prev.pricing.couponDiscount ?? 0,
        total: prev.paymentSummaryMethods?.length ? prev.pricing.total : total,
      },
    }));
  };

  const handleDoctorSearch = async () => {
    let doctors = doctorsList.length > 0 ? doctorsList : doctorsData?.data || [];

    let fullCategory = bookingData.selectedCategory as Category | null;
    if (fullCategory && categoriesData?.data) {
      const categoryFromData = categoriesData.data.find(
        (cat: any) => cat.id === fullCategory?.id
      );
      if (categoryFromData) {
        fullCategory = { ...fullCategory, ...categoryFromData };
      }
    }

    const categoryId = fullCategory?.id;
    if (categoryId != null) {
      doctors = doctors.filter((doctor: Doctor) =>
        doctorMatchesCategoryId(doctor, categoryId)
      );
    }

    setFilteredDoctors(doctors);
  };

  const updateBookingData = (
    updates:
      | Partial<BookingData>
      | ((prev: BookingData) => Partial<BookingData>)
  ) => {
    setBookingData((prev) => {
      const partial =
        typeof updates === "function" ? updates(prev) : updates;
      const next = { ...prev, ...partial };
      bookingDataRef.current = next;
      return next;
    });
  };

  const openModal = (modalName: keyof typeof modals, doctor?: Doctor) => {
    setModals((prev) => ({ ...prev, [modalName]: true }));
    if (modalName === "doctorProfile" && doctor) {
      setProfileDoctor(doctor);
    }
  };

  const closeModal = (modalName: keyof typeof modals) => {
    setModals((prev) => ({ ...prev, [modalName]: false }));
    if (modalName === "doctorProfile") {
      setProfileDoctor(null);
    }
    if (modalName === "addPatient") {
      setEditingPatient(null);
    }
    if (modalName === "locationPicker") {
      setEditingLocation(null);
    }
  };

  const saveLocation = (location: Location) => {
        const existingIndex = savedLocations.findIndex(
      (loc) =>
        loc.id === location.id ||
        (loc.latitude === location.latitude &&
          loc.longitude === location.longitude &&
          loc.title === location.title)
    );

    if (existingIndex >= 0) {
      const updated = [...savedLocations];
      updated[existingIndex] = location;
      setSavedLocations(updated);
      updateBookingData({ selectedLocation: location });
      toast.success(t("messages.locationUpdated") || "تمت تحديث الموقع بنجاح");
    } else {
      const newLocation = { ...location, id: location.id || Date.now() };
      setSavedLocations((prev) => [...prev, newLocation]);
      updateBookingData({ selectedLocation: newLocation });
      toast.success(t("messages.locationSaved"));
    }
  };

  const updateSavedLocations = (locations: Location[]) => {
    setSavedLocations(locations);
    //@ts-ignore
    if (
      bookingData.selectedLocation &&
      //@ts-ignore
      !locations.some((loc) => loc.id === bookingData.selectedLocation.id)
    ) {
      updateBookingData({ selectedLocation: null });
    }
  };

  const savePatient = (patient: Patient, isEditing: boolean = false) => {
        if (isEditing) {
      const updatedPatients = savedPatients.map((p) =>
        p.id === patient.id ? patient : p
      );
      setSavedPatients(updatedPatients);
      updateBookingData({
        selectedPatients: bookingData.selectedPatients.map((p) =>
          p.id === patient.id ? patient : p
        ),
        patients: bookingData.patients.map((p) =>
          p.id === patient.id ? patient : p
        ),
      });
      toast.success(t("messages.patientUpdated"));
    } else {
      const newPatient = { ...patient, id: patient.id || Date.now() };
      setSavedPatients((prev) => [...prev, newPatient]);
      updateBookingData({
        patients: [...bookingData.patients, newPatient],
      });
      // ⭐ التحديد التلقائي لأول مريض
      if (bookingData.selectedPatients.length === 0) {
        updateBookingData({
          selectedPatients: [newPatient],
        });
      }
    }
    closeModal("addPatient");
  };

  const updateSavedPatients = (patients: Patient[]) => {
    setSavedPatients(patients);
    updateBookingData({
      selectedPatients: bookingData.selectedPatients.filter((p) =>
        patients.some((sp) => sp.id === p.id)
      ),
      patients: bookingData.patients.filter((p) =>
        patients.some((sp) => sp.id === p.id)
      ),
    });
  };

  const validateStep = (step: BookingStep): boolean => {
    const data = bookingDataRef.current;
    switch (step) {
      case 1:
        if (!SHOW_SERVICE_SELECTION_STEP) {
          if (!data.selectedCategory) {
            setError(t("validation.selectCategoryOrService"));
            toast.error(t("validation.selectCategoryOrService"));
            return false;
          }
          break;
        }
        if (!data.selectedCategory && !data.selectedService) {
          setError(t("validation.selectCategoryOrService"));
          toast.error(t("validation.selectCategoryOrService"));
          return false;
        }
        break;
      case 2:
        if (!data.selectedDoctor) {
          setError(t("validation.selectDoctor"));
          toast.error(t("validation.selectDoctor"));
          return false;
        }
        if (
          data.selectedCategory?.id != null &&
          !doctorMatchesCategoryId(
            data.selectedDoctor,
            data.selectedCategory.id,
          )
        ) {
          setError(t("validation.selectDoctor"));
          toast.error(t("validation.selectDoctor"));
          return false;
        }
        break;
      case 3:
        if (!data.selectedLocation) {
          setError(t("validation.selectLocation"));
          toast.error(t("validation.selectLocation"));
          return false;
        }
        if (data.selectedDates.length < 1) {
          setError(t("validation.selectAtLeastOneAppointment"));
          toast.error(t("validation.selectAtLeastOneAppointment"));
          return false;
        }
        break;
      case 4:
        if (data.selectedPatients.length === 0) {
          setError(t("validation.selectAtLeastOnePatient"));
          toast.error(t("validation.selectAtLeastOnePatient"));
          return false;
        }
        if (!data.healthInfo.painLocation.trim()) {
          setError(t("validation.specifyPainLocation"));
          toast.error(t("validation.specifyPainLocation"));
          return false;
        }
        // Backend requires category_id when service_id is absent.
        if (!data.selectedCategory?.id && !data.selectedService?.id) {
          setError(t("validation.selectCategoryOrService"));
          toast.error(t("validation.selectCategoryOrService"));
          return false;
        }
        break;
      case 5:
        if (!data.paymentMethod) {
          setError(t("validation.selectPaymentMethod"));
          toast.error(t("validation.selectPaymentMethod"));
          return false;
        }
        break;
    }
    setError(null);
    return true;
  };

  const submitBooking = async () => {
    if (submittingRef.current) return;
    submittingRef.current = true;
    try {
      setIsLoading(true);
      setError(null);
      
      // Upload attachments and get their IDs
      const attachmentIds: number[] = [];
      for (const file of bookingData.healthInfo.attachments || []) {
        
        const formData = new FormData();
        formData.append("attachment[]", file);
        const attachmentResponse = await ClientAPI.uploadAttachment(
          formData,
          "ar"
        );
        attachmentIds.push(attachmentResponse.data[0].original);
      }

      // The website has no logged-in client. Local patient ids (Date.now())
      // are not server patients. Always send guest_info unless a real clientId exists.
      // Sending only patient_ids for 2+ patients creates a reservation with no client,
      // and payment summary then returns "Reservation has no associated client."
      const guest = bookingData.selectedPatients?.[0] ?? null;
      const hasServerClient = Number(bookingData.clientId) > 0;

      // Check if selected category has has_service: false
      const selectedCategory = bookingData.selectedCategory as (Category & { has_service?: boolean }) | null;
      const categoryHasNoService = selectedCategory?.has_service === false;
      
            
      const { nationalityName, nationalityId } = getPatientNationalityContext();
      const primaryPatient = bookingData.selectedPatients?.[0];
      const resolvedNationalityId =
        nationalityId ??
        primaryPatient?.nationality_id ??
        resolveNationalityId(
          primaryPatient?.nationality ?? nationalityName,
          nationalityOptions
        );

      const reservationData: any = {
        service_id: categoryHasNoService ? null : bookingData.selectedService?.id,
        category_id: bookingData.selectedCategory?.id,
        doctor_id: bookingData.selectedDoctor?.id,
        sessions_count:
          bookingData.selectedPackage?.sessions_count ??
          bookingData.sessionsCount,
        sub_total: bookingData.pricing.subTotal,
        total_amount: bookingData.pricing.subTotal,
        transaction_reference: `txn_${Date.now()}`,
        pain_location: bookingData.healthInfo.painLocation,
        notes: [
          bookingData.healthInfo.symptoms,
          bookingData.healthInfo.medicalHistory,
          bookingData.healthInfo.currentMedications,
          bookingData.healthInfo.allergies,
          bookingData.healthInfo.notes,
        ]
          .filter(Boolean)
          .join("\n"),
        dates: bookingData.selectedDates.map((date) => ({
          start_time: date.start_time,
          end_time: date.end_time,
          time_period: date.time_period,
        })),
        attachments: attachmentIds,
        ...(resolvedNationalityId != null
          ? { nationality_id: resolvedNationalityId }
          : {}),
      };
      if (bookingData.selectedPackage) {
        reservationData.package_id = bookingData.selectedPackage.id;
        reservationData.sessions_count =
          bookingData.selectedPackage.sessions_count;
        delete reservationData.sub_total;
        delete reservationData.total_amount;
        delete reservationData.fees;
      }
      // Handle guest booking
      if (!hasServerClient && guest) {
        reservationData.is_guest = true;
        reservationData.guest_info = {
          name: guest.name,
          email: guest.email,
          mobile: guest.phone,
          address: bookingData.selectedLocation?.address || "N/A",
          city: bookingData.selectedLocation?.city || "N/A",
          country: bookingData.selectedLocation?.country || "N/A",
          nationality: guest.nationality,
          ...(resolvedNationalityId != null
            ? {
                nationality_id: resolvedNationalityId,
                guest_nationality_id: resolvedNationalityId,
              }
            : {}),
          date_of_birth: guest.birthDate,
          gender: guest.gender,
          national_id: guest.idNumber?.trim() || "",
          blood_group: guest.bloodType || "",
          languages_spoken: "ar",
        };
        reservationData.address_city =
          bookingData.selectedLocation?.city || "N/A";
        reservationData.address_country =
          bookingData.selectedLocation?.country || "N/A";
        reservationData.address_state =
          bookingData.selectedLocation?.state || "N/A";
        reservationData.address_link =
          bookingData.selectedLocation?.link || "N/A";
      } else if (hasServerClient) {
        // Handle registered user
        reservationData.client_id = bookingData.clientId;
        reservationData.address_id = bookingData.addressId;
        reservationData.patient_ids = bookingData.selectedPatients.map(
          (p) => p.id
        );
      } else {
        // No guest patient selected and no authenticated client — do not
        // create a reservation that payment APIs will reject (e.g. 3021).
        throw new Error(t("messages.reservationWithoutClient"));
      }

      // Send request
      const response = bookingData.selectedPackage
        ? await ClientAPI.createReservationWithPackage(reservationData, locale)
        : await ClientAPI.createReservation(reservationData, locale);
      
      const created = Array.isArray(response?.data)
        ? response.data[0]
        : response?.data;
      if (!created?.id) {
        throw new Error(extractApiMessage(response, t("messages.bookingFailed")));
      }
      if (!created.patient && created.client_id == null && !created.client) {
        throw new Error(t("messages.reservationWithoutClient"));
      }
      setReservationId(created.id);
      persistReservationId(created.id);
      setBookingData((prev) => applyReservationPricingFromApi(prev, created));
      trackEvent(GTM_EVENTS.RESERVATION_CREATED, {
        reservation_id: created.id,
        source: "booking_flow",
        package_id: bookingData.selectedPackage?.id,
        doctor_id: bookingData.selectedDoctor?.id,
        category_id: bookingData.selectedCategory?.id,
      });

      const summaryResponse = await ClientAPI.getPaymentSummary(created.id, locale);
      if (summaryResponse?.status === false) {
        throw new Error(
          extractApiMessage(summaryResponse, t("messages.reservationWithoutClient"))
        );
      }
      if (summaryResponse?.data) {
        setBookingData((prev) =>
          applyPaymentSummaryToBooking(
            prev,
            summaryResponse.data as PaymentSummaryData,
            prev.paymentMethod
          )
        );
      }

      setCurrentStep(5);
    } catch (error: any) {
      console.error(error);
      if (isClientApiError(error) && error.isPackageOutOfStock()) {
        setOutOfStock(true);
        return;
      }
      const message =
        (isClientApiError(error) && error.message) ||
        error.message ||
        t("messages.error");
      setError(message);
      toast.error(message);
    } finally {
      submittingRef.current = false;
      setIsLoading(false);
    }
  };

  const startHostedTelrPay = async () => {
    if (!reservationId) {
      throw new Error(t("messages.reservationIdMissing"));
    }

    const selected = normalizePaymentMethod(bookingData.paymentMethod);
    const pendingMethod = selected === "apple_pay" ? "apple_pay" : "hpp";

    persistReservationId(reservationId);
    persistPendingPayment({
      reservationId,
      provider: "telr",
      method: pendingMethod,
    });
    const telrResponse = await ClientAPI.payReservationWithTelr(
      reservationId,
      locale
    );
    trackEvent(GTM_EVENTS.RESERVATION_PAYMENT, {
      reservation_id: reservationId,
      payment_method: selected === "apple_pay" ? "apple_pay" : "telr",
      source: "booking_flow",
      checkout: "hosted",
    });
    const redirectUrl = extractTelrRedirectUrl(telrResponse);
    route.push(redirectUrl);
  };

  const startTamaraPay = async () => {
    if (!reservationId) {
      throw new Error(t("messages.reservationIdMissing"));
    }

    const customerEmail =
      bookingData.selectedPatients?.find((p) => p.email?.trim())?.email ||
      undefined;

    try {
      trackEvent(GTM_EVENTS.RESERVATION_PAYMENT, {
        reservation_id: reservationId,
        payment_method: "tamara",
        source: "booking_flow",
        checkout: "tamara",
      });
      await startTamaraCheckoutRedirect({
        reservationId,
        locale,
        customerEmail,
      });
    } catch (error: unknown) {
      if (error instanceof TamaraAlreadyPaidError) {
        route.push(
          `/${locale}/success/${encodeURIComponent(String(reservationId))}`
        );
        return;
      }
      throw new Error(
        mapTamaraStartError(error, {
          alreadyPaid: t("tamara.alreadyPaid"),
          inProgress: t("tamara.paymentInProgress"),
          rejected:
            (isClientApiError(error) && error.message) || t("tamara.rejected"),
          unavailable: t("tamara.unavailable"),
          fallback: t("messages.paymentFailed"),
        })
      );
    }
  };

  const startMispayPay = async () => {
    if (!reservationId) {
      throw new Error(t("messages.reservationIdMissing"));
    }

    const customerEmail =
      bookingData.selectedPatients?.find((p) => p.email?.trim())?.email ||
      undefined;

    try {
      trackEvent(GTM_EVENTS.RESERVATION_PAYMENT, {
        reservation_id: reservationId,
        payment_method: "mispay",
        source: "booking_flow",
        checkout: "mispay",
      });
      await startMispayCheckoutRedirect({
        reservationId,
        locale,
        customerEmail,
      });
    } catch (error: unknown) {
      if (error instanceof MispayAlreadyPaidError) {
        route.push(
          `/${locale}/success/${encodeURIComponent(String(reservationId))}`
        );
        return;
      }
      throw new Error(
        mapMispayStartError(error, {
          alreadyPaid: t("mispay.alreadyPaid"),
          inProgress: t("mispay.paymentInProgress"),
          rejected:
            (isClientApiError(error) && error.message) || t("mispay.rejected"),
          unavailable: t("mispay.unavailable"),
          outOfRange:
            (isClientApiError(error) && error.message) || t("mispay.outOfRange"),
          fallback: t("messages.paymentFailed"),
        })
      );
    }
  };

  const handleSeamlessPaid = (meta: {
    paymentId?: string | null;
    reservationId: number;
  }) => {
    trackEvent(GTM_EVENTS.RESERVATION_PAYMENT, {
      reservation_id: meta.reservationId,
      payment_method: "telr",
      source: "booking_flow",
      checkout: "seamless",
    });
    const ref = meta.paymentId || String(meta.reservationId);
    route.push(`/${locale}/success/${encodeURIComponent(ref)}`);
  };

  const completePayment = async () => {
    try {
      setIsLoading(true);
      setError(null);

      if (!reservationId) {
        throw new Error(t("messages.reservationIdMissing"));
      }

      persistReservationId(reservationId);

      const summaryResponse = await ClientAPI.getPaymentSummary(
        reservationId,
        locale
      );
      if (summaryResponse?.data) {
        setBookingData((prev) =>
          applyPaymentSummaryToBooking(
            prev,
            summaryResponse.data as PaymentSummaryData,
            prev.paymentMethod
          )
        );
      }

      if (bookingData.paymentMethod === "cash") {
        const cashResponse = await ClientAPI.payReservationWithCash(
          reservationId,
          locale
        );
        setBookingData((prev) => ({
          ...prev,
          paymentMethod: "cash",
          paymentStatus: "cash_pending",
        }));
        clearCheckoutStorage();
        trackEvent(GTM_EVENTS.RESERVATION_PAYMENT, {
          reservation_id: reservationId,
          payment_method: "cash",
          source: "booking_flow",
        });
        toast.success(
          extractApiMessage(cashResponse, t("messages.cashPendingConfirmed"))
        );
        setCurrentStep(6);
      } else if (bookingData.paymentMethod === "tamara") {
        await startTamaraPay();
      } else if (bookingData.paymentMethod === "mispay") {
        await startMispayPay();
      } else {
        await startHostedTelrPay();
      }
    } catch (error: any) {
      console.error("Payment Error:", error);
      setError(error.message || t("messages.error"));
      toast.error(error.message || t("messages.paymentFailed"));
    } finally {
      setIsLoading(false);
    }
  };

  const nextStep = () => {
    if (currentStep === 4) {
      if (validateStep(currentStep)) {
        submitBooking(); // Submit reservation after Step 4
      }
      return;
    }
    if (validateStep(currentStep)) {
      setCurrentStep((prev) => Math.min(prev + 1, 6) as BookingStep);
    }
  };

  const prevStep = () => {
    setCurrentStep((prev) => Math.max(prev - 1, 1) as BookingStep);
  };

  const goToStep = (step: BookingStep) => {
    if (step < currentStep && currentStep < 6) setCurrentStep(step);
  };

  const renderStepContent = () => {
    switch (currentStep) {
      case 1:
        return (
          <Step1SpecialtySelection
            categoriesData={categoriesData}
            servicesData={servicesData}
            countriesData={countriesData}
            statesData={statesData}
            nationalitiesData={nationalitiesData}
            bookingData={bookingData}
            updateBookingData={updateBookingData}
            onNext={nextStep}
            showServiceSelection={SHOW_SERVICE_SELECTION_STEP}
            locale={locale}
          />
        );
      case 2:
        return (
          <Step2DoctorSelection
            doctorsData={{ data: filteredDoctors }}
            packagesData={packagesData}
            categoriesData={categoriesData}
            citiesData={citiesData}
            bookingData={bookingData}
            updateBookingData={updateBookingData}
            onNext={nextStep}
            onPrev={prevStep}
            onOpenProfile={(doctor) => openModal("doctorProfile", doctor)}
            isLoading={isLoading || doctorsLoading}
            locale={locale}
            sortCityId={resolveCityIdForDoctorSort()}
          />
        );
      case 3:
        return (
          <Step3LocationTime
            bookingData={bookingData}
            updateBookingData={updateBookingData}
            savedLocations={savedLocations}
            onNext={nextStep}
            onPrev={prevStep}
            onOpenLocationPicker={() => openModal("locationPicker")}
            onEditLocation={(location: Location) => {
              setEditingLocation(location);
              setModals((prev) => ({ ...prev, locationPicker: true }));
            }}
            onDeleteLocation={(id: number) => {
              const updated = savedLocations.filter((loc) => loc.id !== id);
              updateSavedLocations(updated);
            }}
          />
        );
      case 4:
        return (
          <Step4PatientInfo
            bookingData={bookingData}
            updateBookingData={updateBookingData}
            savedPatients={savedPatients}
            updateSavedPatients={updateSavedPatients}
            onNext={nextStep}
            onPrev={prevStep}
            onOpenAddPatient={(patient?: Patient) => {
              setModals((prev) => ({ ...prev, addPatient: true }));
              setEditingPatient(patient || null);
            }}
          />
        );
      case 5:
        return (
          <Step5Payment
            bookingData={bookingData}
            updateBookingData={updateBookingData}
            reservationId={reservationId}
            onNext={completePayment}
            onPrev={prevStep}
            isLoading={isLoading}
            onHostedTelrPay={async () => {
              try {
                setIsLoading(true);
                await startHostedTelrPay();
              } catch (error: unknown) {
                const message =
                  error instanceof Error
                    ? error.message
                    : t("messages.paymentFailed");
                setError(message);
                toast.error(message);
              } finally {
                setIsLoading(false);
              }
            }}
            onTamaraPay={async () => {
              try {
                setIsLoading(true);
                await startTamaraPay();
              } catch (error: unknown) {
                const message =
                  error instanceof Error
                    ? error.message
                    : t("messages.paymentFailed");
                setError(message);
                toast.error(message);
              } finally {
                setIsLoading(false);
              }
            }}
            onMispayPay={async () => {
              try {
                setIsLoading(true);
                await startMispayPay();
              } catch (error: unknown) {
                const message =
                  error instanceof Error
                    ? error.message
                    : t("messages.paymentFailed");
                setError(message);
                toast.error(message);
              } finally {
                setIsLoading(false);
              }
            }}
            onSeamlessPaid={handleSeamlessPaid}
          />
        );
      case 6:
        return (
          <Step6Confirmation
            bookingData={bookingData}
            reservationId={reservationId}
          />
        );
      default:
        return null;
    }
  };

  useEffect(() => {
    if (tourActive) return;
    window.scrollTo({ top: 0, behavior: "smooth" });
  }, [currentStep, tourActive]);

  return (
    <div className="relative mx-auto flex w-full flex-col items-center px-3 pb-20 pt-6 sm:px-6 sm:pt-8 lg:px-8">
      <div
        className="pointer-events-none absolute inset-x-0 top-0 -z-10 h-[520px] bg-ice-gradient"
        aria-hidden
      />
      <div
        className="pointer-events-none absolute -top-24 start-1/2 -z-10 size-[420px] -translate-x-1/2 rounded-full bg-sky/20 blur-3xl rtl:translate-x-1/2"
        aria-hidden
      />

      <header className="w-full max-w-[1200px] rounded-4xl border border-white/80 bg-white/90 p-5 shadow-card backdrop-blur-md sm:p-8">
        <span className="hh-eyebrow">{t("shell.eyebrow")}</span>
        <h1 className="mt-3 text-heading font-bold tracking-tight text-brand sm:text-heading-lg">
          {heading || t("shell.title")}
        </h1>
        <p className="mt-2 max-w-2xl text-body-sm leading-7 text-ink-soft sm:text-body">
          {t("shell.subtitle")}
        </p>
        {reassurancePoints.length > 0 && (
          <ul className="mt-4 flex flex-wrap gap-2">
            {reassurancePoints.map((point) => (
              <li
                key={point}
                className="inline-flex items-center gap-1.5 rounded-full border border-line-soft bg-white px-3 py-1.5 text-xs font-semibold text-ink-soft"
              >
                <span className="flex size-4 items-center justify-center rounded-full bg-success-soft">
                  <Check className="size-3 text-success-strong" aria-hidden />
                </span>
                {point}
              </li>
            ))}
          </ul>
        )}

        <div className="mt-6" data-tour="booking-stepper">
          <div className="sm:hidden">
            <div className="flex items-center justify-between gap-3">
              <p className="text-sm font-semibold text-brand">
                {steps[currentStep - 1]?.label}
              </p>
              <p className="text-xs font-medium text-ink-muted">
                {t("shell.stepOf", { current: currentStep, total: steps.length })}
              </p>
            </div>
            <div className="mt-3 h-2 overflow-hidden rounded-full bg-brand-100">
              <div
                className="h-full rounded-full bg-gradient-to-l from-sky to-brand transition-all duration-500 ease-out-expo ltr:bg-gradient-to-r"
                style={{ width: `${(currentStep / steps.length) * 100}%` }}
              />
            </div>
          </div>

          <ol className="relative hidden grid-cols-6 sm:grid">
            <div className="absolute start-[8%] end-[8%] top-5 h-1 rounded-full bg-brand-100" aria-hidden />
            <div
              className="absolute start-[8%] top-5 h-1 rounded-full bg-brand transition-all duration-500 ease-out-expo"
              style={{ width: `${((currentStep - 1) / Math.max(steps.length - 1, 1)) * 84}%` }}
              aria-hidden
            />
            {steps.map(({ label, n, state }) => {
              const reachable = state === "done" && currentStep < 6;
              return (
                <li key={n} className="relative z-[1] flex flex-col items-center gap-2 text-center">
                  <button
                    type="button"
                    disabled={!reachable}
                    onClick={() => reachable && goToStep(n)}
                    className={`flex size-10 items-center justify-center rounded-full text-sm font-bold transition ${
                      state === "current"
                        ? "bg-brand text-white ring-4 ring-sky/25"
                        : state === "done"
                          ? "bg-sky text-white"
                          : "border-2 border-line bg-white text-ink-subtle"
                    } ${reachable ? "cursor-pointer hover:scale-105 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-sky/40" : "cursor-default"}`}
                    aria-label={label}
                    aria-current={state === "current" ? "step" : undefined}
                  >
                    {state === "done" ? <Check className="h-4 w-4" aria-hidden /> : n}
                  </button>
                  <span
                    className={`max-w-full truncate px-1 text-xs font-semibold ${
                      state === "upcoming" ? "text-ink-subtle" : "text-brand"
                    }`}
                  >
                    {label}
                  </span>
                </li>
              );
            })}
          </ol>
        </div>
      </header>

      <section
        className="mt-3 w-full max-w-[1200px] rounded-3xl border border-line-soft bg-white p-3 shadow-soft sm:mt-4 sm:p-4"
        aria-label={t("shell.summaryTitle")}
      >
        <div className="mb-2.5 flex flex-wrap items-baseline justify-between gap-2 px-1">
          <h2 className="text-sm font-bold text-brand">{t("shell.summaryTitle")}</h2>
          <p className="hidden text-xs text-ink-muted sm:block">{t("shell.summaryHint")}</p>
        </div>
        <dl className="scrollbar-none -mx-3 flex snap-x gap-2 overflow-x-auto px-3 sm:mx-0 sm:grid sm:grid-cols-3 sm:overflow-visible sm:px-0 lg:grid-cols-6">
          {summaryItems.map((item) => (
            <div
              key={item.label}
              className={`min-w-[9.5rem] shrink-0 snap-start rounded-2xl px-3 py-2.5 sm:min-w-0 ${
                item.value ? "bg-sky-50" : "border border-dashed border-line-soft"
              }`}
            >
              <dt className="text-[11px] font-semibold text-ink-subtle">
                {item.label}
              </dt>
              <dd
                className={`mt-0.5 truncate text-sm font-bold ${
                  item.value ? "text-brand" : "font-medium text-ink-subtle"
                }`}
              >
                {item.value || t("shell.empty")}
              </dd>
            </div>
          ))}
        </dl>
      </section>

      <div className="relative mt-5 w-full max-w-[1200px] min-h-[520px] px-0.5 sm:mt-6">
        {!tourActive && tourCompleted && (
          <div
            className="group/tour fixed bottom-28 start-3 z-[100] sm:start-5"
          >
            <div className="relative">
              <span className="pointer-events-none absolute start-full top-1/2 ms-2 -translate-y-1/2 whitespace-nowrap rounded-lg bg-white px-2.5 py-1 text-xs font-medium text-ink-soft opacity-0 shadow-soft transition-opacity duration-200 group-hover/tour:opacity-100 group-focus-within/tour:opacity-100 sm:ms-3">
                {t("tour.restart")}
              </span>
              <button
                type="button"
                onClick={() => setTourActive(true)}
                className="flex h-11 w-11 sm:h-12 sm:w-12 items-center justify-center rounded-full bg-brand text-white shadow-card transition-transform hover:scale-105 hover:bg-brand-950"
                aria-label={t("tour.restart")}
              >
                <Compass className="h-5 w-5" aria-hidden />
              </button>
            </div>
          </div>
        )}
        {renderStepContent()}
      </div>

      <AddPatientModal
        isOpen={modals.addPatient}
        onClose={() => closeModal("addPatient")}
        onSave={savePatient}
        patient={editingPatient}
        nationalityOptions={nationalityOptions}
      />
      <LocationPickerModal
        isOpen={modals.locationPicker}
        onClose={() => closeModal("locationPicker")}
        onSave={saveLocation}
        savedLocations={savedLocations}
        updateSavedLocations={updateSavedLocations}
        countriesData={countriesData}
        statesData={statesData}
        citiesData={citiesData}
        initialLocation={editingLocation}
      />
      <SymptomsSearchModal
        isOpen={modals.symptomsSearch}
        onClose={() => closeModal("symptomsSearch")}
        onSelect={(symptoms) => {
          updateBookingData({ selectedSymptoms: symptoms });
          closeModal("symptomsSearch");
        }}
      />
      <DoctorProfileModal
        isOpen={modals.doctorProfile}
        onClose={() => closeModal("doctorProfile")}
        doctor={profileDoctor}
        updateBookingData={updateBookingData}
        onSelectDoctor={nextStep}
        locale={locale}
      />

      <BookingReservationTour
        active={tourActive}
        onClose={() => setTourActive(false)}
        currentBookingStep={currentStep}
        onBookingStepChange={(step) => setCurrentStep(step)}
      />

      <AlertDialog open={outOfStock}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>
              {t("messages.offerOutOfStockTitle")}
            </AlertDialogTitle>
            <AlertDialogDescription>
              {t("messages.offerOutOfStockBody")}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogAction asChild>
              <Link href={localePath(locale, OFFERS_WEBSITE_BASE_PATH)}>
                {t("messages.backToOffers")}
              </Link>
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
