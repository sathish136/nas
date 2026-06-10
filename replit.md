# NAS Backup Server Control Panel

A full-featured NAS (Network Attached Storage) management dashboard — control panel for file shares, users, groups, storage volumes, backup jobs, and protocol configuration (SMB/NFS/FTP/SFTP).

## Run & Operate

- `pnpm --filter @workspace/api-server run dev` — run the API server (port 8080, proxied at `/api`)
- `pnpm --filter @workspace/nas-dashboard run dev` — run the React dashboard
- `pnpm run typecheck` — full typecheck across all packages
- `pnpm run build` — typecheck + build all packages
- `pnpm --filter @workspace/api-spec run codegen` — regenerate API hooks and Zod schemas from the OpenAPI spec
- Required env: `NAS_DATABASE_URL` — external PostgreSQL connection string (preferred), falls back to `DATABASE_URL`

## Stack

- pnpm workspaces, Node.js 24, TypeScript 5.9
- API: Express 5
- DB: PostgreSQL + Drizzle ORM (auto-migrates on startup via `runMigrations()`)
- Validation: Zod (`zod/v4`), `drizzle-zod`
- API codegen: Orval (from OpenAPI spec)
- Frontend: React + Vite + shadcn/ui + TanStack Query + wouter
- Build: esbuild (CJS bundle)

## Where things live

- `lib/api-spec/openapi.yaml` — source of truth for all API contracts
- `lib/api-client-react/src/generated/` — generated React Query hooks
- `lib/api-zod/src/generated/` — generated Zod validation schemas
- `lib/db/src/schema/` — Drizzle ORM table definitions
- `lib/db/src/migrate.ts` — raw SQL migration that auto-runs on API server startup
- `artifacts/api-server/src/routes/` — all Express route handlers
- `artifacts/nas-dashboard/src/pages/` — all React page components
- `artifacts/nas-dashboard/src/components/layout.tsx` — sidebar + header shell

## Architecture decisions

- **Contract-first**: OpenAPI spec → codegen → both server Zod schemas and client React Query hooks
- **Auto-migration**: `runMigrations()` in `lib/db/src/migrate.ts` uses raw `CREATE TABLE IF NOT EXISTS` DDL, called at API server startup — no `drizzle-kit push` needed at runtime
- **External DB routing**: `NAS_DATABASE_URL` takes priority over Replit's `DATABASE_URL`; if value was entered with a `KEY=value` prefix, it's stripped automatically
- **SSL handling**: External connections (`NAS_DATABASE_URL` present) use `ssl: false`; Replit DB uses default SSL

## Product

- **Dashboard**: Storage capacity, CPU/memory, active connections, backup summary, recent activity feed
- **Shares**: Create/edit/delete SMB, NFS, FTP, SFTP file shares with user/group ACLs
- **Users**: Manage NAS users with per-protocol access toggles (SMB/NFS/FTP) and roles
- **Groups**: User groups with member management
- **Volumes**: Storage volume list with RAID type, health status, temperature, usage bars
- **Backup Jobs**: Scheduled backup jobs with cron schedules, run-now trigger, retention + compression settings
- **Protocols**: Configure SMB (workgroup, encryption), NFS (version, ports), FTP/SFTP (ports, TLS) — all editable and saveable
- **Network**: Network interface overview with rx/tx traffic
- **System Logs**: Level-filtered log viewer (info/warn/error/debug)

## User preferences

_Populate as you build — explicit user instructions worth remembering across sessions._

## Gotchas

- If `NAS_DATABASE_URL` secret is entered as `DATABASE_URL=postgresql://...` (with the key prefix), the code strips it automatically
- `drizzle-kit push` won't work from bash (no secrets in shell env) — use `runMigrations()` instead
- Large byte values (TB-scale storage) require `bigint` columns; Drizzle uses `bigint(..., { mode: "number" })` for JS compatibility
- `drizzle-kit push` with external PostgreSQL may hang due to SSL — use the auto-migration approach instead

## Pointers

- See the `pnpm-workspace` skill for workspace structure, TypeScript setup, and package details
