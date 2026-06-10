import { Router } from "express";
import { db } from "@workspace/db";
import { proxmoxNodesTable, proxmoxBackupsTable } from "@workspace/db";
import { eq } from "drizzle-orm";
import https from "https";

const router = Router();

// ── Proxmox API helper ─────────────────────────────────────────────────────

interface ProxmoxNodeConfig {
  host: string;
  port: number;
  username: string;
  tokenId: string;
  tokenSecret: string;
  verifySSL: boolean;
}

function proxmoxFetch(cfg: ProxmoxNodeConfig, path: string): Promise<unknown> {
  return new Promise((resolve, reject) => {
    const agent = new https.Agent({ rejectUnauthorized: cfg.verifySSL });
    const url = `https://${cfg.host}:${cfg.port}/api2/json${path}`;
    const req = https.get(
      url,
      {
        agent,
        headers: {
          Authorization: `PVEAPIToken=${cfg.username}!${cfg.tokenId}=${cfg.tokenSecret}`,
        },
      },
      (res) => {
        let body = "";
        res.on("data", (d) => (body += d));
        res.on("end", () => {
          try {
            const parsed = JSON.parse(body);
            resolve(parsed?.data ?? parsed);
          } catch {
            reject(new Error(`Invalid JSON from Proxmox: ${body.slice(0, 200)}`));
          }
        });
      }
    );
    req.on("error", reject);
    req.setTimeout(10000, () => {
      req.destroy(new Error("Proxmox API request timed out"));
    });
  });
}

function parseVolid(volid: string): { vmId: number; vmType: "qemu" | "lxc" } | null {
  const match = volid.match(/vzdump-(qemu|lxc)-(\d+)-/);
  if (!match) return null;
  return { vmType: match[1] as "qemu" | "lxc", vmId: parseInt(match[2]) };
}

// ── List nodes ─────────────────────────────────────────────────────────────

router.get("/nodes", async (req, res) => {
  try {
    const nodes = await db.select().from(proxmoxNodesTable).orderBy(proxmoxNodesTable.id);
    res.json(
      nodes.map((n) => ({
        ...n,
        tokenSecret: "••••••••",
        lastSyncAt: n.lastSyncAt?.toISOString() ?? null,
        createdAt: n.createdAt.toISOString(),
      }))
    );
  } catch (err) {
    req.log.error({ err }, "Failed to list Proxmox nodes");
    res.status(500).json({ error: "Failed to list Proxmox nodes" });
  }
});

// ── Create node ────────────────────────────────────────────────────────────

router.post("/nodes", async (req, res) => {
  const { name, host, port = 8006, username, tokenId, tokenSecret, enabled = true, verifySSL = false } = req.body;
  if (!name || !host || !username || !tokenId || !tokenSecret) {
    return res.status(400).json({ error: "name, host, username, tokenId, tokenSecret are required" });
  }
  try {
    const [node] = await db
      .insert(proxmoxNodesTable)
      .values({ name, host, port, username, tokenId, tokenSecret, enabled, verifySSL })
      .returning();
    res.status(201).json({
      ...node,
      tokenSecret: "••••••••",
      lastSyncAt: null,
      createdAt: node.createdAt.toISOString(),
    });
  } catch (err) {
    req.log.error({ err }, "Failed to create Proxmox node");
    res.status(500).json({ error: "Failed to create Proxmox node" });
  }
});

// ── Update node ────────────────────────────────────────────────────────────

router.patch("/nodes/:id", async (req, res) => {
  const id = parseInt(req.params.id);
  if (isNaN(id)) return res.status(400).json({ error: "Invalid ID" });

  const { name, host, port, username, tokenId, tokenSecret, enabled, verifySSL } = req.body;
  const updates: Record<string, unknown> = {};
  if (name !== undefined) updates.name = name;
  if (host !== undefined) updates.host = host;
  if (port !== undefined) updates.port = port;
  if (username !== undefined) updates.username = username;
  if (tokenId !== undefined) updates.tokenId = tokenId;
  if (tokenSecret !== undefined) updates.tokenSecret = tokenSecret;
  if (enabled !== undefined) updates.enabled = enabled;
  if (verifySSL !== undefined) updates.verifySSL = verifySSL;

  try {
    const [node] = await db.update(proxmoxNodesTable).set(updates).where(eq(proxmoxNodesTable.id, id)).returning();
    if (!node) return res.status(404).json({ error: "Node not found" });
    res.json({
      ...node,
      tokenSecret: "••••••••",
      lastSyncAt: node.lastSyncAt?.toISOString() ?? null,
      createdAt: node.createdAt.toISOString(),
    });
  } catch (err) {
    req.log.error({ err }, "Failed to update Proxmox node");
    res.status(500).json({ error: "Failed to update Proxmox node" });
  }
});

// ── Delete node ────────────────────────────────────────────────────────────

router.delete("/nodes/:id", async (req, res) => {
  const id = parseInt(req.params.id);
  if (isNaN(id)) return res.status(400).json({ error: "Invalid ID" });
  try {
    await db.delete(proxmoxBackupsTable).where(eq(proxmoxBackupsTable.nodeId, id));
    await db.delete(proxmoxNodesTable).where(eq(proxmoxNodesTable.id, id));
    res.status(204).end();
  } catch (err) {
    req.log.error({ err }, "Failed to delete Proxmox node");
    res.status(500).json({ error: "Failed to delete Proxmox node" });
  }
});

// ── Sync node backups ──────────────────────────────────────────────────────

router.post("/nodes/:id/sync", async (req, res) => {
  const id = parseInt(req.params.id);
  if (isNaN(id)) return res.status(400).json({ error: "Invalid ID" });

  try {
    const [nodeRow] = await db.select().from(proxmoxNodesTable).where(eq(proxmoxNodesTable.id, id));
    if (!nodeRow) return res.status(404).json({ error: "Node not found" });

    const cfg: ProxmoxNodeConfig = {
      host: nodeRow.host,
      port: nodeRow.port,
      username: nodeRow.username,
      tokenId: nodeRow.tokenId,
      tokenSecret: nodeRow.tokenSecret,
      verifySSL: nodeRow.verifySSL,
    };

    // Fetch cluster nodes
    const clusterNodes = (await proxmoxFetch(cfg, "/nodes")) as Array<{ node: string }>;
    if (!Array.isArray(clusterNodes)) throw new Error("Unexpected response from /nodes");

    // Fetch VM/CT names for display
    let vmNames: Record<string, string> = {};
    try {
      const resources = (await proxmoxFetch(cfg, "/cluster/resources?type=vm")) as Array<{
        vmid: number; name: string;
      }>;
      if (Array.isArray(resources)) {
        for (const r of resources) {
          vmNames[String(r.vmid)] = r.name;
        }
      }
    } catch {}

    const backupsToInsert: {
      nodeId: number;
      vmId: number;
      vmName: string;
      vmType: "qemu" | "lxc";
      volid: string;
      storage: string;
      size: number;
      backupAt: Date;
      notes: string | null;
    }[] = [];

    for (const clusterNode of clusterNodes) {
      let storages: Array<{ storage: string; content: string }> = [];
      try {
        storages = (await proxmoxFetch(cfg, `/nodes/${clusterNode.node}/storage`)) as typeof storages;
      } catch {
        continue;
      }

      const backupStorages = storages.filter((s) => s.content?.includes("backup"));

      for (const s of backupStorages) {
        let contents: Array<{
          volid: string; size: number; ctime: number; notes?: string;
        }> = [];
        try {
          contents = (await proxmoxFetch(
            cfg,
            `/nodes/${clusterNode.node}/storage/${s.storage}/content?content=backup`
          )) as typeof contents;
        } catch {
          continue;
        }

        if (!Array.isArray(contents)) continue;

        for (const item of contents) {
          const parsed = parseVolid(item.volid);
          if (!parsed) continue;
          backupsToInsert.push({
            nodeId: id,
            vmId: parsed.vmId,
            vmName: vmNames[String(parsed.vmId)] || `VM ${parsed.vmId}`,
            vmType: parsed.vmType,
            volid: item.volid,
            storage: s.storage,
            size: item.size ?? 0,
            backupAt: new Date(item.ctime * 1000),
            notes: item.notes ?? null,
          });
        }
      }
    }

    // Upsert backups (insert, skip conflicts on volid)
    let added = 0;
    for (const b of backupsToInsert) {
      try {
        await db
          .insert(proxmoxBackupsTable)
          .values(b)
          .onConflictDoNothing();
        added++;
      } catch {}
    }

    // Update lastSyncAt
    await db
      .update(proxmoxNodesTable)
      .set({ lastSyncAt: new Date() })
      .where(eq(proxmoxNodesTable.id, id));

    res.json({ added, total: backupsToInsert.length, error: null });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Unknown error";
    req.log.error({ err }, "Failed to sync Proxmox node");
    res.json({ added: 0, total: 0, error: message });
  }
});

// ── List backups for a node ────────────────────────────────────────────────

router.get("/nodes/:id/backups", async (req, res) => {
  const id = parseInt(req.params.id);
  if (isNaN(id)) return res.status(400).json({ error: "Invalid ID" });
  try {
    const backups = await db
      .select()
      .from(proxmoxBackupsTable)
      .where(eq(proxmoxBackupsTable.nodeId, id))
      .orderBy(proxmoxBackupsTable.backupAt);
    res.json(backups.map((b) => ({ ...b, backupAt: b.backupAt.toISOString() })));
  } catch (err) {
    req.log.error({ err }, "Failed to list Proxmox backups");
    res.status(500).json({ error: "Failed to list backups" });
  }
});

export default router;
