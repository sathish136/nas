import { pgTable, serial, text, integer, boolean, timestamp } from "drizzle-orm/pg-core";

export const proxmoxNodesTable = pgTable("proxmox_nodes", {
  id: serial("id").primaryKey(),
  name: text("name").notNull(),
  host: text("host").notNull(),
  port: integer("port").notNull().default(8006),
  username: text("username").notNull(),
  tokenId: text("token_id").notNull(),
  tokenSecret: text("token_secret").notNull(),
  enabled: boolean("enabled").notNull().default(true),
  verifySSL: boolean("verify_ssl").notNull().default(false),
  lastSyncAt: timestamp("last_sync_at"),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

export const proxmoxBackupsTable = pgTable("proxmox_backups", {
  id: serial("id").primaryKey(),
  nodeId: integer("node_id").notNull(),
  vmId: integer("vm_id").notNull(),
  vmName: text("vm_name").notNull(),
  vmType: text("vm_type").notNull().default("qemu"),
  volid: text("volid").notNull(),
  storage: text("storage").notNull(),
  size: integer("size").notNull().default(0),
  backupAt: timestamp("backup_at").notNull(),
  notes: text("notes"),
});
