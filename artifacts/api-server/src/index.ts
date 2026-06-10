import app from "./app";
import { logger } from "./lib/logger";
import { startBackupScheduler } from "./lib/backup-scheduler";
import { runMigrations } from "@workspace/db";

const rawPort = process.env["PORT"];

if (!rawPort) {
  throw new Error(
    "PORT environment variable is required but was not provided.",
  );
}

const port = Number(rawPort);

if (Number.isNaN(port) || port <= 0) {
  throw new Error(`Invalid PORT value: "${rawPort}"`);
}

const connStr = process.env.NAS_DATABASE_URL || process.env.DATABASE_URL || "";
const dbLabel = process.env.NAS_DATABASE_URL ? "NAS_DATABASE_URL (external)" : "DATABASE_URL (Replit)";
const safeUrl = connStr.replace(/:([^:@/]+)@/, ":***@");
logger.info({ db: safeUrl, label: dbLabel }, "Connecting to database");

runMigrations()
  .catch((err) => {
    logger.warn({ err: err.message }, "Schema migration failed — tables may need to be created manually");
  })
  .finally(() => {
    app.listen(port, (err) => {
      if (err) {
        logger.error({ err }, "Error listening on port");
        process.exit(1);
      }
      logger.info({ port }, "Server listening");
      startBackupScheduler();
    });
  });
