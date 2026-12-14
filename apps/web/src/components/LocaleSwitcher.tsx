"use client";

import type { Locale } from "@tranki/core";
import { useLocale, useTranslations } from "next-intl";
import { useRouter } from "next/navigation";
import { useTransition } from "react";

export function LocaleSwitcher() {
  const currentLocale = useLocale() as Locale;
  const t = useTranslations("locale");
  const router = useRouter();
  const [isPending, startTransition] = useTransition();

  async function selectLocale(nextLocale: Locale) {
    if (nextLocale === currentLocale) return;

    await fetch("/api/member/locale", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ locale: nextLocale }),
    });

    startTransition(() => {
      router.refresh();
    });
  }

  return (
    <div className="locale-group" role="group" aria-label={t("label")}>
      <button
        type="button"
        className={`locale-btn ${currentLocale === "es" ? "active" : ""}`}
        onClick={() => void selectLocale("es")}
        disabled={isPending}
      >
        {t("es")}
      </button>
      <button
        type="button"
        className={`locale-btn ${currentLocale === "en" ? "active" : ""}`}
        onClick={() => void selectLocale("en")}
        disabled={isPending}
      >
        {t("en")}
      </button>
    </div>
  );
}
