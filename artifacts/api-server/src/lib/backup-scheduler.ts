import { db } from "@workspace/db";
import { backupsTable } from "@workspace/db";
import { eq } from "drizzle-orm";
import { logger } from "./logger";
import { cronMatches } from "./cron";
import { executeBackupJob } from "./backup-runner";

const runningJobIds = new Set<number>();

async function tickScheduler() {
  const jobs = await db.select().from(backupsTable).where(eq(backupsTable.enabled, true));
  const now = new Date();
  now.setSeconds(0, 0);

  for (const job of jobs) {
    if (job.status === "running" || runningJobIds.has(job.id)) continue;
    if (!cronMatches(job.schedule, now)) continue;

    if (job.lastRunAt) {
      const last = new Date(job.lastRunAt);
      last.setSeconds(0, 0);
      if (last.getTime() === now.getTime()) continue;
    }

    runningJobIds.add(job.id);

    const [running] = await db
      .update(backupsTable)
      .set({ status: "running", lastRunAt: new Date() })
      .where(eq(backupsTable.id, job.id))
      .returning();

    if (!running) {
      runningJobIds.delete(job.id);
      continue;
    }

    logger.info({ jobId: job.id, name: job.name }, "Scheduled backup started");

    void executeBackupJob(running, "scheduler").finally(() => {
      runningJobIds.delete(job.id);
    });
  }
}

export function startBackupScheduler() {
  void tickScheduler().catch((err) => {
    logger.error({ err }, "Initial backup scheduler tick failed");
  });

  setInterval(() => {
    void tickScheduler().catch((err) => {
      logger.error({ err }, "Backup scheduler tick failed");
    });
  }, 60_000);

  logger.info("Backup scheduler started (checks every minute)");
}
