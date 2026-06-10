import { pgTable, serial, text, boolean, timestamp } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";

export const usersTable = pgTable("nas_users", {
  id: serial("id").primaryKey(),
  username: text("username").notNull().unique(),
  email: text("email").notNull().unique(),
  passwordHash: text("password_hash").notNull(),
  role: text("role").notNull().default("user"),
  enabled: boolean("enabled").notNull().default(true),
  smbEnabled: boolean("smb_enabled").notNull().default(true),
  nfsEnabled: boolean("nfs_enabled").notNull().default(false),
  ftpEnabled: boolean("ftp_enabled").notNull().default(false),
  groups: text("groups").array().notNull().default([]),
  createdAt: timestamp("created_at").notNull().defaultNow(),
  lastLogin: timestamp("last_login"),
});

export const insertUserSchema = createInsertSchema(usersTable).omit({ id: true, createdAt: true });
export type InsertUser = z.infer<typeof insertUserSchema>;
export type NasUser = typeof usersTable.$inferSelect;
