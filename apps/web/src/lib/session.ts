import type { Locale, MemberContext } from "@tranki/core";
import { findMemberContextByAuthUserId, getDb } from "@tranki/db";
import { cookies, headers } from "next/headers";
import { getAuth } from "./auth";

export const LOCALE_COOKIE_NAME = "tranki_locale";

export interface AuthenticatedIdentity {
  authUserId: string;
  email: string;
  name: string;
}

/**
 * Reads the current authenticated identity at the Better Auth boundary.
 * Returns null if unauthenticated or if the database is not configured.
 */
export async function getAuthenticatedIdentity(): Promise<AuthenticatedIdentity | null> {
  if (!process.env.DATABASE_URL) {
    return null;
  }

  const requestHeaders = await headers();
  const session = await getAuth().api.getSession({
    headers: requestHeaders,
  });

  if (!session?.user) {
    return null;
  }

  return {
    authUserId: session.user.id,
    email: session.user.email,
    name: session.user.name,
  };
}

/**
 * Resolves the signed-in user's domain Household + Member context.
 * Keeps vendor auth types out of domain/UI code.
 */
export async function getCurrentMemberContext(): Promise<{
  identity: AuthenticatedIdentity | null;
  memberContext: MemberContext | null;
}> {
  const identity = await getAuthenticatedIdentity();
  if (!identity) {
    return { identity: null, memberContext: null };
  }

  const memberContext = await findMemberContextByAuthUserId(
    getDb(),
    identity.authUserId,
  );

  return { identity, memberContext };
}

export async function getPreferredLocaleCookie(): Promise<Locale | null> {
  const store = await cookies();
  const value = store.get(LOCALE_COOKIE_NAME)?.value;
  if (value === "en" || value === "es") {
    return value;
  }
  return null;
}
