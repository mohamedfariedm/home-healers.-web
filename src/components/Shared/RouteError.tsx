"use client";

import { useEffect } from "react";
import Link from "next/link";
import { AlertTriangle, Home, RotateCcw } from "lucide-react";
import { useParams } from "next/navigation";
import { EmptyState } from "@/components/Shared/EmptyState";
import { useTranslation } from "@/lib/i18n/client";
import { withLocale } from "@/lib/i18n/config";

export function RouteError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  const { t } = useTranslation("common");
  const params = useParams();
  const locale = (params?.locale as string) || "ar";

  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <div className="flex min-h-[70vh] items-center bg-ice-gradient px-4 py-16 sm:py-24">
      <EmptyState
        as="h1"
        tone="danger"
        icon={<AlertTriangle />}
        title={t("states.error_title")}
        description={t("states.error_body")}
        actions={
          <>
            <button
              type="button"
              onClick={reset}
              className="inline-flex min-h-12 items-center justify-center gap-2 rounded-2xl bg-brand px-6 font-semibold text-white shadow-cta transition hover:bg-brand-950 active:scale-[0.98]"
            >
              <RotateCcw className="size-4" aria-hidden />
              {t("states.retry")}
            </button>
            <Link
              href={withLocale(locale, "/")}
              className="inline-flex min-h-12 items-center justify-center gap-2 rounded-2xl border border-line bg-white px-6 font-semibold text-brand transition hover:border-brand hover:bg-brand-50"
            >
              <Home className="size-4" aria-hidden />
              {t("states.back_home")}
            </Link>
          </>
        }
      />
    </div>
  );
}
