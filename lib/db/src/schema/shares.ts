import { pgTable, serial, text, boolean, bigint, timestamp } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";

export const sharesTable = pgTable("shares", {
  id: serial("id").primaryKey(),
  name: text("name").notNull(),
  path: text("path").notNull(),
  protocol: text("protocol").notNull().default("smb"),
  enabled: boolean("enabled").notNull().default(true),
  readOnly: boolean("read_only").notNull().default(false),
  guestAccess: boolean("guest_access").notNull().default(false),
  description: text("description"),
  allowedUsers: text("allowed_users").array().notNull().default([]),
  allowedGroups: text("allowed_groups").array().notNull().default([]),
  usedBytes: bigint("used_bytes", { mode: "number" }),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

export const insertShareSchema = createInsertSchema(sharesTable).omit({ id: true, createdAt: true });
export type InsertShare = z.infer<typeof insertShareSchema>;
export type Share = typeof sharesTable.$inferSelect;
