import { Router } from "express";
import { db, assetsTable, usersTable, trackingLogsTable, alertsTable, activityLogTable } from "@workspace/db";
import { eq, and, ilike, or, sql, desc } from "drizzle-orm";
import {
  ListAssetsQueryParams,
  CreateAssetBody,
  GetAssetParams,
  UpdateAssetParams,
  UpdateAssetBody,
  DeleteAssetParams,
  GetAssetTrackingParams,
  GetAssetTrackingQueryParams,
  GetAssetAlertsParams,
} from "@workspace/api-zod";
import { requireAuth, requireAdmin } from "../middlewares/auth";

const router = Router();

function formatAsset(asset: typeof assetsTable.$inferSelect & { assignedUserName?: string | null }) {
  return {
    ...asset,
    temperature: asset.temperature !== null ? parseFloat(String(asset.temperature)) : null,
    minTemperature: asset.minTemperature !== null ? parseFloat(String(asset.minTemperature)) : null,
    maxTemperature: asset.maxTemperature !== null ? parseFloat(String(asset.maxTemperature)) : null,
    assignedUserName: asset.assignedUserName ?? null,
  };
}

router.get("/assets", requireAuth, async (req, res) => {
  const parsed = ListAssetsQueryParams.safeParse(req.query);
  if (!parsed.success) { res.status(400).json({ error: parsed.error.message }); return; }

  const { category, status, search, assignedUserId } = parsed.data;
  const sess = req.session as { userId?: number; userRole?: string };
  const isAdmin = sess.userRole === "admin";

  let conditions: any[] = [];
  if (!isAdmin) conditions.push(eq(assetsTable.assignedUserId, sess.userId!));
  if (category) conditions.push(eq(assetsTable.category, category));
  if (status) conditions.push(eq(assetsTable.status, status));
  if (assignedUserId) conditions.push(eq(assetsTable.assignedUserId, assignedUserId));
  if (search) {
    conditions.push(
      or(
        ilike(assetsTable.name, `%${search}%`),
        ilike(assetsTable.tagId, `%${search}%`),
        ilike(assetsTable.location, `%${search}%`)
      )
    );
  }

  const rows = await db
    .select({ asset: assetsTable, userName: usersTable.name })
    .from(assetsTable)
    .leftJoin(usersTable, eq(assetsTable.assignedUserId, usersTable.id))
    .where(conditions.length > 0 ? and(...conditions) : undefined)
    .orderBy(assetsTable.updatedAt);

  res.json(rows.map(r => formatAsset({ ...r.asset, assignedUserName: r.userName })));
});

router.post("/assets", requireAdmin, async (req, res) => {
  const parsed = CreateAssetBody.safeParse(req.body);
  if (!parsed.success) { res.status(400).json({ error: parsed.error.message }); return; }

  const { tagId, name, category, status, location, description, minTemperature, maxTemperature, batteryLevel, assignedUserId } = parsed.data;
  const [asset] = await db.insert(assetsTable).values({
    tagId, name, category, status,
    location: location ?? null,
    description: description ?? null,
    minTemperature: minTemperature?.toString() ?? null,
    maxTemperature: maxTemperature?.toString() ?? null,
    batteryLevel: batteryLevel ?? null,
    assignedUserId: assignedUserId ?? null,
  }).returning();

  await db.insert(activityLogTable).values({
    assetId: asset.id,
    type: "status_change",
    description: `자산 "${name}" 등록됨 (태그: ${tagId})`,
  });

  if (assignedUserId) {
    await db.insert(trackingLogsTable).values({
      assetId: asset.id,
      location: location ?? null,
      status,
      message: `자산 최초 등록`,
    });
  }

  const [userRow] = assignedUserId
    ? await db.select().from(usersTable).where(eq(usersTable.id, assignedUserId))
    : [];

  res.status(201).json(formatAsset({ ...asset, assignedUserName: userRow?.name ?? null }));
});

router.get("/assets/:id", requireAuth, async (req, res) => {
  const parsed = GetAssetParams.safeParse({ id: Number(req.params.id) });
  if (!parsed.success) { res.status(400).json({ error: parsed.error.message }); return; }

  const [row] = await db
    .select({ asset: assetsTable, userName: usersTable.name })
    .from(assetsTable)
    .leftJoin(usersTable, eq(assetsTable.assignedUserId, usersTable.id))
    .where(eq(assetsTable.id, parsed.data.id));

  if (!row) { res.status(404).json({ error: "Asset not found" }); return; }

  const sess = req.session as { userId?: number; userRole?: string };
  if (sess.userRole !== "admin" && row.asset.assignedUserId !== sess.userId) {
    res.status(403).json({ error: "Forbidden" }); return;
  }

  res.json(formatAsset({ ...row.asset, assignedUserName: row.userName }));
});

router.put("/assets/:id", requireAuth, async (req, res) => {
  const paramParsed = UpdateAssetParams.safeParse({ id: Number(req.params.id) });
  if (!paramParsed.success) { res.status(400).json({ error: paramParsed.error.message }); return; }
  const bodyParsed = UpdateAssetBody.safeParse(req.body);
  if (!bodyParsed.success) { res.status(400).json({ error: bodyParsed.error.message }); return; }

  const [existing] = await db.select().from(assetsTable).where(eq(assetsTable.id, paramParsed.data.id));
  if (!existing) { res.status(404).json({ error: "Asset not found" }); return; }

  const sess = req.session as { userId?: number; userRole?: string };
  if (sess.userRole !== "admin" && existing.assignedUserId !== sess.userId) {
    res.status(403).json({ error: "Forbidden" }); return;
  }

  const { name, category, status, location, description, minTemperature, maxTemperature, batteryLevel, assignedUserId } = bodyParsed.data;
  const update: Partial<typeof assetsTable.$inferInsert> = { updatedAt: new Date() };
  if (name !== undefined) update.name = name;
  if (category !== undefined) update.category = category;
  if (status !== undefined) update.status = status;
  if (location !== undefined) update.location = location ?? null;
  if (description !== undefined) update.description = description ?? null;
  if (minTemperature !== undefined) update.minTemperature = minTemperature?.toString() ?? null;
  if (maxTemperature !== undefined) update.maxTemperature = maxTemperature?.toString() ?? null;
  if (batteryLevel !== undefined) update.batteryLevel = batteryLevel ?? null;
  if (assignedUserId !== undefined) update.assignedUserId = assignedUserId ?? null;

  const [updated] = await db.update(assetsTable).set(update).where(eq(assetsTable.id, paramParsed.data.id)).returning();

  if (status && status !== existing.status) {
    await db.insert(activityLogTable).values({
      assetId: existing.id, type: "status_change",
      description: `상태 변경: ${existing.status} → ${status}`,
    });
    if (status === "lost") {
      await db.insert(alertsTable).values({
        assetId: existing.id, type: "lost", severity: "critical",
        message: `자산 "${existing.name}"이(가) 분실 상태로 변경`, resolved: false,
      });
    }
  }

  if (location && location !== existing.location) {
    await db.insert(trackingLogsTable).values({
      assetId: existing.id, location, status: status ?? existing.status,
      message: `위치 변경: ${existing.location ?? '미상'} → ${location}`,
    });
    await db.insert(activityLogTable).values({
      assetId: existing.id, type: "location_update",
      description: `위치 업데이트: ${location}`,
    });
  }

  const [userRow] = (updated.assignedUserId)
    ? await db.select().from(usersTable).where(eq(usersTable.id, updated.assignedUserId))
    : [];

  res.json(formatAsset({ ...updated, assignedUserName: userRow?.name ?? null }));
});

router.delete("/assets/:id", requireAdmin, async (req, res) => {
  const parsed = DeleteAssetParams.safeParse({ id: Number(req.params.id) });
  if (!parsed.success) { res.status(400).json({ error: parsed.error.message }); return; }
  const [deleted] = await db.delete(assetsTable).where(eq(assetsTable.id, parsed.data.id)).returning();
  if (!deleted) { res.status(404).json({ error: "Asset not found" }); return; }
  res.status(204).send();
});

router.get("/assets/:id/tracking", requireAuth, async (req, res) => {
  const paramParsed = GetAssetTrackingParams.safeParse({ id: Number(req.params.id) });
  if (!paramParsed.success) { res.status(400).json({ error: paramParsed.error.message }); return; }
  const queryParsed = GetAssetTrackingQueryParams.safeParse(req.query);
  const limit = queryParsed.success ? (queryParsed.data.limit ?? 50) : 50;

  const [asset] = await db.select().from(assetsTable).where(eq(assetsTable.id, paramParsed.data.id));
  if (!asset) { res.status(404).json({ error: "Asset not found" }); return; }

  const sess = req.session as { userId?: number; userRole?: string };
  if (sess.userRole !== "admin" && asset.assignedUserId !== sess.userId) {
    res.status(403).json({ error: "Forbidden" }); return;
  }

  const logs = await db.select().from(trackingLogsTable)
    .where(eq(trackingLogsTable.assetId, paramParsed.data.id))
    .orderBy(desc(trackingLogsTable.timestamp))
    .limit(limit);

  res.json(logs.map(l => ({
    ...l,
    temperature: l.temperature !== null ? parseFloat(String(l.temperature)) : null,
  })));
});

router.get("/assets/:id/alerts", requireAuth, async (req, res) => {
  const parsed = GetAssetAlertsParams.safeParse({ id: Number(req.params.id) });
  if (!parsed.success) { res.status(400).json({ error: parsed.error.message }); return; }

  const [asset] = await db.select().from(assetsTable).where(eq(assetsTable.id, parsed.data.id));
  if (!asset) { res.status(404).json({ error: "Asset not found" }); return; }

  const sess = req.session as { userId?: number; userRole?: string };
  if (sess.userRole !== "admin" && asset.assignedUserId !== sess.userId) {
    res.status(403).json({ error: "Forbidden" }); return;
  }

  const alerts = await db.select({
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
    .where(eq(alertsTable.assetId, parsed.data.id))
    .orderBy(desc(alertsTable.createdAt));

  res.json(alerts);
});

export default router;
