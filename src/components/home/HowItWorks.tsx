import { CalendarClock, CreditCard, Stethoscope, UserRoundCheck } from "lucide-react";
import { getTranslations } from "@/lib/i18n";
import { Section, SectionHeader } from "@/components/Shared/Section";

const ICONS = [Stethoscope, UserRoundCheck, CalendarClock, CreditCard];

export default async function HowItWorks({ locale }: { locale: string }) {
  const { t, raw } = await getTranslations(locale, ["homepage"]);
  const steps = raw<{ title: string; body: string }[]>("hh_home.steps") ?? [];
  if (!steps.length) return null;

  return (
    <Section tone="subtle" className="border-y border-line-soft">
      <SectionHeader eyebrow={t("hh_home.how_eyebrow")} title={t("hh_home.how_title")} description={t("hh_home.how_desc")} />
      <ol className="relative grid gap-4 sm:grid-cols-2 lg:grid-cols-4 lg:gap-6">
        <span aria-hidden className="pointer-events-none absolute inset-x-[12%] top-8 hidden h-px border-t-2 border-dashed border-sky/30 lg:block" />
        {steps.map((step, i) => {
          const Icon = ICONS[i % ICONS.length];
          return (
            <li key={step.title} className="reveal relative flex flex-col gap-4 rounded-3xl border border-line-soft bg-white p-6 shadow-card">
              <div className="flex items-center justify-between">
                <span className="relative inline-flex size-16 items-center justify-center rounded-2xl bg-brand text-white shadow-cta">
                  <Icon className="size-7" aria-hidden />
                </span>
                <span className="text-display font-extrabold text-brand-100 tabular-nums" aria-hidden>
                  {String(i + 1).padStart(2, "0")}
                </span>
              </div>
              <h3 className="text-heading-sm text-ink">{step.title}</h3>
              <p className="text-body-sm text-ink-soft">{step.body}</p>
            </li>
          );
        })}
      </ol>
    </Section>
  );
}
