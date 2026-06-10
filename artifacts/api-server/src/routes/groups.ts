import { Router } from "express";
import { db } from "@workspace/db";
import { groupsTable } from "@workspace/db";
import { eq } from "drizzle-orm";
import { CreateGroupBody, UpdateGroupBody, UpdateGroupParams, DeleteGroupParams } from "@workspace/api-zod";

const router = Router();

function formatGroup(g: typeof groupsTable.$inferSelect) {
  return {
    ...g,
    memberCount: g.members.length,
    createdAt: g.createdAt.toISOString(),
  };
}

router.get("/", async (req, res) => {
  try {
    const groups = await db.select().from(groupsTable).orderBy(groupsTable.createdAt);
    res.json(groups.map(formatGroup));
  } catch (err) {
    req.log.error({ err }, "Failed to list groups");
    res.status(500).json({ error: "Failed to list groups" });
  }
});

router.post("/", async (req, res) => {
  const parsed = CreateGroupBody.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: parsed.error.message });

  try {
    const [group] = await db.insert(groupsTable).values({
      name: parsed.data.name,
      description: parsed.data.description ?? "",
      members: parsed.data.members ?? [],
    }).returning();
    res.status(201).json(formatGroup(group));
  } catch (err) {
    req.log.error({ err }, "Failed to create group");
    res.status(500).json({ error: "Failed to create group" });
  }
});

router.patch("/:id", async (req, res) => {
  const paramsParsed = UpdateGroupParams.safeParse({ id: Number(req.params.id) });
  if (!paramsParsed.success) return res.status(400).json({ error: "Invalid ID" });

  const bodyParsed = UpdateGroupBody.safeParse(req.body);
  if (!bodyParsed.success) return res.status(400).json({ error: bodyParsed.error.message });

  try {
    const [group] = await db
      .update(groupsTable)
      .set(bodyParsed.data)
      .where(eq(groupsTable.id, paramsParsed.data.id))
      .returning();
    if (!group) return res.status(404).json({ error: "Group not found" });
    res.json(formatGroup(group));
  } catch (err) {
    req.log.error({ err }, "Failed to update group");
    res.status(500).json({ error: "Failed to update group" });
  }
});

router.delete("/:id", async (req, res) => {
  const parsed = DeleteGroupParams.safeParse({ id: Number(req.params.id) });
  if (!parsed.success) return res.status(400).json({ error: "Invalid ID" });

  try {
    await db.delete(groupsTable).where(eq(groupsTable.id, parsed.data.id));
    res.status(204).end();
  } catch (err) {
    req.log.error({ err }, "Failed to delete group");
    res.status(500).json({ error: "Failed to delete group" });
  }
});

export default router;
