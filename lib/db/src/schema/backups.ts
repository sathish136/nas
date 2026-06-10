import { pgTable, serial, text, boolean, integer, bigint, timestamp } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";

export const backupsTable = pgTable("backup_jobs", {
  id: serial("id").primaryKey(),
  name: text("name").notNull(),
  sourcePath: text("source_path").notNull(),
  destinationPath: text("destination_path").notNull(),
  schedule: text("schedule").notNull(),
  enabled: boolean("enabled").notNull().default(true),
  status: text("status").notNull().default("idle"),
  retentionDays: integer("retention_days").notNull().default(30),
  compressionEnabled: boolean("compression_enabled").notNull().default(true),
  encryptionEnabled: boolean("encryption_enabled").notNull().default(false),
  lastRunAt: timestamp("last_run_at"),
  lastRunDuration: integer("last_run_duration"),
  lastRunBytes: bigint("last_run_bytes", { mode: "number" }),
  nextRunAt: timestamp("next_run_at"),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

export const insertBackupSchema = createInsertSchema(backupsTable).omit({ id: true, createdAt: true });
export type InsertBackup = z.infer<typeof insertBackupSchema>;
export type BackupJob = typeof backupsTable.$inferSelect;
