import { Router } from "express";
import { db, alertsTable, assetsTable, activityLogTable } from "@workspace/db";
import { eq, and } from "drizzle-orm";
import {
  ListAlertsQueryParams,
  ResolveAlertParams,
} from "@workspace/api-zod";

const router = Router();

router.get("/alerts", async (req, res) => {
  const parsed = ListAlertsQueryParams.safeParse(req.query);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  const { resolved, severity } = parsed.data;

  const alerts = await db.select({
    id: alertsTable.id,
    assetId: alertsTable.assetId,
    assetName: assetsTable.name,
    type: alertsTable.type,
    severity: alertsTable.severity,
    message: alertsTable.message,
    resolved: alertsTable.resolved,
    resolvedAt: alertsTable.resolvedAt,
    createdAt: alertsTable.createdAt,
  })
    .from(alertsTable)
    .leftJoin(assetsTable, eq(alertsTable.assetId, assetsTable.id))
    .where(
      and(
        resolved !== undefined ? eq(alertsTable.resolved, resolved) : undefined,
        severity ? eq(alertsTable.severity, severity) : undefined,
      )
    )
    .orderBy(alertsTable.createdAt);

  res.json(alerts.map(a => ({ ...a, assetName: a.assetName ?? "Unknown" })));
});

router.post("/alerts/:id/resolve", async (req, res) => {
  const parsed = ResolveAlertParams.safeParse({ id: Number(req.params.id) });
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  const [alert] = await db.select({
    id: alertsTable.id,
    assetId: alertsTable.assetId,
    assetName: assetsTable.name,
    type: alertsTable.type,
    severity: alertsTable.severity,
    message: alertsTable.message,
    resolved: alertsTable.resolved,
    resolvedAt: alertsTable.resolvedAt,
    createdAt: alertsTable.createdAt,
  })
    .from(alertsTable)
    .leftJoin(assetsTable, eq(alertsTable.assetId, assetsTable.id))
    .where(eq(alertsTable.id, parsed.data.id));

  if (!alert) {
    res.status(404).json({ error: "Alert not found" });
    return;
  }

  const now = new Date();
  const [updated] = await db.update(alertsTable)
    .set({ resolved: true, resolvedAt: now })
    .where(eq(alertsTable.id, parsed.data.id))
    .returning();

  await db.insert(activityLogTable).values({
    assetId: alert.assetId,
    type: "alert_resolved",
    description: `경보 해제: ${alert.message}`,
  });

  res.json({
    ...updated,
    assetName: alert.assetName ?? "Unknown",
  });
});

export default router;
