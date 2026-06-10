import { Router } from "express";
import { db } from "@workspace/db";
import { backupsTable, activityTable } from "@workspace/db";
import { eq } from "drizzle-orm";
import {
  CreateBackupBody, UpdateBackupBody, GetBackupParams,
  UpdateBackupParams, DeleteBackupParams, RunBackupParams
} from "@workspace/api-zod";
import { executeBackupJob } from "../lib/backup-runner";
import { nextCronRun } from "../lib/cron";
import { Client as SshClient } from "ssh2";

const router = Router();

function formatBackup(b: typeof backupsTable.$inferSelect) {
  const { authPassword, ...rest } = b;
  return {
    ...rest,
    hasAuthPassword: Boolean(authPassword),
    lastRunAt: b.lastRunAt ? b.lastRunAt.toISOString() : null,
    nextRunAt: b.nextRunAt ? b.nextRunAt.toISOString() : null,
    createdAt: b.createdAt.toISOString(),
  };
}

function pickCredentialFields(data: {
  protocol?: string;
  direction?: string;
  remoteHost?: string;
  remotePort?: number;
  authUsername?: string;
  authPassword?: string;
}) {
  const fields: Partial<typeof backupsTable.$inferInsert> = {};
  if (data.protocol !== undefined) fields.protocol = data.protocol;
  if (data.direction !== undefined) fields.direction = data.direction;
  if (data.remoteHost !== undefined) fields.remoteHost = data.remoteHost || null;
  if (data.remotePort !== undefined) fields.remotePort = data.remotePort ?? null;
  if (data.authUsername !== undefined) fields.authUsername = data.authUsername || null;
  if (data.authPassword !== undefined && data.authPassword !== "") {
    fields.authPassword = data.authPassword;
  }
  return fields;
}

/* ── SSH/SFTP directory browser ─────────────────────────── */
router.post("/ssh-browse", async (req, res) => {
  const { host, port = 22, username, password, path: browsePath = "/" } = req.body as {
    host?: string; port?: number; username?: string; password?: string; path?: string;
  };

  if (!host || !username) {
    return res.status(400).json({ ok: false, error: "host and username are required" });
  }

  const conn = new SshClient();
  const timeout = setTimeout(() => {
    conn.end();
    if (!res.headersSent) {
      res.json({ ok: false, error: "Connection timed out (10s)" });
    }
  }, 10_000);

  conn.on("ready", () => {
    conn.exec(`ls -1p "${browsePath.replace(/"/g, '\\"')}" 2>/dev/null | grep '/$' | head -60`, (err, stream) => {
      if (err) {
        clearTimeout(timeout);
        conn.end();
        return res.json({ ok: false, error: String(err.message) });
      }
      let out = "";
      stream.on("data", (chunk: Buffer) => { out += chunk.toString(); });
      stream.stderr.on("data", () => {});
      stream.on("close", () => {
        clearTimeout(timeout);
        conn.end();
        const dirs = out
          .split("\n")
          .map((l) => l.replace(/\/$/, "").trim())
          .filter(Boolean)
          .map((name) => `${browsePath.replace(/\/$/, "")}/${name}`);
        res.json({ ok: true, paths: dirs });
      });
    });
  });

  conn.on("error", (err) => {
    clearTimeout(timeout);
    if (!res.headersSent) {
      res.json({ ok: false, error: err.message ?? String(err) });
    }
  });

  conn.connect({
    host,
    port: Number(port),
    username,
    password: password ?? undefined,
    readyTimeout: 8000,
  });
});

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
    const { authPassword, authUsername, protocol, direction, remoteHost, remotePort, ...rest } = parsed.data;
    const schedule = rest.schedule;
    const resolvedProtocol = protocol ?? "local";
    const [job] = await db.insert(backupsTable).values({
      ...rest,
      enabled: rest.enabled ?? true,
      compressionEnabled: rest.compressionEnabled ?? true,
      encryptionEnabled: rest.encryptionEnabled ?? false,
      protocol: resolvedProtocol,
      direction: direction ?? (resolvedProtocol === "local" ? "local" : "pull"),
      remoteHost: remoteHost ?? null,
      remotePort: remotePort ?? null,
      authUsername: authUsername ?? null,
      authPassword: authPassword ?? null,
      nextRunAt: nextCronRun(schedule),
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
    const { authPassword, authUsername, protocol, direction, remoteHost, remotePort, ...rest } = bodyParsed.data;
    const schedule = rest.schedule;
    const [job] = await db
      .update(backupsTable)
      .set({
        ...rest,
        ...pickCredentialFields({ protocol, direction, remoteHost, remotePort, authUsername, authPassword }),
        ...(schedule ? { nextRunAt: nextCronRun(schedule) } : {}),
      })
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

    const username = req.session.username ?? "admin";

    await db.insert(activityTable).values({
      type: "backup",
      message: `Backup job "${job.name}" triggered manually`,
      severity: "info",
      user: username,
    });

    void executeBackupJob(job, username);

    res.json(formatBackup(job));
  } catch (err) {
    req.log.error({ err }, "Failed to run backup");
    res.status(500).json({ error: "Failed to run backup" });
  }
});

export default router;
