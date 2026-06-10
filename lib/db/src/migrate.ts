import pg from "pg";

const { Pool } = pg;

function parseConnStr(raw: string | undefined): string | undefined {
  if (!raw) return undefined;
  const match = raw.match(/^[A-Z_]+=(.+)$/s);
  return match ? match[1].trim() : raw.trim();
}

const connectionString = parseConnStr(process.env.NAS_DATABASE_URL) || parseConnStr(process.env.DATABASE_URL);
if (!connectionString) throw new Error("NAS_DATABASE_URL or DATABASE_URL must be set.");

const isExternal = !!process.env.NAS_DATABASE_URL;
const pool = new Pool({ connectionString, ssl: isExternal ? false : undefined });

const DDL = `
  CREATE TABLE IF NOT EXISTS shares (
    id SERIAL PRIMARY KEY,
    name TEXT NOT NULL,
    path TEXT NOT NULL,
    protocol TEXT NOT NULL DEFAULT 'smb',
    enabled BOOLEAN NOT NULL DEFAULT TRUE,
    read_only BOOLEAN NOT NULL DEFAULT FALSE,
    guest_access BOOLEAN NOT NULL DEFAULT FALSE,
    description TEXT,
    allowed_users TEXT[] NOT NULL DEFAULT '{}',
    allowed_groups TEXT[] NOT NULL DEFAULT '{}',
    used_bytes BIGINT,
    created_at TIMESTAMP NOT NULL DEFAULT NOW()
  );

  CREATE TABLE IF NOT EXISTS nas_users (
    id SERIAL PRIMARY KEY,
    username TEXT NOT NULL UNIQUE,
    email TEXT NOT NULL UNIQUE,
    password_hash TEXT NOT NULL,
    role TEXT NOT NULL DEFAULT 'user',
    enabled BOOLEAN NOT NULL DEFAULT TRUE,
    smb_enabled BOOLEAN NOT NULL DEFAULT TRUE,
    nfs_enabled BOOLEAN NOT NULL DEFAULT FALSE,
    ftp_enabled BOOLEAN NOT NULL DEFAULT FALSE,
    groups TEXT[] NOT NULL DEFAULT '{}',
    created_at TIMESTAMP NOT NULL DEFAULT NOW(),
    last_login TIMESTAMP
  );

  CREATE TABLE IF NOT EXISTS groups (
    id SERIAL PRIMARY KEY,
    name TEXT NOT NULL UNIQUE,
    description TEXT NOT NULL DEFAULT '',
    members TEXT[] NOT NULL DEFAULT '{}',
    created_at TIMESTAMP NOT NULL DEFAULT NOW()
  );

  CREATE TABLE IF NOT EXISTS volumes (
    id SERIAL PRIMARY KEY,
    name TEXT NOT NULL,
    device TEXT NOT NULL,
    mount_point TEXT NOT NULL,
    fs_type TEXT NOT NULL DEFAULT 'ext4',
    total_bytes BIGINT NOT NULL,
    used_bytes BIGINT NOT NULL,
    free_bytes BIGINT NOT NULL,
    status TEXT NOT NULL DEFAULT 'healthy',
    raid_type TEXT NOT NULL DEFAULT 'none',
    temperature REAL,
    disk_count INTEGER NOT NULL DEFAULT 1,
    created_at TIMESTAMP NOT NULL DEFAULT NOW()
  );

  CREATE TABLE IF NOT EXISTS backup_jobs (
    id SERIAL PRIMARY KEY,
    name TEXT NOT NULL,
    source_path TEXT NOT NULL,
    destination_path TEXT NOT NULL,
    schedule TEXT NOT NULL,
    enabled BOOLEAN NOT NULL DEFAULT TRUE,
    status TEXT NOT NULL DEFAULT 'idle',
    retention_days INTEGER NOT NULL DEFAULT 30,
    compression_enabled BOOLEAN NOT NULL DEFAULT TRUE,
    encryption_enabled BOOLEAN NOT NULL DEFAULT FALSE,
    last_run_at TIMESTAMP,
    last_run_duration INTEGER,
    last_run_bytes BIGINT,
    next_run_at TIMESTAMP,
    created_at TIMESTAMP NOT NULL DEFAULT NOW()
  );

  CREATE TABLE IF NOT EXISTS smb_config (
    id SERIAL PRIMARY KEY,
    enabled BOOLEAN NOT NULL DEFAULT TRUE,
    workgroup TEXT NOT NULL DEFAULT 'WORKGROUP',
    server_name TEXT NOT NULL DEFAULT 'NASSERVER',
    min_protocol TEXT NOT NULL DEFAULT 'SMB2',
    max_protocol TEXT NOT NULL DEFAULT 'SMB3',
    encryption_mode TEXT NOT NULL DEFAULT 'desired',
    guest_enabled BOOLEAN NOT NULL DEFAULT FALSE,
    recyclebin_enabled BOOLEAN NOT NULL DEFAULT TRUE,
    description TEXT
  );

  CREATE TABLE IF NOT EXISTS nfs_config (
    id SERIAL PRIMARY KEY,
    enabled BOOLEAN NOT NULL DEFAULT TRUE,
    nfs_version TEXT NOT NULL DEFAULT 'nfs4',
    udp_enabled BOOLEAN NOT NULL DEFAULT FALSE,
    tcp_enabled BOOLEAN NOT NULL DEFAULT TRUE,
    port INTEGER NOT NULL DEFAULT 2049
  );

  CREATE TABLE IF NOT EXISTS ftp_config (
    id SERIAL PRIMARY KEY,
    ftp_enabled BOOLEAN NOT NULL DEFAULT FALSE,
    sftp_enabled BOOLEAN NOT NULL DEFAULT TRUE,
    ftp_port INTEGER NOT NULL DEFAULT 21,
    sftp_port INTEGER NOT NULL DEFAULT 22,
    passive_port_start INTEGER NOT NULL DEFAULT 30000,
    passive_port_end INTEGER NOT NULL DEFAULT 31000,
    max_connections INTEGER NOT NULL DEFAULT 10,
    tls_required BOOLEAN NOT NULL DEFAULT TRUE,
    banner_message TEXT
  );

  CREATE TABLE IF NOT EXISTS activity_events (
    id SERIAL PRIMARY KEY,
    type TEXT NOT NULL,
    message TEXT NOT NULL,
    timestamp TIMESTAMP NOT NULL DEFAULT NOW(),
    severity TEXT NOT NULL DEFAULT 'info',
    "user" TEXT
  );

  CREATE TABLE IF NOT EXISTS network_interfaces (
    id SERIAL PRIMARY KEY,
    name TEXT NOT NULL,
    ip_address TEXT NOT NULL,
    mac_address TEXT NOT NULL,
    speed TEXT NOT NULL DEFAULT '1 Gbps',
    status TEXT NOT NULL DEFAULT 'up',
    rx_bytes INTEGER NOT NULL DEFAULT 0,
    tx_bytes INTEGER NOT NULL DEFAULT 0
  );

  CREATE TABLE IF NOT EXISTS system_logs (
    id SERIAL PRIMARY KEY,
    level TEXT NOT NULL DEFAULT 'info',
    message TEXT NOT NULL,
    source TEXT NOT NULL,
    timestamp TIMESTAMP NOT NULL DEFAULT NOW(),
    details TEXT
  );

  CREATE TABLE IF NOT EXISTS proxmox_nodes (
    id SERIAL PRIMARY KEY,
    name TEXT NOT NULL,
    host TEXT NOT NULL,
    port INTEGER NOT NULL DEFAULT 8006,
    username TEXT NOT NULL,
    token_id TEXT NOT NULL,
    token_secret TEXT NOT NULL,
    enabled BOOLEAN NOT NULL DEFAULT TRUE,
    verify_ssl BOOLEAN NOT NULL DEFAULT FALSE,
    last_sync_at TIMESTAMP,
    created_at TIMESTAMP NOT NULL DEFAULT NOW()
  );

  CREATE TABLE IF NOT EXISTS proxmox_backups (
    id SERIAL PRIMARY KEY,
    node_id INTEGER NOT NULL,
    vm_id INTEGER NOT NULL,
    vm_name TEXT NOT NULL,
    vm_type TEXT NOT NULL DEFAULT 'qemu',
    volid TEXT NOT NULL UNIQUE,
    storage TEXT NOT NULL,
    size BIGINT NOT NULL DEFAULT 0,
    backup_at TIMESTAMP NOT NULL,
    notes TEXT
  );

  CREATE TABLE IF NOT EXISTS app_settings (
    key TEXT PRIMARY KEY,
    value TEXT NOT NULL DEFAULT '',
    updated_at TIMESTAMP NOT NULL DEFAULT NOW()
  );

  INSERT INTO nas_users (username, email, password_hash, role, enabled, smb_enabled, nfs_enabled, ftp_enabled)
  SELECT 'admin', 'admin@localhost', 'hashed_admin', 'admin', TRUE, TRUE, FALSE, FALSE
  WHERE NOT EXISTS (SELECT 1 FROM nas_users WHERE username = 'admin');

  INSERT INTO smb_config (enabled, workgroup, server_name, min_protocol, max_protocol, encryption_mode, guest_enabled, recyclebin_enabled)
  SELECT TRUE, 'WORKGROUP', 'NASSERVER', 'SMB2', 'SMB3', 'desired', FALSE, TRUE
  WHERE NOT EXISTS (SELECT 1 FROM smb_config);

  INSERT INTO nfs_config (enabled, nfs_version, udp_enabled, tcp_enabled, port)
  SELECT TRUE, 'nfs4', FALSE, TRUE, 2049
  WHERE NOT EXISTS (SELECT 1 FROM nfs_config);

  INSERT INTO ftp_config (ftp_enabled, sftp_enabled, ftp_port, sftp_port, passive_port_start, passive_port_end, max_connections, tls_required)
  SELECT FALSE, TRUE, 21, 22, 30000, 31000, 10, TRUE
  WHERE NOT EXISTS (SELECT 1 FROM ftp_config);
`;

export async function runMigrations() {
  const client = await pool.connect();
  try {
    await client.query(DDL);
    console.log("[migrate] Schema applied successfully.");
  } finally {
    client.release();
  }
}
