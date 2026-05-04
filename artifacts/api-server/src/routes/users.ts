import { Router } from "express";
import { db, usersTable, assetsTable } from "@workspace/db";
import { eq, count } from "drizzle-orm";
import bcrypt from "bcryptjs";
import {
  CreateUserBody,
  GetUserParams,
  UpdateUserParams,
  UpdateUserBody,
  DeleteUserParams,
  GetUserAssetsParams,
  GetUserAlertsParams,
} from "@workspace/api-zod";
import { requireAdmin } from "../middlewares/auth";

const router = Router();

async function formatUser(user: typeof usersTable.$inferSelect) {
  const [{ cnt }] = await db
    .select({ cnt: count() })
    .from(assetsTable)
    .where(eq(assetsTable.assignedUserId, user.id));
  return {
    id: user.id,
    name: user.name,
    email: user.email,
    role: user.role,
    company: user.company,
    department: user.department,
    phone: user.phone,
    status: user.status,
    assignedAssetCount: Number(cnt),
    createdAt: user.createdAt,
    lastLogin: user.lastLogin,
  };
}

function formatAsset(asset: typeof assetsTable.$inferSelect & { assignedUserName?: string | null }) {
  return {
    ...asset,
    temperature: asset.temperature !== null ? parseFloat(String(asset.temperature)) : null,
    minTemperature: asset.minTemperature !== null ? parseFloat(String(asset.minTemperature)) : null,
    maxTemperature: asset.maxTemperature !== null ? parseFloat(String(asset.maxTemperature)) : null,
    assignedUserName: asset.assignedUserName ?? null,
  };
}

router.get("/users", requireAdmin, async (req, res) => {
  const users = await db.select().from(usersTable).orderBy(usersTable.createdAt);
  const formatted = await Promise.all(users.map(formatUser));
  res.json(formatted);
});

router.post("/users", requireAdmin, async (req, res) => {
  const parsed = CreateUserBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }
  const { name, email, password, role, company, department, phone } = parsed.data;
  const hashed = await bcrypt.hash(password, 10);
  const [user] = await db.insert(usersTable).values({
    name, email, password: hashed, role, company: company ?? null,
    department: department ?? null, phone: phone ?? null,
  }).returning();
  res.status(201).json(await formatUser(user));
});

router.get("/users/:id", requireAdmin, async (req, res) => {
  const parsed = GetUserParams.safeParse({ id: Number(req.params.id) });
  if (!parsed.success) { res.status(400).json({ error: parsed.error.message }); return; }
  const [user] = await db.select().from(usersTable).where(eq(usersTable.id, parsed.data.id));
  if (!user) { res.status(404).json({ error: "User not found" }); return; }
  res.json(await formatUser(user));
});

router.put("/users/:id", requireAdmin, async (req, res) => {
  const paramParsed = UpdateUserParams.safeParse({ id: Number(req.params.id) });
  if (!paramParsed.success) { res.status(400).json({ error: paramParsed.error.message }); return; }
  const bodyParsed = UpdateUserBody.safeParse(req.body);
  if (!bodyParsed.success) { res.status(400).json({ error: bodyParsed.error.message }); return; }

  const { name, email, password, role, company, department, phone, status } = bodyParsed.data;
  const update: Partial<typeof usersTable.$inferInsert> = {};
  if (name !== undefined) update.name = name;
  if (email !== undefined) update.email = email;
  if (password) update.password = await bcrypt.hash(password, 10);
  if (role !== undefined) update.role = role;
  if (company !== undefined) update.company = company ?? null;
  if (department !== undefined) update.department = department ?? null;
  if (phone !== undefined) update.phone = phone ?? null;
  if (status !== undefined) update.status = status;

  const [updated] = await db.update(usersTable).set(update).where(eq(usersTable.id, paramParsed.data.id)).returning();
  if (!updated) { res.status(404).json({ error: "User not found" }); return; }
  res.json(await formatUser(updated));
});

router.delete("/users/:id", requireAdmin, async (req, res) => {
  const parsed = DeleteUserParams.safeParse({ id: Number(req.params.id) });
  if (!parsed.success) { res.status(400).json({ error: parsed.error.message }); return; }
  await db.update(assetsTable).set({ assignedUserId: null }).where(eq(assetsTable.assignedUserId, parsed.data.id));
  const [deleted] = await db.delete(usersTable).where(eq(usersTable.id, parsed.data.id)).returning();
  if (!deleted) { res.status(404).json({ error: "User not found" }); return; }
  res.status(204).send();
});

router.get("/users/:id/assets", async (req, res) => {
  const parsed = GetUserAssetsParams.safeParse({ id: Number(req.params.id) });
  if (!parsed.success) { res.status(400).json({ error: parsed.error.message }); return; }
  const sess = req.session as { userId?: number; userRole?: string };
  if (sess.userRole !== "admin" && sess.userId !== parsed.data.id) {
    res.status(403).json({ error: "Forbidden" }); return;
  }
  const assets = await db
    .select({ asset: assetsTable, userName: usersTable.name })
    .from(assetsTable)
    .leftJoin(usersTable, eq(assetsTable.assignedUserId, usersTable.id))
    .where(eq(assetsTable.assignedUserId, parsed.data.id));
  res.json(assets.map(r => formatAsset({ ...r.asset, assignedUserName: r.userName })));
});

router.get("/users/:id/alerts", async (req, res) => {
  const parsed = GetUserAlertsParams.safeParse({ id: Number(req.params.id) });
  if (!parsed.success) { res.status(400).json({ error: parsed.error.message }); return; }
  const sess = req.session as { userId?: number; userRole?: string };
  if (sess.userRole !== "admin" && sess.userId !== parsed.data.id) {
    res.status(403).json({ error: "Forbidden" }); return;
  }
  const { alertsTable } = await import("@workspace/db");
  const { desc } = await import("drizzle-orm");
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
    .where(eq(assetsTable.assignedUserId, parsed.data.id))
    .orderBy(desc(alertsTable.createdAt));
  res.json(alerts);
});

export default router;
