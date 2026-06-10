---
name: NAS DB connection quirks
description: External PostgreSQL connection behavior for this project — prefix stripping, SSL, migration approach
---

# NAS DB Connection Quirks

## Rule
Use `runMigrations()` from `lib/db/src/migrate.ts` for schema setup, not `drizzle-kit push`. Call it at API server startup.

**Why:** `drizzle-kit push` cannot access Replit secrets from bash (no env injection), and hangs when connecting to external PostgreSQL with SSL issues. The API server workflow context DOES have secrets injected.

## KEY= prefix stripping
The `NAS_DATABASE_URL` secret was entered by the user as `DATABASE_URL=postgresql://...` (with key prefix). Code in `lib/db/src/index.ts` and `lib/db/src/migrate.ts` strips this automatically using regex `^[A-Z_]+=(.+)$`.

**How to apply:** Always use `parseConnStr()` helper when reading connection string env vars.

## SSL
External connections (`NAS_DATABASE_URL` set) use `ssl: false`. Replit internal DB uses default SSL (`ssl: undefined`). The `isExternal` flag drives this.

## Priority
`NAS_DATABASE_URL` takes priority over `DATABASE_URL`. Both go through `parseConnStr()`.
