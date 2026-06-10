import { Router } from "express";
import { db } from "@workspace/db";
import { backupsTable, activityTable } from "@workspace/db";
import { eq, sql } from "drizzle-orm";
import {
  CreateBackupBody, UpdateBackupBody, GetBackupParams,
  UpdateBackupParams, DeleteBackupParams, RunBackupParams
} from "@workspace/api-zod";

const router = Router();

function formatBackup(b: typeof backupsTable.$inferSelect) {
  return {
    ...b,
    lastRunAt: b.lastRunAt ? b.lastRunAt.toISOString() : null,
    nextRunAt: b.nextRunAt ? b.nextRunAt.toISOString() : null,
    createdAt: b.createdAt.toISOString(),
  };
}

router.get("/summary", async (req, res) => {
  try {
    const jobs = await db.select().from(backupsTable);
    const statusCounts = jobs.reduce((acc, j) => {
      acc[j.status] = (acc[j.status] || 0) + 1;
      return acc;
    }, {} as Record<string, number>);

    const totalBytesLastRun = jobs.reduce((s, j) => s + (j.lastRunBytes ?? 0), 0);

    res.json({
      total: jobs.length,
      idle: statusCounts.idle || 0,
      running: statusCounts.running || 0,
      success: statusCounts.success || 0,
      failed: statusCounts.failed || 0,
      scheduled: statusCounts.scheduled || 0,
      totalBytesLastRun,
    });
  } catch (err) {
    req.log.error({ err }, "Failed to get backup summary");
    res.status(500).json({ error: "Failed to get backup summary" });
  }
});

router.get("/", async (req, res) => {
  try {
    const jobs = await db.select().from(backupsTable).orderBy(backupsTable.createdAt);
    res.json(jobs.map(formatBackup));
  } catch (err) {
    req.log.error({ err }, "Failed to list backups");
    res.status(500).json({ error: "Failed to list backups" });
  }
});

router.post("/", async (req, res) => {
  const parsed = CreateBackupBody.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: parsed.error.message });

  try {
    const [job] = await db.insert(backupsTable).values({
      ...parsed.data,
      enabled: parsed.data.enabled ?? true,
      compressionEnabled: parsed.data.compressionEnabled ?? true,
      encryptionEnabled: parsed.data.encryptionEnabled ?? false,
    }).returning();
    res.status(201).json(formatBackup(job));
  } catch (err) {
    req.log.error({ err }, "Failed to create backup");
    res.status(500).json({ error: "Failed to create backup" });
  }
});

router.get("/:id", async (req, res) => {
  const parsed = GetBackupParams.safeParse({ id: Number(req.params.id) });
  if (!parsed.success) return res.status(400).json({ error: "Invalid ID" });

  try {
    const [job] = await db.select().from(backupsTable).where(eq(backupsTable.id, parsed.data.id));
    if (!job) return res.status(404).json({ error: "Backup not found" });
    res.json(formatBackup(job));
  } catch (err) {
    req.log.error({ err }, "Failed to get backup");
    res.status(500).json({ error: "Failed to get backup" });
  }
});

router.patch("/:id", async (req, res) => {
  const paramsParsed = UpdateBackupParams.safeParse({ id: Number(req.params.id) });
  if (!paramsParsed.success) return res.status(400).json({ error: "Invalid ID" });

  const bodyParsed = UpdateBackupBody.safeParse(req.body);
  if (!bodyParsed.success) return res.status(400).json({ error: bodyParsed.error.message });

  try {
    const [job] = await db
      .update(backupsTable)
      .set(bodyParsed.data)
      .where(eq(backupsTable.id, paramsParsed.data.id))
      .returning();
    if (!job) return res.status(404).json({ error: "Backup not found" });
    res.json(formatBackup(job));
  } catch (err) {
    req.log.error({ err }, "Failed to update backup");
    res.status(500).json({ error: "Failed to update backup" });
  }
});

router.delete("/:id", async (req, res) => {
  const parsed = DeleteBackupParams.safeParse({ id: Number(req.params.id) });
  if (!parsed.success) return res.status(400).json({ error: "Invalid ID" });

  try {
    await db.delete(backupsTable).where(eq(backupsTable.id, parsed.data.id));
    res.status(204).end();
  } catch (err) {
    req.log.error({ err }, "Failed to delete backup");
    res.status(500).json({ error: "Failed to delete backup" });
  }
});

router.post("/:id/run", async (req, res) => {
  const parsed = RunBackupParams.safeParse({ id: Number(req.params.id) });
  if (!parsed.success) return res.status(400).json({ error: "Invalid ID" });

  try {
    const [job] = await db
      .update(backupsTable)
      .set({ status: "running", lastRunAt: new Date() })
      .where(eq(backupsTable.id, parsed.data.id))
      .returning();
    if (!job) return res.status(404).json({ error: "Backup not found" });

    await db.insert(activityTable).values({
      type: "backup",
      message: `Backup job "${job.name}" triggered manually`,
      severity: "info",
      user: "admin",
    });

    // Simulate completion after a short delay
    setTimeout(async () => {
      await db.update(backupsTable)
        .set({
          status: "success",
          lastRunDuration: Math.floor(Math.random() * 300) + 30,
          lastRunBytes: Math.floor(Math.random() * 5_000_000_000) + 100_000_000,
        })
        .where(eq(backupsTable.id, parsed.data.id));
    }, 5000);

    res.json(formatBackup(job));
  } catch (err) {
    req.log.error({ err }, "Failed to run backup");
    res.status(500).json({ error: "Failed to run backup" });
  }
});

export default router;
