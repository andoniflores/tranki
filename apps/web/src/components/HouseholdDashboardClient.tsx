"use client";

import type { HouseholdInvitation, MemberContext } from "@tranki/core";
import { useTranslations } from "next-intl";
import { useRouter } from "next/navigation";
import { type FormEvent, useState } from "react";
import { authClient } from "@/lib/auth-client";

interface HouseholdDashboardClientProps {
  context: MemberContext;
  initialInvitations: HouseholdInvitation[];
}

export function HouseholdDashboardClient({
  context,
  initialInvitations,
}: HouseholdDashboardClientProps) {
  const t = useTranslations("dashboard");
  const nav = useTranslations("nav");
  const router = useRouter();

  const [invitations, setInvitations] =
    useState<HouseholdInvitation[]>(initialInvitations);
  const [inviteEmail, setInviteEmail] = useState("");
  const [inviteError, setInviteError] = useState<string | null>(null);
  const [inviting, setInviting] = useState(false);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [signingOut, setSigningOut] = useState(false);

  const isOwner = context.member.role === "owner";

  async function handleSignOut() {
    setSigningOut(true);
    try {
      await authClient.signOut();
      router.push("/sign-in");
      router.refresh();
    } finally {
      setSigningOut(false);
    }
  }

  async function handleInvite(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setInviteError(null);
    setInviting(true);

    try {
      const response = await fetch("/api/household/invitations", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: inviteEmail }),
      });

      const body = (await response.json().catch(() => ({}))) as {
        invitation?: HouseholdInvitation;
        error?: string;
      };

      if (!response.ok || !body.invitation) {
        if (body.error === "HOUSEHOLD_CONFLICT") {
          setInviteError(t("inviteErrorConflict"));
        } else if (body.error === "FORBIDDEN_HOUSEHOLD_ACTION") {
          setInviteError(t("inviteErrorForbidden"));
        } else {
          setInviteError(t("inviteErrorGeneric"));
        }
        return;
      }

      setInvitations((prev) => [...prev, body.invitation!]);
      setInviteEmail("");
    } catch {
      setInviteError(t("inviteErrorGeneric"));
    } finally {
      setInviting(false);
    }
  }

  async function copyInviteLink(invitation: HouseholdInvitation) {
    const url = `${window.location.origin}/sign-up?invite=${encodeURIComponent(invitation.token)}`;
    await navigator.clipboard.writeText(url);
    setCopiedId(invitation.id);
    setTimeout(() => setCopiedId((prev) => (prev === invitation.id ? null : prev)), 2000);
  }

  return (
    <div className="stack">
      <section className="card stack">
        <div className="row">
          <div>
            <p className="muted" style={{ margin: 0, fontSize: "0.85rem" }}>
              {t("householdLabel")}
            </p>
            <h1 style={{ margin: "0.15rem 0 0" }}>{context.household.name}</h1>
          </div>
          <div className="topbar-actions">
            <span className="badge badge-accent">
              {t("planLabel")}:{" "}
              {context.household.tier === "pro" ? t("tierPro") : t("tierFree")}
            </span>
            <button
              type="button"
              className="btn btn-secondary"
              onClick={() => void handleSignOut()}
              disabled={signingOut}
            >
              {nav("signOut")}
            </button>
          </div>
        </div>
      </section>

      <section className="card stack">
        <h2 style={{ margin: 0, fontSize: "1.1rem" }}>{t("membersTitle")}</h2>
        <ul className="list">
          {context.householdMembers.map((member) => (
            <li key={member.id} className="list-item">
              <div>
                <strong>{member.displayName}</strong>{" "}
                {member.id === context.member.id && (
                  <span className="badge badge-accent">{t("youBadge")}</span>
                )}
                <div className="muted" style={{ fontSize: "0.875rem" }}>
                  {member.email}
                </div>
              </div>
              <div className="topbar-actions">
                <span className="badge">
                  {member.role === "owner" ? t("roleOwner") : t("roleMember")}
                </span>
                <span className="badge">{member.locale.toUpperCase()}</span>
              </div>
            </li>
          ))}
        </ul>
      </section>

      {isOwner && (
        <section className="card stack">
          <div>
            <h2 style={{ margin: "0 0 0.25rem", fontSize: "1.1rem" }}>
              {t("inviteTitle")}
            </h2>
            <p className="muted" style={{ margin: 0, fontSize: "0.9rem" }}>
              {t("inviteDescription")}
            </p>
          </div>

          {inviteError && <div className="alert-error">{inviteError}</div>}

          <form onSubmit={(e) => void handleInvite(e)} className="stack">
            <div className="field">
              <label htmlFor="invite-email">{t("inviteEmailLabel")}</label>
              <input
                id="invite-email"
                type="email"
                required
                placeholder={t("inviteEmailPlaceholder")}
                value={inviteEmail}
                onChange={(e) => setInviteEmail(e.target.value)}
              />
            </div>
            <div>
              <button
                type="submit"
                className="btn btn-primary"
                disabled={inviting}
              >
                {inviting ? t("inviting") : t("inviteButton")}
              </button>
            </div>
          </form>

          <div className="stack" style={{ gap: "0.65rem" }}>
            <h3 style={{ margin: 0, fontSize: "0.95rem" }}>
              {t("pendingInvitesTitle")}
            </h3>
            {invitations.length === 0 ? (
              <p className="muted" style={{ margin: 0, fontSize: "0.9rem" }}>
                {t("noPendingInvites")}
              </p>
            ) : (
              <ul className="list">
                {invitations.map((inv) => (
                  <li key={inv.id} className="list-item">
                    <div>
                      <strong>{inv.invitedEmail}</strong>
                      <div className="muted" style={{ fontSize: "0.8rem" }}>
                        {t("expiresLabel")}:{" "}
                        {new Date(inv.expiresAt).toLocaleDateString()}
                      </div>
                    </div>
                    <button
                      type="button"
                      className="btn btn-secondary"
                      onClick={() => void copyInviteLink(inv)}
                    >
                      {copiedId === inv.id ? t("copied") : t("copyLink")}
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </section>
      )}
    </div>
  );
}
