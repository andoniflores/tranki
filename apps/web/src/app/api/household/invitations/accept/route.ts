import { acceptHouseholdInviteInputSchema } from "@tranki/core";
import {
  HouseholdConflictError,
  InvitationError,
  acceptHouseholdInvitation,
  getDb,
} from "@tranki/db";
import { NextResponse } from "next/server";
import { LOCALE_COOKIE_NAME, getAuthenticatedIdentity } from "@/lib/session";

export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  const identity = await getAuthenticatedIdentity();
  if (!identity) {
    return NextResponse.json({ error: "UNAUTHORIZED" }, { status: 401 });
  }

  let rawBody: unknown;
  try {
    rawBody = await request.json();
  } catch {
    return NextResponse.json({ error: "INVALID_JSON" }, { status: 400 });
  }

  const parsed = acceptHouseholdInviteInputSchema.safeParse(rawBody);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "VALIDATION_ERROR", issues: parsed.error.issues },
      { status: 400 },
    );
  }

  try {
    const context = await acceptHouseholdInvitation(getDb(), {
      token: parsed.data.token,
      authUserId: identity.authUserId,
      email: identity.email,
      displayName: parsed.data.displayName,
      locale: parsed.data.locale,
    });

    const response = NextResponse.json(context, { status: 201 });
    response.cookies.set(LOCALE_COOKIE_NAME, context.member.locale, {
      httpOnly: false,
      sameSite: "lax",
      path: "/",
      maxAge: 60 * 60 * 24 * 365,
    });
    return response;
  } catch (error) {
    if (error instanceof HouseholdConflictError) {
      return NextResponse.json({ error: error.code }, { status: 409 });
    }
    if (error instanceof InvitationError) {
      const status =
        error.code === "INVITATION_NOT_FOUND"
          ? 404
          : error.code === "INVITATION_EMAIL_MISMATCH"
            ? 403
            : 409;
      return NextResponse.json({ error: error.code }, { status });
    }
    throw error;
  }
}
