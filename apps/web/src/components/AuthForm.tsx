"use client";

import { useTranslations } from "next-intl";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { type FormEvent, useState } from "react";
import { authClient } from "@/lib/auth-client";

interface AuthFormProps {
  mode: "sign-in" | "sign-up";
  inviteToken?: string;
}

export function AuthForm({ mode, inviteToken }: AuthFormProps) {
  const t = useTranslations("auth");
  const nav = useTranslations("nav");
  const router = useRouter();

  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const isSignUp = mode === "sign-up";

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);
    setSubmitting(true);

    try {
      if (isSignUp) {
        const result = await authClient.signUp.email({
          name: name.trim(),
          email: email.trim().toLowerCase(),
          password,
        });
        if (result.error) {
          setError(result.error.message ?? t("genericError"));
          return;
        }
        const nextUrl = inviteToken
          ? `/onboarding?invite=${encodeURIComponent(inviteToken)}`
          : "/onboarding";
        router.push(nextUrl);
        router.refresh();
      } else {
        const result = await authClient.signIn.email({
          email: email.trim().toLowerCase(),
          password,
        });
        if (result.error) {
          setError(result.error.message ?? t("genericError"));
          return;
        }
        const nextUrl = inviteToken
          ? `/onboarding?invite=${encodeURIComponent(inviteToken)}`
          : "/";
        router.push(nextUrl);
        router.refresh();
      }
    } catch {
      setError(t("genericError"));
    } finally {
      setSubmitting(false);
    }
  }

  const alternateHref = inviteToken
    ? `${isSignUp ? "/sign-in" : "/sign-up"}?invite=${encodeURIComponent(inviteToken)}`
    : isSignUp
      ? "/sign-in"
      : "/sign-up";

  return (
    <div className="card stack">
      <div>
        <h1 style={{ margin: "0 0 0.25rem" }}>
          {isSignUp ? t("signUpTitle") : t("signInTitle")}
        </h1>
        <p className="muted" style={{ margin: 0 }}>
          {isSignUp ? t("signUpSubtitle") : t("signInSubtitle")}
        </p>
      </div>

      {inviteToken && <div className="alert-info">{t("inviteBanner")}</div>}
      {error && <div className="alert-error">{error}</div>}

      <form onSubmit={(e) => void handleSubmit(e)} className="stack">
        {isSignUp && (
          <div className="field">
            <label htmlFor="auth-name">{t("nameLabel")}</label>
            <input
              id="auth-name"
              type="text"
              required
              autoComplete="name"
              placeholder={t("namePlaceholder")}
              value={name}
              onChange={(e) => setName(e.target.value)}
            />
          </div>
        )}

        <div className="field">
          <label htmlFor="auth-email">{t("emailLabel")}</label>
          <input
            id="auth-email"
            type="email"
            required
            autoComplete="email"
            placeholder={t("emailPlaceholder")}
            value={email}
            onChange={(e) => setEmail(e.target.value)}
          />
        </div>

        <div className="field">
          <label htmlFor="auth-password">{t("passwordLabel")}</label>
          <input
            id="auth-password"
            type="password"
            required
            minLength={8}
            autoComplete={isSignUp ? "new-password" : "current-password"}
            placeholder={t("passwordPlaceholder")}
            value={password}
            onChange={(e) => setPassword(e.target.value)}
          />
        </div>

        <button type="submit" className="btn btn-primary" disabled={submitting}>
          {submitting
            ? t("submitting")
            : isSignUp
              ? t("signUpButton")
              : t("signInButton")}
        </button>
      </form>

      <p className="muted" style={{ margin: 0, fontSize: "0.9rem" }}>
        {isSignUp ? t("haveAccount") : t("noAccount")}{" "}
        <Link href={alternateHref}>
          {isSignUp ? nav("signIn") : nav("signUp")}
        </Link>
      </p>
    </div>
  );
}
