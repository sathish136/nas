import { Router } from "express";
import { db } from "@workspace/db";
import { sharesTable } from "@workspace/db";
import { eq } from "drizzle-orm";
import { CreateShareBody, UpdateShareBody, GetShareParams, UpdateShareParams, DeleteShareParams } from "@workspace/api-zod";
import {
  applyWindowsSmbShare,
  removeWindowsSmbShare,
  getFolderUsedBytes,
  defaultSharePath,
  normalizeWindowsPath,
  isValidWindowsPath,
  isWindowsHost,
  toUncPath,
} from "../lib/windows-shares";

const router = Router();

type ShareRow = typeof sharesTable.$inferSelect;

function formatShare(s: ShareRow) {
  return {
    ...s,
    uncPath: s.protocol === "smb" || s.protocol === "all" ? toUncPath(s.name) : null,
    createdAt: s.createdAt.toISOString(),
  };
}

function shouldApplySmb(protocol: string): boolean {
  return protocol === "smb" || protocol === "all";
}

async function applyShareToHost(share: ShareRow, previousName?: string): Promise<void> {
  if (!isWindowsHost() || !shouldApplySmb(share.protocol)) return;

  if (previousName && previousName !== share.name) {
    await removeWindowsSmbShare(previousName);
  }

  await applyWindowsSmbShare({
    name: share.name,
    path: share.path,
    enabled: share.enabled,
    readOnly: share.readOnly,
    guestAccess: share.guestAccess,
    description: share.description,
    allowedUsers: share.allowedUsers ?? [],
  });
}

async function enrichWithDiskUsage(share: ShareRow): Promise<ShareRow> {
  if (!isWindowsHost()) return share;
  const usedBytes = await getFolderUsedBytes(share.path);
  if (usedBytes !== (share.usedBytes ?? 0)) {
    const [updated] = await db
      .update(sharesTable)
      .set({ usedBytes })
      .where(eq(sharesTable.id, share.id))
      .returning();
    return updated ?? { ...share, usedBytes };
  }
  return share;
}

router.get("/", async (req, res) => {
  try {
    const shares = await db.select().from(sharesTable).orderBy(sharesTable.createdAt);
    const enriched = await Promise.all(shares.map(enrichWithDiskUsage));
    res.json(enriched.map(formatShare));
  } catch (err) {
    req.log.error({ err }, "Failed to list shares");
    res.status(500).json({ error: "Failed to list shares" });
  }
});

router.post("/", async (req, res) => {
  const parsed = CreateShareBody.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: parsed.error.message });

  try {
    let folderPath = parsed.data.path?.trim() || defaultSharePath(parsed.data.name);
    if (isWindowsHost()) {
      folderPath = normalizeWindowsPath(folderPath);
      if (!isValidWindowsPath(folderPath)) {
        return res.status(400).json({ error: "Path must be a Windows folder e.g. C:\\Shares\\Documents" });
      }
    }

    const [share] = await db.insert(sharesTable).values({
      ...parsed.data,
      path: folderPath,
      allowedUsers: parsed.data.allowedUsers ?? [],
      allowedGroups: parsed.data.allowedGroups ?? [],
      enabled: parsed.data.enabled ?? true,
      readOnly: parsed.data.readOnly ?? false,
      guestAccess: parsed.data.guestAccess ?? false,
    }).returning();

    try {
      await applyShareToHost(share);
    } catch (hostErr) {
      await db.delete(sharesTable).where(eq(sharesTable.id, share.id));
      const message = hostErr instanceof Error ? hostErr.message : "Failed to create Windows SMB share";
      return res.status(500).json({ error: message });
    }

    const withUsage = await enrichWithDiskUsage(share);
    res.status(201).json(formatShare(withUsage));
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
    const withUsage = await enrichWithDiskUsage(share);
    res.json(formatShare(withUsage));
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
    const [existing] = await db.select().from(sharesTable).where(eq(sharesTable.id, paramsParsed.data.id));
    if (!existing) return res.status(404).json({ error: "Share not found" });

    const updates = { ...bodyParsed.data };
    if (updates.path && isWindowsHost()) {
      updates.path = normalizeWindowsPath(updates.path);
      if (!isValidWindowsPath(updates.path)) {
        return res.status(400).json({ error: "Path must be a Windows folder e.g. C:\\Shares\\Documents" });
      }
    }

    const [share] = await db
      .update(sharesTable)
      .set(updates)
      .where(eq(sharesTable.id, paramsParsed.data.id))
      .returning();
    if (!share) return res.status(404).json({ error: "Share not found" });

    try {
      await applyShareToHost(share, existing.name);
    } catch (hostErr) {
      await db.update(sharesTable).set(existing).where(eq(sharesTable.id, existing.id));
      const message = hostErr instanceof Error ? hostErr.message : "Failed to update Windows SMB share";
      return res.status(500).json({ error: message });
    }

    const withUsage = await enrichWithDiskUsage(share);
    res.json(formatShare(withUsage));
  } catch (err) {
    req.log.error({ err }, "Failed to update share");
    res.status(500).json({ error: "Failed to update share" });
  }
});

router.delete("/:id", async (req, res) => {
  const parsed = DeleteShareParams.safeParse({ id: Number(req.params.id) });
  if (!parsed.success) return res.status(400).json({ error: "Invalid ID" });

  try {
    const [share] = await db.select().from(sharesTable).where(eq(sharesTable.id, parsed.data.id));
    if (!share) return res.status(404).json({ error: "Share not found" });

    if (shouldApplySmb(share.protocol)) {
      await removeWindowsSmbShare(share.name);
    }

    await db.delete(sharesTable).where(eq(sharesTable.id, parsed.data.id));
    res.status(204).end();
  } catch (err) {
    req.log.error({ err }, "Failed to delete share");
    res.status(500).json({ error: "Failed to delete share" });
  }
});

export default router;
