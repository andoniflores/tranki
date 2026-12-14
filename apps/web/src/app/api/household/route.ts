import { createHouseholdInputSchema } from "@tranki/core";
import {
  HouseholdConflictError,
  createHouseholdWithOwner,
  getDb,
} from "@tranki/db";
import { NextResponse } from "next/server";
import {
  LOCALE_COOKIE_NAME,
  getAuthenticatedIdentity,
  getCurrentMemberContext,
} from "@/lib/session";

export const dynamic = "force-dynamic";

export async function GET() {
  const { identity, memberContext } = await getCurrentMemberContext();
  if (!identity) {
    return NextResponse.json({ error: "UNAUTHORIZED" }, { status: 401 });
  }
  if (!memberContext) {
    return NextResponse.json(
      { error: "HOUSEHOLD_NOT_PROVISIONED" },
      { status: 404 },
    );
  }
  return NextResponse.json(memberContext, { status: 200 });
}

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

  const parsed = createHouseholdInputSchema.safeParse(rawBody);
  if (!parsed.success) {
    return NextResponse.json(
      {
        error: "VALIDATION_ERROR",
        issues: parsed.error.issues,
      },
      { status: 400 },
    );
  }

  try {
    const context = await createHouseholdWithOwner(getDb(), {
      authUserId: identity.authUserId,
      email: identity.email,
      displayName: parsed.data.displayName,
      householdName: parsed.data.householdName,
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
    throw error;
  }
}
