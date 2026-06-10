import { db } from "@workspace/db";
import { backupsTable, activityTable } from "@workspace/db";
import { eq } from "drizzle-orm";
import { runBackupJob } from "./windows-backup";
import { nextCronRun } from "./cron";

export async function executeBackupJob(
  job: typeof backupsTable.$inferSelect,
  triggeredBy: string,
) {
  try {
    const result = await runBackupJob({
      sourcePath: job.sourcePath,
      destinationPath: job.destinationPath,
      protocol: job.protocol,
      direction: job.direction,
      remoteHost: job.remoteHost,
      remotePort: job.remotePort,
      authUsername: job.authUsername,
      authPassword: job.authPassword,
    });

    const nextRun = nextCronRun(job.schedule);

    await db.update(backupsTable)
      .set({
        status: "success",
        lastRunDuration: result.durationSec,
        lastRunBytes: result.bytes,
        nextRunAt: nextRun,
      })
      .where(eq(backupsTable.id, job.id));

    await db.insert(activityTable).values({
      type: "backup",
      message: `Backup job "${job.name}" completed (${result.bytes} bytes in ${result.durationSec}s)`,
      severity: "info",
      user: triggeredBy,
    });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Backup failed";
    const nextRun = nextCronRun(job.schedule);

    await db.update(backupsTable)
      .set({ status: "failed", nextRunAt: nextRun })
      .where(eq(backupsTable.id, job.id));

    await db.insert(activityTable).values({
      type: "backup",
      message: `Backup job "${job.name}" failed: ${message}`,
      severity: "error",
      user: triggeredBy,
    });
  }
}
