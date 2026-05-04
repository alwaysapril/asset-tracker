import { Router } from "express";
import { db, assetsTable, alertsTable, activityLogTable } from "@workspace/db";
import { eq, count, sql } from "drizzle-orm";
import { GetRecentActivityQueryParams } from "@workspace/api-zod";

const router = Router();

router.get("/dashboard/summary", async (req, res) => {
  const totalAssets = await db.select({ count: count() }).from(assetsTable);
  const activeAssets = await db.select({ count: count() }).from(assetsTable).where(eq(assetsTable.status, "active"));
  const inTransitAssets = await db.select({ count: count() }).from(assetsTable).where(eq(assetsTable.status, "in_transit"));
  const lostAssets = await db.select({ count: count() }).from(assetsTable).where(eq(assetsTable.status, "lost"));
  const unresolvedAlerts = await db.select({ count: count() }).from(alertsTable).where(eq(alertsTable.resolved, false));
  const criticalAlerts = await db.select({ count: count() })
    .from(alertsTable)
    .where(sql`${alertsTable.resolved} = false AND ${alertsTable.severity} = 'critical'`);

  res.json({
    totalAssets: totalAssets[0].count,
    activeAssets: activeAssets[0].count,
    inTransitAssets: inTransitAssets[0].count,
    lostAssets: lostAssets[0].count,
    unresolvedAlerts: unresolvedAlerts[0].count,
    criticalAlerts: criticalAlerts[0].count,
  });
});

router.get("/dashboard/activity", async (req, res) => {
  const parsed = GetRecentActivityQueryParams.safeParse(req.query);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  const limit = parsed.data.limit ?? 10;

  const activity = await db.select({
    id: activityLogTable.id,
    assetId: activityLogTable.assetId,
    assetName: assetsTable.name,
    type: activityLogTable.type,
    description: activityLogTable.description,
    createdAt: activityLogTable.createdAt,
  })
    .from(activityLogTable)
    .leftJoin(assetsTable, eq(activityLogTable.assetId, assetsTable.id))
    .orderBy(sql`${activityLogTable.createdAt} DESC`)
    .limit(limit);

  res.json(activity.map(a => ({ ...a, assetName: a.assetName ?? "Unknown" })));
});

router.get("/dashboard/category-breakdown", async (req, res) => {
  const breakdown = await db.select({
    category: assetsTable.category,
    count: count(),
  })
    .from(assetsTable)
    .groupBy(assetsTable.category);

  res.json(breakdown);
});

export default router;
