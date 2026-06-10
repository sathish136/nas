import { pgTable, serial, text, integer, bigint, real, timestamp } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";

export const volumesTable = pgTable("volumes", {
  id: serial("id").primaryKey(),
  name: text("name").notNull(),
  device: text("device").notNull(),
  mountPoint: text("mount_point").notNull(),
  fsType: text("fs_type").notNull().default("ext4"),
  totalBytes: bigint("total_bytes", { mode: "number" }).notNull(),
  usedBytes: bigint("used_bytes", { mode: "number" }).notNull(),
  freeBytes: bigint("free_bytes", { mode: "number" }).notNull(),
  status: text("status").notNull().default("healthy"),
  raidType: text("raid_type").notNull().default("none"),
  temperature: real("temperature"),
  diskCount: integer("disk_count").notNull().default(1),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

export const insertVolumeSchema = createInsertSchema(volumesTable).omit({ id: true, createdAt: true });
export type InsertVolume = z.infer<typeof insertVolumeSchema>;
export type Volume = typeof volumesTable.$inferSelect;
