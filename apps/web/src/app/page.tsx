import { getDb, listPendingHouseholdInvitations } from "@tranki/db";
import { getTranslations } from "next-intl/server";
import Link from "next/link";
import { redirect } from "next/navigation";
import { HouseholdDashboardClient } from "@/components/HouseholdDashboardClient";
import { LocaleSwitcher } from "@/components/LocaleSwitcher";
import { getCurrentMemberContext } from "@/lib/session";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  const { identity, memberContext } = await getCurrentMemberContext();

  if (identity && !memberContext) {
    redirect("/onboarding");
  }

  const t = await getTranslations("app");
  const nav = await getTranslations("nav");

  if (memberContext) {
    const pendingInvitations =
      memberContext.member.role === "owner"
        ? await listPendingHouseholdInvitations(
            getDb(),
            memberContext.household.id,
          )
        : [];

    return (
      <main className="page-shell">
        <header className="topbar">
          <span className="brand">{t("name")}</span>
          <LocaleSwitcher />
        </header>
        <HouseholdDashboardClient
          context={memberContext}
          initialInvitations={pendingInvitations}
        />
      </main>
    );
  }

  return (
    <main className="page-shell">
      <header className="topbar">
        <span className="brand">{t("name")}</span>
        <div className="topbar-actions">
          <LocaleSwitcher />
          <Link href="/sign-in" className="btn btn-secondary">
            {nav("signIn")}
          </Link>
          <Link href="/sign-up" className="btn btn-primary">
            {nav("signUp")}
          </Link>
        </div>
      </header>
      <section className="card stack">
        <div>
          <h1 style={{ margin: "0 0 0.5rem" }}>{t("name")}</h1>
          <p style={{ margin: "0 0 0.75rem", fontSize: "1.05rem" }}>
            {t("tagline")}
          </p>
          <p className="muted" style={{ margin: 0 }}>
            {t("sliceStatus")}
          </p>
        </div>
        <div className="topbar-actions">
          <Link href="/sign-up" className="btn btn-primary">
            {nav("signUp")}
          </Link>
          <Link href="/sign-in" className="btn btn-secondary">
            {nav("signIn")}
          </Link>
        </div>
      </section>
    </main>
  );
}
