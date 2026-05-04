import { Router } from "express";
import { db, alertsTable, assetsTable, activityLogTable } from "@workspace/db";
import { eq, and, desc } from "drizzle-orm";
import { ListAlertsQueryParams, ResolveAlertParams } from "@workspace/api-zod";
import { requireAuth } from "../middlewares/auth";

const router = Router();

router.get("/alerts", requireAuth, async (req, res) => {
  const parsed = ListAlertsQueryParams.safeParse(req.query);
  if (!parsed.success) { res.status(400).json({ error: parsed.error.message }); return; }

  const { resolved, severity } = parsed.data;
  const sess = req.session as { userId?: number; userRole?: string };
  const isAdmin = sess.userRole === "admin";

  let conditions: any[] = [];
  if (!isAdmin) {
    conditions.push(eq(assetsTable.assignedUserId, sess.userId!));
  }
  if (resolved !== undefined) conditions.push(eq(alertsTable.resolved, resolved));
  if (severity) conditions.push(eq(alertsTable.severity, severity));

  const alerts = await db
    .select({
      id: alertsTable.id,
      assetId: alertsTable.assetId,
      assetName: assetsTable.name,
      tagId: assetsTable.tagId,
      type: alertsTable.type,
      severity: alertsTable.severity,
      message: alertsTable.message,
      resolved: alertsTable.resolved,
      resolvedAt: alertsTable.resolvedAt,
      createdAt: alertsTable.createdAt,
    })
    .from(alertsTable)
    .innerJoin(assetsTable, eq(alertsTable.assetId, assetsTable.id))
    .where(conditions.length > 0 ? and(...conditions) : undefined)
    .orderBy(desc(alertsTable.createdAt));

  res.json(alerts);
});

router.post("/alerts/:id/resolve", requireAuth, async (req, res) => {
  const parsed = ResolveAlertParams.safeParse({ id: Number(req.params.id) });
  if (!parsed.success) { res.status(400).json({ error: parsed.error.message }); return; }

  const [alert] = await db
    .select({ alert: alertsTable, assetName: assetsTable.name, tagId: assetsTable.tagId, assignedUserId: assetsTable.assignedUserId })
    .from(alertsTable)
    .innerJoin(assetsTable, eq(alertsTable.assetId, assetsTable.id))
    .where(eq(alertsTable.id, parsed.data.id));

  if (!alert) { res.status(404).json({ error: "Alert not found" }); return; }

  const sess = req.session as { userId?: number; userRole?: string };
  if (sess.userRole !== "admin" && alert.assignedUserId !== sess.userId) {
    res.status(403).json({ error: "Forbidden" }); return;
  }

  const [updated] = await db.update(alertsTable)
    .set({ resolved: true, resolvedAt: new Date() })
    .where(eq(alertsTable.id, parsed.data.id))
    .returning();

  await db.insert(activityLogTable).values({
    assetId: alert.alert.assetId,
    type: "alert_resolved",
    description: `Alert resolved: ${alert.alert.message}`,
  });

  res.json({
    ...updated,
    assetName: alert.assetName,
    tagId: alert.tagId,
  });
});

export default router;
