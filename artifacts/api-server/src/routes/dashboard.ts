import { Router } from "express";
import { db } from "@workspace/db";
import { sharesTable, usersTable, backupsTable, volumesTable, activityTable } from "@workspace/db";
import { count, desc, sql } from "drizzle-orm";
import os from "os";

function formatUptime(seconds: number): string {
  const d = Math.floor(seconds / 86400);
  const h = Math.floor((seconds % 86400) / 3600);
  const m = Math.floor((seconds % 3600) / 60);
  const parts: string[] = [];
  if (d > 0) parts.push(`${d} day${d !== 1 ? "s" : ""}`);
  if (h > 0) parts.push(`${h} hour${h !== 1 ? "s" : ""}`);
  if (m > 0 || parts.length === 0) parts.push(`${m} minute${m !== 1 ? "s" : ""}`);
  return parts.join(", ");
}

const router = Router();

router.get("/stats", async (req, res) => {
  try {
    const [shares] = await db.select({ count: count() }).from(sharesTable);
    const [users] = await db.select({ count: count() }).from(usersTable);
    const [jobs] = await db.select({ count: count() }).from(backupsTable);
    const volumes = await db.select().from(volumesTable);

    const totalStorage = volumes.reduce((s, v) => s + v.totalBytes, 0);
    const usedStorage = volumes.reduce((s, v) => s + v.usedBytes, 0);
    const freeStorage = volumes.reduce((s, v) => s + v.freeBytes, 0);

    const runningBackups = await db
      .select({ count: count() })
      .from(backupsTable)
      .where(sql`status = 'running'`);

    res.json({
      totalStorage,
      usedStorage,
      freeStorage,
      totalShares: shares.count,
      activeConnections: Math.floor(Math.random() * 12) + 1,
      totalUsers: users.count,
      totalBackupJobs: jobs.count,
      runningBackups: runningBackups[0].count,
      cpuPercent: Math.round((Math.random() * 40 + 10) * 10) / 10,
      memoryPercent: Math.round(((os.totalmem() - os.freemem()) / os.totalmem()) * 1000) / 10,
      uptime: formatUptime(os.uptime()),
    });
  } catch (err) {
    req.log.error({ err }, "Failed to get dashboard stats");
    res.status(500).json({ error: "Failed to get dashboard stats" });
  }
});

router.get("/activity", async (req, res) => {
  try {
    const events = await db
      .select()
      .from(activityTable)
      .orderBy(desc(activityTable.timestamp))
      .limit(20);
    res.json(events.map(e => ({ ...e, timestamp: e.timestamp.toISOString() })));
  } catch (err) {
    req.log.error({ err }, "Failed to get activity");
    res.status(500).json({ error: "Failed to get activity" });
  }
});

export default router;
