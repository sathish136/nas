import { Router } from "express";
import { db } from "@workspace/db";
import { volumesTable } from "@workspace/db";
import { eq } from "drizzle-orm";
import { GetVolumeParams } from "@workspace/api-zod";
import { getSystemDisks } from "../lib/system-info";

const router = Router();

function formatVolume(v: typeof volumesTable.$inferSelect) {
  return {
    ...v,
    createdAt: v.createdAt.toISOString(),
  };
}

router.get("/system", async (req, res) => {
  try {
    const disks = await getSystemDisks();
    res.json(disks);
  } catch (err) {
    req.log.error({ err }, "Failed to get system volumes");
    res.status(500).json({ error: "Failed to read system disk info" });
  }
});

// ── CRUD ───────────────────────────────────────────────────────────────────

router.get("/", async (req, res) => {
  try {
    const volumes = await db.select().from(volumesTable).orderBy(volumesTable.id);
    res.json(volumes.map(formatVolume));
  } catch (err) {
    req.log.error({ err }, "Failed to list volumes");
    res.status(500).json({ error: "Failed to list volumes" });
  }
});

router.get("/:id", async (req, res) => {
  const parsed = GetVolumeParams.safeParse({ id: Number(req.params.id) });
  if (!parsed.success) return res.status(400).json({ error: "Invalid ID" });

  try {
    const [volume] = await db.select().from(volumesTable).where(eq(volumesTable.id, parsed.data.id));
    if (!volume) return res.status(404).json({ error: "Volume not found" });
    res.json(formatVolume(volume));
  } catch (err) {
    req.log.error({ err }, "Failed to get volume");
    res.status(500).json({ error: "Failed to get volume" });
  }
});

export default router;
