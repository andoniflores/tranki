import { createHouseholdInviteInputSchema } from "@tranki/core";
import {
  ForbiddenHouseholdActionError,
  HouseholdConflictError,
  createHouseholdInvitation,
  getDb,
  listPendingHouseholdInvitations,
} from "@tranki/db";
import { NextResponse } from "next/server";
import { getCurrentMemberContext } from "@/lib/session";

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

  const invitations = await listPendingHouseholdInvitations(
    getDb(),
    memberContext.household.id,
  );

  return NextResponse.json({ invitations }, { status: 200 });
}

export async function POST(request: Request) {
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

  let rawBody: unknown;
  try {
    rawBody = await request.json();
  } catch {
    return NextResponse.json({ error: "INVALID_JSON" }, { status: 400 });
  }

  const parsed = createHouseholdInviteInputSchema.safeParse(rawBody);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "VALIDATION_ERROR", issues: parsed.error.issues },
      { status: 400 },
    );
  }

  try {
    const invitation = await createHouseholdInvitation(getDb(), {
      householdId: memberContext.household.id,
      invitedByMemberId: memberContext.member.id,
      invitedEmail: parsed.data.email,
    });
    return NextResponse.json({ invitation }, { status: 201 });
  } catch (error) {
    if (error instanceof ForbiddenHouseholdActionError) {
      return NextResponse.json({ error: error.code }, { status: 403 });
    }
    if (error instanceof HouseholdConflictError) {
      return NextResponse.json({ error: error.code }, { status: 409 });
    }
    throw error;
  }
}
