import { sql } from "drizzle-orm";
import { drizzle } from "drizzle-orm/postgres-js";
import postgres from "postgres";
import * as schema from "./schema";

export * from "./schema";
export * from "./households";

export type Database = ReturnType<typeof createDb>;

type GlobalDbCache = {
  __trankiDbUrl?: string;
  __trankiDb?: Database;
};

const globalForDb = globalThis as typeof globalThis & GlobalDbCache;

/** Creates a standalone Drizzle client for the given Postgres connection string. */
export function createDb(connectionString: string) {
  const client = postgres(connectionString);
  return drizzle(client, { schema });
}

/** Returns a cached singleton Drizzle client, reusing the pool across Next.js HMR reloads. */
export function getDb(connectionString = process.env.DATABASE_URL): Database {
  if (!connectionString) {
    throw new Error("DATABASE_URL is not configured");
  }
  if (!globalForDb.__trankiDb || globalForDb.__trankiDbUrl !== connectionString) {
    const client = postgres(connectionString, { connect_timeout: 5 });
    globalForDb.__trankiDbUrl = connectionString;
    globalForDb.__trankiDb = drizzle(client, { schema });
  }
  return globalForDb.__trankiDb;
}

/** Verifies database connectivity with `SELECT 1`. */
export async function checkDbHealth(
  connectionString = process.env.DATABASE_URL,
): Promise<{ ok: true } | { ok: false; reason: string }> {
  if (!connectionString) {
    return { ok: false, reason: "unconfigured" };
  }
  try {
    await getDb(connectionString).execute(sql`SELECT 1`);
    return { ok: true };
  } catch (err) {
    const message = err instanceof Error ? err.message : "unknown error";
    return { ok: false, reason: message };
  }
}
