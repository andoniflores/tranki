import {
  authAccounts,
  authSessions,
  authUsers,
  authVerifications,
  getDb,
} from "@tranki/db";
import { betterAuth } from "better-auth";
import { drizzleAdapter } from "better-auth/adapters/drizzle";
import { nextCookies } from "better-auth/next-js";

function createAuth() {
  const secret = process.env.BETTER_AUTH_SECRET;
  const baseURL = process.env.BETTER_AUTH_URL;

  return betterAuth({
    database: drizzleAdapter(getDb(), {
      provider: "pg",
      schema: {
        user: authUsers,
        session: authSessions,
        account: authAccounts,
        verification: authVerifications,
      },
    }),
    emailAndPassword: {
      enabled: true,
      minPasswordLength: 8,
    },
    ...(secret ? { secret } : {}),
    ...(baseURL ? { baseURL } : {}),
    plugins: [nextCookies()],
  });
}

export type TrankiAuth = ReturnType<typeof createAuth>;

type GlobalAuthCache = {
  __trankiAuth?: TrankiAuth;
};

const globalForAuth = globalThis as typeof globalThis & GlobalAuthCache;

/**
 * Returns the lazy singleton Better Auth instance.
 * Initialized on first call so Next.js build-time analysis does not require DATABASE_URL.
 */
export function getAuth(): TrankiAuth {
  if (!globalForAuth.__trankiAuth) {
    globalForAuth.__trankiAuth = createAuth();
  }
  return globalForAuth.__trankiAuth;
}
