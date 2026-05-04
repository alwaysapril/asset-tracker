import { Router } from "express";
import { db, assetsTable, locationRecordsTable, temperatureRecordsTable, alertsTable, activityLogTable } from "@workspace/db";
import { eq, and, ilike, or } from "drizzle-orm";
import {
  ListAssetsQueryParams,
  CreateAssetBody,
  GetAssetParams,
  UpdateAssetParams,
  UpdateAssetBody,
  DeleteAssetParams,
  GetAssetLocationsParams,
  GetAssetLocationsQueryParams,
  AddAssetLocationParams,
  AddAssetLocationBody,
  GetAssetTemperaturesParams,
  GetAssetTemperaturesQueryParams,
  AddAssetTemperatureParams,
  AddAssetTemperatureBody,
} from "@workspace/api-zod";

const router = Router();

function formatAsset(asset: typeof assetsTable.$inferSelect) {
  return {
    ...asset,
    temperature: asset.temperature !== null ? parseFloat(asset.temperature) : null,
    minTemperature: asset.minTemperature !== null ? parseFloat(asset.minTemperature) : null,
    maxTemperature: asset.maxTemperature !== null ? parseFloat(asset.maxTemperature) : null,
  };
}

function formatLocation(loc: typeof locationRecordsTable.$inferSelect) {
  return {
    ...loc,
    latitude: loc.latitude !== null ? parseFloat(loc.latitude) : null,
    longitude: loc.longitude !== null ? parseFloat(loc.longitude) : null,
  };
}

function formatTemperature(temp: typeof temperatureRecordsTable.$inferSelect) {
  return {
    ...temp,
    temperature: parseFloat(temp.temperature),
  };
}

router.get("/assets", async (req, res) => {
  const parsed = ListAssetsQueryParams.safeParse(req.query);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }
  const { category, status, search } = parsed.data;

  let conditions = [];
  if (category) conditions.push(eq(assetsTable.category, category));
  if (status) conditions.push(eq(assetsTable.status, status));
  if (search) {
    conditions.push(
      or(
        ilike(assetsTable.name, `%${search}%`),
        ilike(assetsTable.tagId, `%${search}%`),
        ilike(assetsTable.location, `%${search}%`)
      )
    );
  }

  const assets = conditions.length > 0
    ? await db.select().from(assetsTable).where(and(...conditions))
    : await db.select().from(assetsTable);

  res.json(assets.map(formatAsset));
});

router.post("/assets", async (req, res) => {
  const parsed = CreateAssetBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  const { name, tagId, category, status, description, location, minTemperature, maxTemperature } = parsed.data;

  const [asset] = await db.insert(assetsTable).values({
    name,
    tagId,
    category,
    status,
    description: description ?? null,
    location: location ?? null,
    minTemperature: minTemperature?.toString() ?? null,
    maxTemperature: maxTemperature?.toString() ?? null,
  }).returning();

  await db.insert(activityLogTable).values({
    assetId: asset.id,
    type: "status_change",
    description: `자산 "${name}" 등록됨 (태그: ${tagId})`,
  });

  res.status(201).json(formatAsset(asset));
});

router.get("/assets/:id", async (req, res) => {
  const parsed = GetAssetParams.safeParse({ id: Number(req.params.id) });
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  const [asset] = await db.select().from(assetsTable).where(eq(assetsTable.id, parsed.data.id));
  if (!asset) {
    res.status(404).json({ error: "Asset not found" });
    return;
  }
  res.json(formatAsset(asset));
});

router.put("/assets/:id", async (req, res) => {
  const paramParsed = UpdateAssetParams.safeParse({ id: Number(req.params.id) });
  if (!paramParsed.success) {
    res.status(400).json({ error: paramParsed.error.message });
    return;
  }
  const bodyParsed = UpdateAssetBody.safeParse(req.body);
  if (!bodyParsed.success) {
    res.status(400).json({ error: bodyParsed.error.message });
    return;
  }

  const [existing] = await db.select().from(assetsTable).where(eq(assetsTable.id, paramParsed.data.id));
  if (!existing) {
    res.status(404).json({ error: "Asset not found" });
    return;
  }

  const { name, category, status, description, location, minTemperature, maxTemperature } = bodyParsed.data;

  const updateData: Partial<typeof assetsTable.$inferInsert> = {
    updatedAt: new Date(),
  };

  if (name !== undefined) updateData.name = name;
  if (category !== undefined) updateData.category = category;
  if (status !== undefined) updateData.status = status;
  if (description !== undefined) updateData.description = description ?? null;
  if (location !== undefined) updateData.location = location ?? null;
  if (minTemperature !== undefined) updateData.minTemperature = minTemperature?.toString() ?? null;
  if (maxTemperature !== undefined) updateData.maxTemperature = maxTemperature?.toString() ?? null;

  const [updated] = await db.update(assetsTable)
    .set(updateData)
    .where(eq(assetsTable.id, paramParsed.data.id))
    .returning();

  if (status && status !== existing.status) {
    await db.insert(activityLogTable).values({
      assetId: existing.id,
      type: "status_change",
      description: `상태 변경: ${existing.status} → ${status}`,
    });

    if (status === "lost") {
      await db.insert(alertsTable).values({
        assetId: existing.id,
        type: "lost",
        severity: "critical",
        message: `자산 "${existing.name}"이(가) 분실 상태로 변경되었습니다`,
        resolved: false,
      });
    }
  }

  res.json(formatAsset(updated));
});

router.delete("/assets/:id", async (req, res) => {
  const parsed = DeleteAssetParams.safeParse({ id: Number(req.params.id) });
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  const [asset] = await db.select().from(assetsTable).where(eq(assetsTable.id, parsed.data.id));
  if (!asset) {
    res.status(404).json({ error: "Asset not found" });
    return;
  }

  await db.delete(assetsTable).where(eq(assetsTable.id, parsed.data.id));
  res.status(204).send();
});

router.get("/assets/:id/locations", async (req, res) => {
  const paramParsed = GetAssetLocationsParams.safeParse({ id: Number(req.params.id) });
  if (!paramParsed.success) {
    res.status(400).json({ error: paramParsed.error.message });
    return;
  }
  const queryParsed = GetAssetLocationsQueryParams.safeParse(req.query);
  if (!queryParsed.success) {
    res.status(400).json({ error: queryParsed.error.message });
    return;
  }

  const limit = queryParsed.data.limit ?? 20;
  const records = await db.select()
    .from(locationRecordsTable)
    .where(eq(locationRecordsTable.assetId, paramParsed.data.id))
    .orderBy(locationRecordsTable.recordedAt)
    .limit(limit);

  res.json(records.map(formatLocation));
});

router.post("/assets/:id/locations", async (req, res) => {
  const paramParsed = AddAssetLocationParams.safeParse({ id: Number(req.params.id) });
  if (!paramParsed.success) {
    res.status(400).json({ error: paramParsed.error.message });
    return;
  }
  const bodyParsed = AddAssetLocationBody.safeParse(req.body);
  if (!bodyParsed.success) {
    res.status(400).json({ error: bodyParsed.error.message });
    return;
  }

  const [asset] = await db.select().from(assetsTable).where(eq(assetsTable.id, paramParsed.data.id));
  if (!asset) {
    res.status(404).json({ error: "Asset not found" });
    return;
  }

  const { location, stage, latitude, longitude } = bodyParsed.data;

  const [record] = await db.insert(locationRecordsTable).values({
    assetId: paramParsed.data.id,
    location,
    stage,
    latitude: latitude?.toString() ?? null,
    longitude: longitude?.toString() ?? null,
  }).returning();

  await db.update(assetsTable)
    .set({ location, updatedAt: new Date() })
    .where(eq(assetsTable.id, paramParsed.data.id));

  await db.insert(activityLogTable).values({
    assetId: paramParsed.data.id,
    type: "location_update",
    description: `위치 업데이트: ${location} (${stage})`,
  });

  res.status(201).json(formatLocation(record));
});

router.get("/assets/:id/temperatures", async (req, res) => {
  const paramParsed = GetAssetTemperaturesParams.safeParse({ id: Number(req.params.id) });
  if (!paramParsed.success) {
    res.status(400).json({ error: paramParsed.error.message });
    return;
  }
  const queryParsed = GetAssetTemperaturesQueryParams.safeParse(req.query);
  if (!queryParsed.success) {
    res.status(400).json({ error: queryParsed.error.message });
    return;
  }

  const limit = queryParsed.data.limit ?? 20;
  const records = await db.select()
    .from(temperatureRecordsTable)
    .where(eq(temperatureRecordsTable.assetId, paramParsed.data.id))
    .orderBy(temperatureRecordsTable.recordedAt)
    .limit(limit);

  res.json(records.map(formatTemperature));
});

router.post("/assets/:id/temperatures", async (req, res) => {
  const paramParsed = AddAssetTemperatureParams.safeParse({ id: Number(req.params.id) });
  if (!paramParsed.success) {
    res.status(400).json({ error: paramParsed.error.message });
    return;
  }
  const bodyParsed = AddAssetTemperatureBody.safeParse(req.body);
  if (!bodyParsed.success) {
    res.status(400).json({ error: bodyParsed.error.message });
    return;
  }

  const [asset] = await db.select().from(assetsTable).where(eq(assetsTable.id, paramParsed.data.id));
  if (!asset) {
    res.status(404).json({ error: "Asset not found" });
    return;
  }

  const { temperature } = bodyParsed.data;

  const [record] = await db.insert(temperatureRecordsTable).values({
    assetId: paramParsed.data.id,
    temperature: temperature.toString(),
  }).returning();

  await db.update(assetsTable)
    .set({ temperature: temperature.toString(), updatedAt: new Date() })
    .where(eq(assetsTable.id, paramParsed.data.id));

  await db.insert(activityLogTable).values({
    assetId: paramParsed.data.id,
    type: "temperature_update",
    description: `온도 기록: ${temperature}°C`,
  });

  const minTemp = asset.minTemperature ? parseFloat(asset.minTemperature) : null;
  const maxTemp = asset.maxTemperature ? parseFloat(asset.maxTemperature) : null;

  if (maxTemp !== null && temperature > maxTemp) {
    await db.insert(alertsTable).values({
      assetId: paramParsed.data.id,
      type: "temperature_high",
      severity: temperature > maxTemp + 5 ? "critical" : "high",
      message: `온도 초과: ${temperature}°C (최대 허용: ${maxTemp}°C)`,
      resolved: false,
    });
    await db.insert(activityLogTable).values({
      assetId: paramParsed.data.id,
      type: "alert_created",
      description: `고온 경보 발생: ${temperature}°C`,
    });
  } else if (minTemp !== null && temperature < minTemp) {
    await db.insert(alertsTable).values({
      assetId: paramParsed.data.id,
      type: "temperature_low",
      severity: temperature < minTemp - 5 ? "critical" : "high",
      message: `온도 미달: ${temperature}°C (최소 허용: ${minTemp}°C)`,
      resolved: false,
    });
    await db.insert(activityLogTable).values({
      assetId: paramParsed.data.id,
      type: "alert_created",
      description: `저온 경보 발생: ${temperature}°C`,
    });
  }

  res.status(201).json(formatTemperature(record));
});

export default router;
