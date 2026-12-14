import { updateMemberLocaleInputSchema } from "@tranki/core";
import { getDb, updateMemberLocale } from "@tranki/db";
import { NextResponse } from "next/server";
import { LOCALE_COOKIE_NAME, getCurrentMemberContext } from "@/lib/session";

export const dynamic = "force-dynamic";

export async function PATCH(request: Request) {
  let rawBody: unknown;
  try {
    rawBody = await request.json();
  } catch {
    return NextResponse.json({ error: "INVALID_JSON" }, { status: 400 });
  }

  const parsed = updateMemberLocaleInputSchema.safeParse(rawBody);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "VALIDATION_ERROR", issues: parsed.error.issues },
      { status: 400 },
    );
  }

  const { memberContext } = await getCurrentMemberContext();
  if (memberContext) {
    await updateMemberLocale(getDb(), {
      householdId: memberContext.household.id,
      memberId: memberContext.member.id,
      locale: parsed.data.locale,
    });
  }

  const response = NextResponse.json(
    { locale: parsed.data.locale, persisted: Boolean(memberContext) },
    { status: 200 },
  );
  response.cookies.set(LOCALE_COOKIE_NAME, parsed.data.locale, {
    httpOnly: false,
    sameSite: "lax",
    path: "/",
    maxAge: 60 * 60 * 24 * 365,
  });
  return response;
}
