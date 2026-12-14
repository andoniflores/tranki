import { randomBytes } from "node:crypto";
import type {
  Household,
  HouseholdInvitation,
  Locale,
  Member,
  MemberContext,
} from "@tranki/core";
import { and, asc, eq, gt, isNull } from "drizzle-orm";
import type { Database } from "./index";
import { householdInvitations, households, members } from "./schema";

export class HouseholdConflictError extends Error {
  readonly code = "HOUSEHOLD_CONFLICT" as const;

  constructor(message: string) {
    super(message);
    this.name = "HouseholdConflictError";
  }
}

export class ForbiddenHouseholdActionError extends Error {
  readonly code = "FORBIDDEN_HOUSEHOLD_ACTION" as const;

  constructor(message: string) {
    super(message);
    this.name = "ForbiddenHouseholdActionError";
  }
}

export class InvitationError extends Error {
  readonly code:
    | "INVITATION_NOT_FOUND"
    | "INVITATION_EXPIRED"
    | "INVITATION_ACCEPTED"
    | "INVITATION_EMAIL_MISMATCH";

  constructor(
    code:
      | "INVITATION_NOT_FOUND"
      | "INVITATION_EXPIRED"
      | "INVITATION_ACCEPTED"
      | "INVITATION_EMAIL_MISMATCH",
    message: string,
  ) {
    super(message);
    this.name = "InvitationError";
    this.code = code;
  }
}

function toHousehold(row: typeof households.$inferSelect): Household {
  return {
    id: row.id,
    name: row.name,
    tier: row.tier,
  };
}

function toMember(row: typeof members.$inferSelect): Member {
  return {
    id: row.id,
    householdId: row.householdId,
    email: row.email,
    displayName: row.displayName,
    role: row.role,
    locale: row.locale,
  };
}

function toInvitation(
  row: typeof householdInvitations.$inferSelect,
): HouseholdInvitation {
  return {
    id: row.id,
    householdId: row.householdId,
    invitedByMemberId: row.invitedByMemberId,
    invitedEmail: row.invitedEmail,
    token: row.token,
    expiresAt: row.expiresAt.toISOString(),
    acceptedAt: row.acceptedAt ? row.acceptedAt.toISOString() : null,
  };
}

/**
 * Resolves an authenticated user's Household and Member context.
 * Returns null if the authenticated user has not yet provisioned or joined a Household.
 */
export async function findMemberContextByAuthUserId(
  db: Database,
  authUserId: string,
): Promise<MemberContext | null> {
  const [memberRow] = await db
    .select()
    .from(members)
    .where(eq(members.authUserId, authUserId))
    .limit(1);

  if (!memberRow) {
    return null;
  }

  const [householdRow] = await db
    .select()
    .from(households)
    .where(eq(households.id, memberRow.householdId))
    .limit(1);

  if (!householdRow) {
    return null;
  }

  const memberRows = await db
    .select()
    .from(members)
    .where(eq(members.householdId, householdRow.id))
    .orderBy(asc(members.createdAt));

  return {
    member: toMember(memberRow),
    household: toHousehold(householdRow),
    householdMembers: memberRows.map(toMember),
  };
}

/**
 * Atomically provisions a new Household and its initial owner Member.
 */
export async function createHouseholdWithOwner(
  db: Database,
  input: {
    authUserId: string;
    email: string;
    displayName: string;
    householdName: string;
    locale: Locale;
  },
): Promise<MemberContext> {
  const normalizedEmail = input.email.trim().toLowerCase();

  return db.transaction(async (tx) => {
    const [existing] = await tx
      .select({ id: members.id })
      .from(members)
      .where(eq(members.authUserId, input.authUserId))
      .limit(1);

    if (existing) {
      throw new HouseholdConflictError("User already belongs to a Household");
    }

    const [createdHousehold] = await tx
      .insert(households)
      .values({
        name: input.householdName.trim(),
        tier: "free",
      })
      .returning();

    if (!createdHousehold) {
      throw new Error("Failed to create Household");
    }

    const [createdMember] = await tx
      .insert(members)
      .values({
        authUserId: input.authUserId,
        householdId: createdHousehold.id,
        email: normalizedEmail,
        displayName: input.displayName.trim(),
        role: "owner",
        locale: input.locale,
      })
      .returning();

    if (!createdMember) {
      throw new Error("Failed to create owner Member");
    }

    const member = toMember(createdMember);
    return {
      member,
      household: toHousehold(createdHousehold),
      householdMembers: [member],
    };
  });
}

/**
 * Updates a Member's preferred UI locale strictly scoped to their Household.
 */
export async function updateMemberLocale(
  db: Database,
  input: {
    householdId: string;
    memberId: string;
    locale: Locale;
  },
): Promise<Member> {
  const [updated] = await db
    .update(members)
    .set({ locale: input.locale })
    .where(
      and(
        eq(members.id, input.memberId),
        eq(members.householdId, input.householdId),
      ),
    )
    .returning();

  if (!updated) {
    throw new ForbiddenHouseholdActionError("Member not found in Household");
  }

  return toMember(updated);
}

/**
 * Creates a single-use invitation allowing a partner to join a Household as a Member.
 * Only Household owners may issue invitations.
 */
export async function createHouseholdInvitation(
  db: Database,
  input: {
    householdId: string;
    invitedByMemberId: string;
    invitedEmail: string;
    ttlDays?: number;
  },
): Promise<HouseholdInvitation> {
  const [inviter] = await db
    .select()
    .from(members)
    .where(
      and(
        eq(members.id, input.invitedByMemberId),
        eq(members.householdId, input.householdId),
      ),
    )
    .limit(1);

  if (!inviter || inviter.role !== "owner") {
    throw new ForbiddenHouseholdActionError(
      "Only Household owners can invite Members",
    );
  }

  const normalizedEmail = input.invitedEmail.trim().toLowerCase();

  const [alreadyMember] = await db
    .select({ id: members.id })
    .from(members)
    .where(
      and(
        eq(members.householdId, input.householdId),
        eq(members.email, normalizedEmail),
      ),
    )
    .limit(1);

  if (alreadyMember) {
    throw new HouseholdConflictError(
      "That email already belongs to this Household",
    );
  }

  const token = randomBytes(24).toString("base64url");
  const ttlMs = (input.ttlDays ?? 7) * 24 * 60 * 60 * 1000;
  const expiresAt = new Date(Date.now() + ttlMs);

  const [created] = await db
    .insert(householdInvitations)
    .values({
      householdId: input.householdId,
      invitedByMemberId: inviter.id,
      invitedEmail: normalizedEmail,
      token,
      expiresAt,
    })
    .returning();

  if (!created) {
    throw new Error("Failed to create Household invitation");
  }

  return toInvitation(created);
}

/**
 * Lists active (unaccepted and unexpired) invitations for a Household.
 */
export async function listPendingHouseholdInvitations(
  db: Database,
  householdId: string,
): Promise<HouseholdInvitation[]> {
  const rows = await db
    .select()
    .from(householdInvitations)
    .where(
      and(
        eq(householdInvitations.householdId, householdId),
        isNull(householdInvitations.acceptedAt),
        gt(householdInvitations.expiresAt, new Date()),
      ),
    )
    .orderBy(asc(householdInvitations.createdAt));

  return rows.map(toInvitation);
}

/**
 * Accepts a pending Household invitation and provisions the user as a Household Member.
 */
export async function acceptHouseholdInvitation(
  db: Database,
  input: {
    token: string;
    authUserId: string;
    email: string;
    displayName: string;
    locale: Locale;
  },
): Promise<MemberContext> {
  const normalizedEmail = input.email.trim().toLowerCase();
  const normalizedToken = input.token.trim();

  return db.transaction(async (tx) => {
    const [existingMember] = await tx
      .select({ id: members.id })
      .from(members)
      .where(eq(members.authUserId, input.authUserId))
      .limit(1);

    if (existingMember) {
      throw new HouseholdConflictError("User already belongs to a Household");
    }

    const [invitation] = await tx
      .select()
      .from(householdInvitations)
      .where(eq(householdInvitations.token, normalizedToken))
      .limit(1);

    if (!invitation) {
      throw new InvitationError(
        "INVITATION_NOT_FOUND",
        "Invitation token not found",
      );
    }

    if (invitation.acceptedAt) {
      throw new InvitationError(
        "INVITATION_ACCEPTED",
        "Invitation has already been accepted",
      );
    }

    if (invitation.expiresAt.getTime() <= Date.now()) {
      throw new InvitationError("INVITATION_EXPIRED", "Invitation has expired");
    }

    if (invitation.invitedEmail.toLowerCase() !== normalizedEmail) {
      throw new InvitationError(
        "INVITATION_EMAIL_MISMATCH",
        "Invitation email does not match signed-in account",
      );
    }

    const [createdMember] = await tx
      .insert(members)
      .values({
        authUserId: input.authUserId,
        householdId: invitation.householdId,
        email: normalizedEmail,
        displayName: input.displayName.trim(),
        role: "member",
        locale: input.locale,
      })
      .returning();

    if (!createdMember) {
      throw new Error("Failed to provision invited Member");
    }

    await tx
      .update(householdInvitations)
      .set({ acceptedAt: new Date() })
      .where(eq(householdInvitations.id, invitation.id));

    const [householdRow] = await tx
      .select()
      .from(households)
      .where(eq(households.id, invitation.householdId))
      .limit(1);

    if (!householdRow) {
      throw new Error("Household not found for invitation");
    }

    const memberRows = await tx
      .select()
      .from(members)
      .where(eq(members.householdId, householdRow.id))
      .orderBy(asc(members.createdAt));

    return {
      member: toMember(createdMember),
      household: toHousehold(householdRow),
      householdMembers: memberRows.map(toMember),
    };
  });
}
