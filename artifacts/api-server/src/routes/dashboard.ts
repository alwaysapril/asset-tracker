import { Router } from "express";
import { db, assetsTable, alertsTable, activityLogTable, usersTable } from "@workspace/db";
import { eq, count, and, desc } from "drizzle-orm";
import { GetRecentActivityQueryParams } from "@workspace/api-zod";
import { requireAuth, requireAdmin } from "../middlewares/auth";

const router = Router();

router.get("/dashboard/summary", requireAuth, async (req, res) => {
  const sess = req.session as { userId?: number; userRole?: string };
  const isAdmin = sess.userRole === "admin";

  const userFilter = isAdmin ? undefined : eq(assetsTable.assignedUserId, sess.userId!);

  const [total] = await db.select({ count: count() }).from(assetsTable).where(userFilter);
  const [active] = await db.select({ count: count() }).from(assetsTable)
    .where(userFilter ? and(userFilter, eq(assetsTable.status, "active")) : eq(assetsTable.status, "active"));
  const [inTransit] = await db.select({ count: count() }).from(assetsTable)
    .where(userFilter ? and(userFilter, eq(assetsTable.status, "in_transit")) : eq(assetsTable.status, "in_transit"));
  const [lost] = await db.select({ count: count() }).from(assetsTable)
    .where(userFilter ? and(userFilter, eq(assetsTable.status, "lost")) : eq(assetsTable.status, "lost"));

  const unresolvedAlerts = isAdmin
    ? await db.select({ count: count() }).from(alertsTable).where(eq(alertsTable.resolved, false))
    : await db.select({ count: count() })
        .from(alertsTable)
        .innerJoin(assetsTable, eq(alertsTable.assetId, assetsTable.id))
        .where(and(eq(alertsTable.resolved, false), eq(assetsTable.assignedUserId, sess.userId!)));

  const criticalAlerts = isAdmin
    ? await db.select({ count: count() }).from(alertsTable)
        .where(and(eq(alertsTable.resolved, false), eq(alertsTable.severity, "critical")))
    : await db.select({ count: count() })
        .from(alertsTable)
        .innerJoin(assetsTable, eq(alertsTable.assetId, assetsTable.id))
        .where(and(eq(alertsTable.resolved, false), eq(alertsTable.severity, "critical"), eq(assetsTable.assignedUserId, sess.userId!)));

  const [totalUsers] = await db.select({ count: count() }).from(usersTable);

  res.json({
    totalAssets: Number(total.count),
    activeAssets: Number(active.count),
    inTransitAssets: Number(inTransit.count),
    lostAssets: Number(lost.count),
    unresolvedAlerts: Number(unresolvedAlerts[0].count),
    criticalAlerts: Number(criticalAlerts[0].count),
    totalUsers: isAdmin ? Number(totalUsers.count) : 0,
  });
});

router.get("/dashboard/activity", requireAuth, async (req, res) => {
  const parsed = GetRecentActivityQueryParams.safeParse(req.query);
  const limit = parsed.success ? (parsed.data.limit ?? 10) : 10;
  const sess = req.session as { userId?: number; userRole?: string };
  const isAdmin = sess.userRole === "admin";

  const whereClause = isAdmin ? undefined : eq(assetsTable.assignedUserId, sess.userId!);

  const rows = await db
    .select({
      id: activityLogTable.id,
      assetId: activityLogTable.assetId,
      assetName: assetsTable.name,
      type: activityLogTable.type,
      description: activityLogTable.description,
      createdAt: activityLogTable.createdAt,
    })
    .from(activityLogTable)
    .innerJoin(assetsTable, eq(activityLogTable.assetId, assetsTable.id))
    .where(whereClause)
    .orderBy(desc(activityLogTable.createdAt))
    .limit(limit);

  res.json(rows);
});

router.get("/dashboard/category-breakdown", requireAuth, async (req, res) => {
  const sess = req.session as { userId?: number; userRole?: string };
  const isAdmin = sess.userRole === "admin";

  const breakdown = await db.select({ category: assetsTable.category, count: count() })
    .from(assetsTable)
    .where(isAdmin ? undefined : eq(assetsTable.assignedUserId, sess.userId!))
    .groupBy(assetsTable.category);

  res.json(breakdown);
});

router.get("/dashboard/user-summary", requireAdmin, async (req, res) => {
  const users = await db.select().from(usersTable).where(eq(usersTable.role, "user"));

  const summary = await Promise.all(users.map(async (user) => {
    const [totalAssets] = await db.select({ count: count() }).from(assetsTable)
      .where(eq(assetsTable.assignedUserId, user.id));
    const [activeAssets] = await db.select({ count: count() }).from(assetsTable)
      .where(and(eq(assetsTable.assignedUserId, user.id), eq(assetsTable.status, "active")));
    const [alertCount] = await db.select({ count: count() })
      .from(alertsTable)
      .innerJoin(assetsTable, eq(alertsTable.assetId, assetsTable.id))
      .where(and(eq(assetsTable.assignedUserId, user.id), eq(alertsTable.resolved, false)));

    return {
      userId: user.id,
      userName: user.name,
      totalAssets: Number(totalAssets.count),
      activeAssets: Number(activeAssets.count),
      alertCount: Number(alertCount.count),
    };
  }));

  res.json(summary);
});

export default router;
