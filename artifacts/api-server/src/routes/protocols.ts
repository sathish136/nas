import { Router } from "express";
import { db } from "@workspace/db";
import { smbConfigTable, nfsConfigTable, ftpConfigTable } from "@workspace/db";
import { UpdateSmbConfigBody, UpdateNfsConfigBody, UpdateFtpConfigBody } from "@workspace/api-zod";
import { eq } from "drizzle-orm";

const router = Router();

// SMB
router.get("/smb", async (req, res) => {
  try {
    const [config] = await db.select().from(smbConfigTable).limit(1);
    if (!config) return res.status(404).json({ error: "SMB config not found" });
    res.json(config);
  } catch (err) {
    req.log.error({ err }, "Failed to get SMB config");
    res.status(500).json({ error: "Failed to get SMB config" });
  }
});

router.patch("/smb", async (req, res) => {
  const parsed = UpdateSmbConfigBody.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: parsed.error.message });

  try {
    const [existing] = await db.select().from(smbConfigTable).limit(1);
    if (!existing) return res.status(404).json({ error: "SMB config not found" });

    const [config] = await db
      .update(smbConfigTable)
      .set(parsed.data)
      .where(eq(smbConfigTable.id, existing.id))
      .returning();
    res.json(config);
  } catch (err) {
    req.log.error({ err }, "Failed to update SMB config");
    res.status(500).json({ error: "Failed to update SMB config" });
  }
});

// NFS
router.get("/nfs", async (req, res) => {
  try {
    const [config] = await db.select().from(nfsConfigTable).limit(1);
    if (!config) return res.status(404).json({ error: "NFS config not found" });
    res.json(config);
  } catch (err) {
    req.log.error({ err }, "Failed to get NFS config");
    res.status(500).json({ error: "Failed to get NFS config" });
  }
});

router.patch("/nfs", async (req, res) => {
  const parsed = UpdateNfsConfigBody.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: parsed.error.message });

  try {
    const [existing] = await db.select().from(nfsConfigTable).limit(1);
    if (!existing) return res.status(404).json({ error: "NFS config not found" });

    const [config] = await db
      .update(nfsConfigTable)
      .set(parsed.data)
      .where(eq(nfsConfigTable.id, existing.id))
      .returning();
    res.json(config);
  } catch (err) {
    req.log.error({ err }, "Failed to update NFS config");
    res.status(500).json({ error: "Failed to update NFS config" });
  }
});

// FTP
router.get("/ftp", async (req, res) => {
  try {
    const [config] = await db.select().from(ftpConfigTable).limit(1);
    if (!config) return res.status(404).json({ error: "FTP config not found" });
    res.json(config);
  } catch (err) {
    req.log.error({ err }, "Failed to get FTP config");
    res.status(500).json({ error: "Failed to get FTP config" });
  }
});

router.patch("/ftp", async (req, res) => {
  const parsed = UpdateFtpConfigBody.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: parsed.error.message });

  try {
    const [existing] = await db.select().from(ftpConfigTable).limit(1);
    if (!existing) return res.status(404).json({ error: "FTP config not found" });

    const [config] = await db
      .update(ftpConfigTable)
      .set(parsed.data)
      .where(eq(ftpConfigTable.id, existing.id))
      .returning();
    res.json(config);
  } catch (err) {
    req.log.error({ err }, "Failed to update FTP config");
    res.status(500).json({ error: "Failed to update FTP config" });
  }
});

export default router;
