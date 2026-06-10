import { pgTable, serial, text, boolean, integer } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";

export const smbConfigTable = pgTable("smb_config", {
  id: serial("id").primaryKey(),
  enabled: boolean("enabled").notNull().default(true),
  workgroup: text("workgroup").notNull().default("WORKGROUP"),
  serverName: text("server_name").notNull().default("NASSERVER"),
  minProtocol: text("min_protocol").notNull().default("SMB2"),
  maxProtocol: text("max_protocol").notNull().default("SMB3"),
  encryptionMode: text("encryption_mode").notNull().default("desired"),
  guestEnabled: boolean("guest_enabled").notNull().default(false),
  recyclebinEnabled: boolean("recyclebin_enabled").notNull().default(true),
  description: text("description"),
});

export const nfsConfigTable = pgTable("nfs_config", {
  id: serial("id").primaryKey(),
  enabled: boolean("enabled").notNull().default(true),
  nfsVersion: text("nfs_version").notNull().default("nfs4"),
  udpEnabled: boolean("udp_enabled").notNull().default(false),
  tcpEnabled: boolean("tcp_enabled").notNull().default(true),
  port: integer("port").notNull().default(2049),
});

export const ftpConfigTable = pgTable("ftp_config", {
  id: serial("id").primaryKey(),
  ftpEnabled: boolean("ftp_enabled").notNull().default(false),
  sftpEnabled: boolean("sftp_enabled").notNull().default(true),
  ftpPort: integer("ftp_port").notNull().default(21),
  sftpPort: integer("sftp_port").notNull().default(22),
  passivePortStart: integer("passive_port_start").notNull().default(30000),
  passivePortEnd: integer("passive_port_end").notNull().default(31000),
  maxConnections: integer("max_connections").notNull().default(10),
  tlsRequired: boolean("tls_required").notNull().default(true),
  bannerMessage: text("banner_message"),
});

export const insertSmbConfigSchema = createInsertSchema(smbConfigTable).omit({ id: true });
export const insertNfsConfigSchema = createInsertSchema(nfsConfigTable).omit({ id: true });
export const insertFtpConfigSchema = createInsertSchema(ftpConfigTable).omit({ id: true });

export type InsertSmbConfig = z.infer<typeof insertSmbConfigSchema>;
export type InsertNfsConfig = z.infer<typeof insertNfsConfigSchema>;
export type InsertFtpConfig = z.infer<typeof insertFtpConfigSchema>;
export type SmbConfig = typeof smbConfigTable.$inferSelect;
export type NfsConfig = typeof nfsConfigTable.$inferSelect;
export type FtpConfig = typeof ftpConfigTable.$inferSelect;
