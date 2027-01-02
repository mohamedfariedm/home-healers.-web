import { getTranslations as initTranslations } from "@/lib/i18n";
import ClientAPI from "@/lib/api";
import DoctorRegistrationForm from "@/components/doctor-registration-form";
import { getSettings } from "@/lib/cached-api";
import { createMetadata } from "@/lib/seo";


function getDoctorsApplySeo(settings: any) {
  return (
    settings?.data?.[0]?.setting?.seo?.["doctors-apply"] ||
    settings?.data?.[0]?.setting?.seo?.["doctor-apply"]
  );
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  const { t } = await initTranslations(locale, ["doctor-apply"]);
  const settings = await getSettings(locale);
  const seo = getDoctorsApplySeo(settings);

  return createMetadata(seo, locale, "/doctors-apply", {
    title: t("seo.title", {
      defaultValue: "Join Home Healers Medical Team",
    }),
    description: t("seo.description", {
      defaultValue:
        "Apply to become a doctor in our world-class healthcare network",
    }),
    keywords: t("seo.keywords", {
      defaultValue:
        "Home Healers, doctor application, healthcare, medical professionals",
    }),
  });
}

async function DoctorApplyPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  const { t } = await initTranslations(locale, ["doctor-apply"]);
  const [nationalities, settings] = await Promise.all([
    ClientAPI.getNationalities(locale),
    getSettings(locale),
  ]);
  const seo = getDoctorsApplySeo(settings);
  return (
    <div className="min-h-screen bg-white">
      {/* Hero Section */}
      <div className="px-3 pt-3">
        <section className="relative isolate overflow-hidden rounded-4xl bg-brand-gradient px-4 py-14 text-white sm:py-20">
          <div className="pointer-events-none absolute -end-24 -top-24 -z-10 size-80 rounded-full bg-sky/30 blur-3xl" aria-hidden />
          <div className="pointer-events-none absolute -bottom-32 -start-16 -z-10 size-72 rounded-full bg-sky/20 blur-3xl" aria-hidden />
          <div className="relative mx-auto max-w-3xl text-center">
            <h1 className="text-balance text-heading-lg font-bold leading-tight sm:text-display">
              {seo?.[locale]?.h1 ||
                t("hero.title", { defaultValue: "Join Our Medical Team" })}
            </h1>
            <p className="mx-auto mt-4 max-w-2xl text-pretty text-body text-white/80 sm:text-body-lg">
              {t("hero.subtitle", {
                defaultValue:
                  "Apply to become part of our world-class healthcare network. Your expertise can make a difference in patients' lives.",
              })}
            </p>
            <a
              href="#apply-form"
              data-gtm-event="doctor_apply_click"
              data-gtm-location="doctors_apply_hero"
              className="mt-8 inline-flex min-h-12 items-center rounded-2xl bg-white px-8 font-bold text-brand shadow-lift transition hover:bg-sky-50 active:scale-[0.98]"
            >
              {t("hero.cta", { defaultValue: "Start Your Application" })}
            </a>
          </div>
        </section>
      </div>

      {/* Form Section */}
      <main id="apply-form" className="scroll-mt-28 py-12 sm:py-16">
        <div className="container mx-auto px-4">
          <div className="max-w-4xl mx-auto">
            <h2 className="mb-3 text-center text-heading font-bold text-brand">
              {t("form.title", { defaultValue: "Doctor Application Form" })}
            </h2>
            <p className="mx-auto mb-8 max-w-2xl text-center text-ink-muted">
              {t("form.subtitle", {
                defaultValue:
                  "Please fill out the form below with accurate details to join our medical team.",
              })}
            </p>
            {nationalities && (
              <DoctorRegistrationForm
                nationalityOptions={nationalities?.data}
              />
            )}
          </div>
        </div>
      </main>
    </div>
  );
}

export default DoctorApplyPage;
