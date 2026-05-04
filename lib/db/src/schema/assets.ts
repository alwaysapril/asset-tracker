import { pgTable, serial, text, timestamp, numeric, integer, boolean } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";
import { usersTable } from "./users";

export const assetsTable = pgTable("assets", {
  id: serial("id").primaryKey(),
  tagId: text("tag_id").notNull().unique(),
  name: text("name").notNull(),
  category: text("category", {
    enum: ["clothing", "pharmaceutical", "food", "equipment", "logistics", "hospital", "construction", "other"],
  }).notNull(),
  status: text("status", {
    enum: ["active", "in_storage", "in_transit", "lost", "warning"],
  }).notNull().default("active"),
  location: text("location"),
  temperature: numeric("temperature", { precision: 5, scale: 2 }),
  minTemperature: numeric("min_temperature", { precision: 5, scale: 2 }),
  maxTemperature: numeric("max_temperature", { precision: 5, scale: 2 }),
  batteryLevel: integer("battery_level"),
  description: text("description"),
  assignedUserId: integer("assigned_user_id").references(() => usersTable.id, { onDelete: "set null" }),
  createdAt: timestamp("created_at").notNull().defaultNow(),
  updatedAt: timestamp("updated_at").notNull().defaultNow(),
});

export const trackingLogsTable = pgTable("tracking_logs", {
  id: serial("id").primaryKey(),
  assetId: integer("asset_id").notNull().references(() => assetsTable.id, { onDelete: "cascade" }),
  location: text("location"),
  temperature: numeric("temperature", { precision: 5, scale: 2 }),
  status: text("status"),
  message: text("message"),
  timestamp: timestamp("timestamp").notNull().defaultNow(),
});

export const alertsTable = pgTable("alerts", {
  id: serial("id").primaryKey(),
  assetId: integer("asset_id").notNull().references(() => assetsTable.id, { onDelete: "cascade" }),
  type: text("type", {
    enum: ["temperature_high", "temperature_low", "location_change", "lost", "unauthorized_removal", "battery_low"],
  }).notNull(),
  severity: text("severity", {
    enum: ["low", "medium", "high", "critical"],
  }).notNull(),
  message: text("message").notNull(),
  resolved: boolean("resolved").notNull().default(false),
  resolvedAt: timestamp("resolved_at"),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

export const activityLogTable = pgTable("activity_log", {
  id: serial("id").primaryKey(),
  assetId: integer("asset_id").notNull().references(() => assetsTable.id, { onDelete: "cascade" }),
  type: text("type", {
    enum: ["location_update", "temperature_update", "status_change", "alert_created", "alert_resolved"],
  }).notNull(),
  description: text("description").notNull(),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

export const insertAssetSchema = createInsertSchema(assetsTable).omit({ id: true, createdAt: true, updatedAt: true });
export type InsertAsset = z.infer<typeof insertAssetSchema>;
export type Asset = typeof assetsTable.$inferSelect;

export type TrackingLog = typeof trackingLogsTable.$inferSelect;
export type Alert = typeof alertsTable.$inferSelect;
