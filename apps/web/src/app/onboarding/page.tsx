import { getTranslations } from "next-intl/server";
import Link from "next/link";
import { redirect } from "next/navigation";
import { LocaleSwitcher } from "@/components/LocaleSwitcher";
import { OnboardingClient } from "@/components/OnboardingClient";
import { getCurrentMemberContext } from "@/lib/session";

export const dynamic = "force-dynamic";

export default async function OnboardingPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const params = await searchParams;
  const rawInvite = params.invite;
  const inviteToken = typeof rawInvite === "string" ? rawInvite : undefined;

  const { identity, memberContext } = await getCurrentMemberContext();
  if (!identity) {
    redirect(
      inviteToken
        ? `/sign-up?invite=${encodeURIComponent(inviteToken)}`
        : "/sign-in",
    );
  }
  if (memberContext) {
    redirect("/");
  }

  const appT = await getTranslations("app");

  return (
    <main className="page-shell">
      <header className="topbar">
        <Link href="/" className="brand">
          {appT("name")}
        </Link>
        <LocaleSwitcher />
      </header>
      <OnboardingClient
        defaultDisplayName={identity.name}
        {...(inviteToken ? { initialInviteToken: inviteToken } : {})}
      />
    </main>
  );
}
