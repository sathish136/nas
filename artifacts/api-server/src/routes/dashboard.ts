import { Router } from "express";
import { db } from "@workspace/db";
import { sharesTable, usersTable, backupsTable, volumesTable, activityTable } from "@workspace/db";
import { count, desc, sql, eq } from "drizzle-orm";
import os from "os";
import {
  getSystemDisks,
  getCpuPercent,
  getSmbSessionCount,
  formatUptime,
  getPrimaryIp,
  getOsDisplayName,
} from "../lib/system-info";

const router = Router();

router.get("/stats", async (req, res) => {
  try {
    const [shares] = await db.select({ count: count() }).from(sharesTable);
    const [enabledShares] = await db
      .select({ count: count() })
      .from(sharesTable)
      .where(eq(sharesTable.enabled, true));
    const [users] = await db.select({ count: count() }).from(usersTable);
    const [jobs] = await db.select({ count: count() }).from(backupsTable);
    const dbVolumes = await db.select().from(volumesTable);

    let disks = await getSystemDisks().catch(() => [] as Awaited<ReturnType<typeof getSystemDisks>>);
    if (disks.length === 0 && dbVolumes.length > 0) {
      disks = dbVolumes.map((v) => ({
        device: v.device,
        fsType: v.fsType,
        totalBytes: v.totalBytes,
        usedBytes: v.usedBytes,
        freeBytes: v.freeBytes,
        mountPoint: v.mountPoint,
        label: v.name,
      }));
    }

    const totalStorage = disks.reduce((s, d) => s + d.totalBytes, 0);
    const usedStorage = disks.reduce((s, d) => s + d.usedBytes, 0);
    const freeStorage = disks.reduce((s, d) => s + d.freeBytes, 0);

    const runningBackups = await db
      .select({ count: count() })
      .from(backupsTable)
      .where(sql`status = 'running'`);

    const totalMem = os.totalmem();
    const freeMem = os.freemem();
    const usedMem = totalMem - freeMem;
    const cpuPercent = await getCpuPercent();
    const smbSessions = await getSmbSessionCount();

    res.json({
      totalStorage,
      usedStorage,
      freeStorage,
      totalShares: shares.count,
      activeConnections: smbSessions,
      totalUsers: users.count,
      totalBackupJobs: jobs.count,
      runningBackups: runningBackups[0].count,
      cpuPercent,
      memoryPercent: Math.round((usedMem / totalMem) * 1000) / 10,
      uptime: formatUptime(os.uptime()),
      hostname: os.hostname(),
      osName: getOsDisplayName(),
      osVersion: os.release(),
      architecture: os.arch(),
      totalMemoryBytes: totalMem,
      usedMemoryBytes: usedMem,
      freeMemoryBytes: freeMem,
      cpuCount: os.cpus().length,
      cpuModel: os.cpus()[0]?.model ?? "Unknown",
      primaryIp: getPrimaryIp(),
      enabledShares: enabledShares.count,
      diskCount: disks.length,
      platform: os.platform(),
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
    res.json(events.map((e) => ({ ...e, timestamp: e.timestamp.toISOString() })));
  } catch (err) {
    req.log.error({ err }, "Failed to get activity");
    res.status(500).json({ error: "Failed to get activity" });
  }
});

export default router;
