import { Router } from "express";
import { db } from "@workspace/db";
import { sharesTable } from "@workspace/db";
import { eq } from "drizzle-orm";
import { CreateShareBody, UpdateShareBody, GetShareParams, UpdateShareParams, DeleteShareParams } from "@workspace/api-zod";

const router = Router();

router.get("/", async (req, res) => {
  try {
    const shares = await db.select().from(sharesTable).orderBy(sharesTable.createdAt);
    res.json(shares.map(s => ({ ...s, createdAt: s.createdAt.toISOString() })));
  } catch (err) {
    req.log.error({ err }, "Failed to list shares");
    res.status(500).json({ error: "Failed to list shares" });
  }
});

router.post("/", async (req, res) => {
  const parsed = CreateShareBody.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: parsed.error.message });

  try {
    const [share] = await db.insert(sharesTable).values({
      ...parsed.data,
      allowedUsers: parsed.data.allowedUsers ?? [],
      allowedGroups: parsed.data.allowedGroups ?? [],
      enabled: parsed.data.enabled ?? true,
      readOnly: parsed.data.readOnly ?? false,
      guestAccess: parsed.data.guestAccess ?? false,
    }).returning();
    res.status(201).json({ ...share, createdAt: share.createdAt.toISOString() });
  } catch (err) {
    req.log.error({ err }, "Failed to create share");
    res.status(500).json({ error: "Failed to create share" });
  }
});

router.get("/:id", async (req, res) => {
  const parsed = GetShareParams.safeParse({ id: Number(req.params.id) });
  if (!parsed.success) return res.status(400).json({ error: "Invalid ID" });

  try {
    const [share] = await db.select().from(sharesTable).where(eq(sharesTable.id, parsed.data.id));
    if (!share) return res.status(404).json({ error: "Share not found" });
    res.json({ ...share, createdAt: share.createdAt.toISOString() });
  } catch (err) {
    req.log.error({ err }, "Failed to get share");
    res.status(500).json({ error: "Failed to get share" });
  }
});

router.patch("/:id", async (req, res) => {
  const paramsParsed = UpdateShareParams.safeParse({ id: Number(req.params.id) });
  if (!paramsParsed.success) return res.status(400).json({ error: "Invalid ID" });

  const bodyParsed = UpdateShareBody.safeParse(req.body);
  if (!bodyParsed.success) return res.status(400).json({ error: bodyParsed.error.message });

  try {
    const [share] = await db
      .update(sharesTable)
      .set(bodyParsed.data)
      .where(eq(sharesTable.id, paramsParsed.data.id))
      .returning();
    if (!share) return res.status(404).json({ error: "Share not found" });
    res.json({ ...share, createdAt: share.createdAt.toISOString() });
  } catch (err) {
    req.log.error({ err }, "Failed to update share");
    res.status(500).json({ error: "Failed to update share" });
  }
});

router.delete("/:id", async (req, res) => {
  const parsed = DeleteShareParams.safeParse({ id: Number(req.params.id) });
  if (!parsed.success) return res.status(400).json({ error: "Invalid ID" });

  try {
    await db.delete(sharesTable).where(eq(sharesTable.id, parsed.data.id));
    res.status(204).end();
  } catch (err) {
    req.log.error({ err }, "Failed to delete share");
    res.status(500).json({ error: "Failed to delete share" });
  }
});

export default router;
