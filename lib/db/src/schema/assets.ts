import { pgTable, serial, text, timestamp, numeric, integer, boolean } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";

export const assetsTable = pgTable("assets", {
  id: serial("id").primaryKey(),
  name: text("name").notNull(),
  tagId: text("tag_id").notNull().unique(),
  category: text("category", {
    enum: ["clothing", "pharmaceutical", "food", "equipment", "other"],
  }).notNull(),
  status: text("status", {
    enum: ["active", "inactive", "lost", "in_transit", "in_storage"],
  }).notNull().default("active"),
  description: text("description"),
  location: text("location"),
  temperature: numeric("temperature", { precision: 5, scale: 2 }),
  minTemperature: numeric("min_temperature", { precision: 5, scale: 2 }),
  maxTemperature: numeric("max_temperature", { precision: 5, scale: 2 }),
  createdAt: timestamp("created_at").notNull().defaultNow(),
  updatedAt: timestamp("updated_at").notNull().defaultNow(),
});

export const locationRecordsTable = pgTable("location_records", {
  id: serial("id").primaryKey(),
  assetId: integer("asset_id").notNull().references(() => assetsTable.id, { onDelete: "cascade" }),
  location: text("location").notNull(),
  stage: text("stage", {
    enum: ["factory", "transport", "warehouse", "hospital", "other"],
  }).notNull(),
  latitude: numeric("latitude", { precision: 10, scale: 7 }),
  longitude: numeric("longitude", { precision: 10, scale: 7 }),
  recordedAt: timestamp("recorded_at").notNull().defaultNow(),
});

export const temperatureRecordsTable = pgTable("temperature_records", {
  id: serial("id").primaryKey(),
  assetId: integer("asset_id").notNull().references(() => assetsTable.id, { onDelete: "cascade" }),
  temperature: numeric("temperature", { precision: 5, scale: 2 }).notNull(),
  recordedAt: timestamp("recorded_at").notNull().defaultNow(),
});

export const alertsTable = pgTable("alerts", {
  id: serial("id").primaryKey(),
  assetId: integer("asset_id").notNull().references(() => assetsTable.id, { onDelete: "cascade" }),
  type: text("type", {
    enum: ["temperature_high", "temperature_low", "location_change", "lost", "unauthorized_removal"],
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

export const insertLocationRecordSchema = createInsertSchema(locationRecordsTable).omit({ id: true, recordedAt: true });
export type InsertLocationRecord = z.infer<typeof insertLocationRecordSchema>;
export type LocationRecord = typeof locationRecordsTable.$inferSelect;

export const insertTemperatureRecordSchema = createInsertSchema(temperatureRecordsTable).omit({ id: true, recordedAt: true });
export type InsertTemperatureRecord = z.infer<typeof insertTemperatureRecordSchema>;
export type TemperatureRecord = typeof temperatureRecordsTable.$inferSelect;

export const insertAlertSchema = createInsertSchema(alertsTable).omit({ id: true, createdAt: true, resolvedAt: true });
export type InsertAlert = z.infer<typeof insertAlertSchema>;
export type Alert = typeof alertsTable.$inferSelect;
