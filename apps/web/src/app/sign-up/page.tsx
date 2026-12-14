import { getTranslations } from "next-intl/server";
import Link from "next/link";
import { redirect } from "next/navigation";
import { AuthForm } from "@/components/AuthForm";
import { LocaleSwitcher } from "@/components/LocaleSwitcher";
import { getCurrentMemberContext } from "@/lib/session";

export const dynamic = "force-dynamic";

export default async function SignUpPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const params = await searchParams;
  const rawInvite = params.invite;
  const inviteToken = typeof rawInvite === "string" ? rawInvite : undefined;

  const { identity, memberContext } = await getCurrentMemberContext();
  if (memberContext) {
    redirect("/");
  }
  if (identity) {
    redirect(
      inviteToken
        ? `/onboarding?invite=${encodeURIComponent(inviteToken)}`
        : "/onboarding",
    );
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
      <AuthForm
        mode="sign-up"
        {...(inviteToken ? { inviteToken } : {})}
      />
    </main>
  );
}
