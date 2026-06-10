import { pgTable, serial, text, integer } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";

export const networkInterfacesTable = pgTable("network_interfaces", {
  id: serial("id").primaryKey(),
  name: text("name").notNull(),
  ipAddress: text("ip_address").notNull(),
  macAddress: text("mac_address").notNull(),
  speed: text("speed").notNull().default("1 Gbps"),
  status: text("status").notNull().default("up"),
  rxBytes: integer("rx_bytes").notNull().default(0),
  txBytes: integer("tx_bytes").notNull().default(0),
});

export const insertNetworkInterfaceSchema = createInsertSchema(networkInterfacesTable).omit({ id: true });
export type InsertNetworkInterface = z.infer<typeof insertNetworkInterfaceSchema>;
export type NetworkInterface = typeof networkInterfacesTable.$inferSelect;
