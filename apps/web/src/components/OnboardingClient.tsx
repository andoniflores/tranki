"use client";

import type { Locale } from "@tranki/core";
import { useLocale, useTranslations } from "next-intl";
import { useRouter } from "next/navigation";
import { type FormEvent, useState } from "react";

interface OnboardingClientProps {
  defaultDisplayName: string;
  initialInviteToken?: string;
}

export function OnboardingClient({
  defaultDisplayName,
  initialInviteToken,
}: OnboardingClientProps) {
  const t = useTranslations("onboarding");
  const activeLocale = useLocale() as Locale;
  const router = useRouter();

  const [tab, setTab] = useState<"create" | "join">(
    initialInviteToken ? "join" : "create",
  );
  const [householdName, setHouseholdName] = useState("");
  const [displayName, setDisplayName] = useState(defaultDisplayName);
  const [locale, setLocale] = useState<Locale>(activeLocale);
  const [token, setToken] = useState(initialInviteToken ?? "");
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  function mapErrorCode(code?: string): string {
    switch (code) {
      case "HOUSEHOLD_CONFLICT":
        return t("errorConflict");
      case "INVITATION_NOT_FOUND":
        return t("errorNotFound");
      case "INVITATION_EXPIRED":
        return t("errorExpired");
      case "INVITATION_ACCEPTED":
        return t("errorAccepted");
      case "INVITATION_EMAIL_MISMATCH":
        return t("errorEmailMismatch");
      default:
        return t("errorGeneric");
    }
  }

  async function handleCreate(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);
    setSubmitting(true);

    try {
      const response = await fetch("/api/household", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          householdName,
          displayName,
          locale,
        }),
      });
      if (!response.ok) {
        const body = (await response.json().catch(() => ({}))) as {
          error?: string;
        };
        setError(mapErrorCode(body.error));
        return;
      }
      router.push("/");
      router.refresh();
    } catch {
      setError(t("errorGeneric"));
    } finally {
      setSubmitting(false);
    }
  }

  async function handleJoin(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);
    setSubmitting(true);

    try {
      const response = await fetch("/api/household/invitations/accept", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          token,
          displayName,
          locale,
        }),
      });
      if (!response.ok) {
        const body = (await response.json().catch(() => ({}))) as {
          error?: string;
        };
        setError(mapErrorCode(body.error));
        return;
      }
      router.push("/");
      router.refresh();
    } catch {
      setError(t("errorGeneric"));
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="card stack">
      <div>
        <h1 style={{ margin: "0 0 0.25rem" }}>{t("title")}</h1>
        <p className="muted" style={{ margin: 0 }}>
          {t("subtitle")}
        </p>
      </div>

      <div className="tabs" role="tablist">
        <button
          type="button"
          role="tab"
          aria-selected={tab === "create"}
          className={`tab-btn ${tab === "create" ? "active" : ""}`}
          onClick={() => {
            setError(null);
            setTab("create");
          }}
        >
          {t("createTab")}
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={tab === "join"}
          className={`tab-btn ${tab === "join" ? "active" : ""}`}
          onClick={() => {
            setError(null);
            setTab("join");
          }}
        >
          {t("joinTab")}
        </button>
      </div>

      {error && <div className="alert-error">{error}</div>}

      <form
        onSubmit={(e) => void (tab === "create" ? handleCreate(e) : handleJoin(e))}
        className="stack"
      >
        {tab === "create" ? (
          <div className="field">
            <label htmlFor="household-name">{t("householdNameLabel")}</label>
            <input
              id="household-name"
              type="text"
              required
              minLength={2}
              placeholder={t("householdNamePlaceholder")}
              value={householdName}
              onChange={(e) => setHouseholdName(e.target.value)}
            />
          </div>
        ) : (
          <div className="field">
            <label htmlFor="invite-token">{t("tokenLabel")}</label>
            <input
              id="invite-token"
              type="text"
              required
              minLength={16}
              placeholder={t("tokenPlaceholder")}
              value={token}
              onChange={(e) => setToken(e.target.value)}
            />
          </div>
        )}

        <div className="field">
          <label htmlFor="member-display-name">{t("displayNameLabel")}</label>
          <input
            id="member-display-name"
            type="text"
            required
            placeholder={t("displayNamePlaceholder")}
            value={displayName}
            onChange={(e) => setDisplayName(e.target.value)}
          />
        </div>

        <div className="field">
          <label htmlFor="member-locale">{t("languageLabel")}</label>
          <select
            id="member-locale"
            value={locale}
            onChange={(e) => setLocale(e.target.value as Locale)}
          >
            <option value="es">{t("spanishOption")}</option>
            <option value="en">{t("englishOption")}</option>
          </select>
        </div>

        <button type="submit" className="btn btn-primary" disabled={submitting}>
          {submitting
            ? t("creating")
            : tab === "create"
              ? t("createButton")
              : t("joinButton")}
        </button>
      </form>
    </div>
  );
}
