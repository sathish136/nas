import { Router } from "express";
import { db } from "@workspace/db";
import { logsTable } from "@workspace/db";
import { desc, eq, sql } from "drizzle-orm";
import { ListLogsQueryParams } from "@workspace/api-zod";

const router = Router();

router.get("/", async (req, res) => {
  const parsed = ListLogsQueryParams.safeParse(req.query);
  if (!parsed.success) return res.status(400).json({ error: parsed.error.message });

  try {
    let query = db.select().from(logsTable).orderBy(desc(logsTable.timestamp)).$dynamic();

    if (parsed.data.level) {
      query = query.where(eq(logsTable.level, parsed.data.level));
    }

    const limit = parsed.data.limit ?? 100;
    const entries = await query.limit(limit);

    res.json(entries.map(e => ({ ...e, timestamp: e.timestamp.toISOString() })));
  } catch (err) {
    req.log.error({ err }, "Failed to get logs");
    res.status(500).json({ error: "Failed to get logs" });
  }
});

export default router;
