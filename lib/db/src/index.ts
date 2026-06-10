import { drizzle } from "drizzle-orm/node-postgres";
import pg from "pg";
import * as schema from "./schema";

const { Pool } = pg;

function parseConnStr(raw: string | undefined): string | undefined {
  if (!raw) return undefined;
  // Strip leading "KEY=value" prefix if user accidentally included it
  const match = raw.match(/^[A-Z_]+=(.+)$/s);
  return match ? match[1].trim() : raw.trim();
}

const connectionString = parseConnStr(process.env.NAS_DATABASE_URL) || parseConnStr(process.env.DATABASE_URL);

if (!connectionString) {
  throw new Error("NAS_DATABASE_URL or DATABASE_URL must be set.");
}

const isExternal = !!process.env.NAS_DATABASE_URL;

export const pool = new Pool({
  connectionString,
  ssl: isExternal ? false : undefined,
});
export const db = drizzle(pool, { schema });

export * from "./schema";
export { runMigrations } from "./migrate";
