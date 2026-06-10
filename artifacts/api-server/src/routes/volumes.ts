import { Router } from "express";
import { db } from "@workspace/db";
import { volumesTable } from "@workspace/db";
import { eq } from "drizzle-orm";
import { GetVolumeParams } from "@workspace/api-zod";
import { exec } from "child_process";
import { promisify } from "util";
import os from "os";

const router = Router();
const execAsync = promisify(exec);

function formatVolume(v: typeof volumesTable.$inferSelect) {
  return {
    ...v,
    createdAt: v.createdAt.toISOString(),
  };
}

// ── Real host disk info ────────────────────────────────────────────────────

async function getSystemDisksLinux() {
  const { stdout } = await execAsync(
    "df -B1 --output=source,fstype,size,used,avail,target 2>/dev/null | tail -n +2"
  );
  return stdout
    .trim()
    .split("\n")
    .filter((line) => {
      const parts = line.trim().split(/\s+/);
      const src = parts[0] || "";
      return (
        line.trim() &&
        !src.startsWith("tmpfs") &&
        !src.startsWith("devtmpfs") &&
        !src.startsWith("udev") &&
        !src.startsWith("none") &&
        !src.startsWith("overlay")
      );
    })
    .map((line) => {
      const parts = line.trim().split(/\s+/);
      return {
        device: parts[0],
        fsType: parts[1],
        totalBytes: parseInt(parts[2]) || 0,
        usedBytes: parseInt(parts[3]) || 0,
        freeBytes: parseInt(parts[4]) || 0,
        mountPoint: parts[5] || "/",
        label: null as string | null,
      };
    })
    .filter((v) => v.totalBytes > 0);
}

async function getSystemDisksWindows() {
  const ps = `Get-CimInstance Win32_LogicalDisk | Select-Object DeviceID,FileSystem,@{N='Size';E={[long]$_.Size}},@{N='FreeSpace';E={[long]$_.FreeSpace}},VolumeName | ConvertTo-Json -Compress`;
  const { stdout } = await execAsync(`powershell -NoProfile -Command "${ps}"`);
  const raw = JSON.parse(stdout.trim());
  const disks = Array.isArray(raw) ? raw : [raw];
  return disks
    .filter((d) => d.Size > 0)
    .map((d) => ({
      device: d.DeviceID as string,
      fsType: (d.FileSystem as string) || "NTFS",
      totalBytes: d.Size as number,
      usedBytes: (d.Size - d.FreeSpace) as number,
      freeBytes: d.FreeSpace as number,
      mountPoint: `${d.DeviceID}\\`,
      label: (d.VolumeName as string) || null,
    }));
}

router.get("/system", async (req, res) => {
  try {
    const isWindows = os.platform() === "win32";
    const disks = isWindows ? await getSystemDisksWindows() : await getSystemDisksLinux();
    res.json(disks);
  } catch (err) {
    req.log.error({ err }, "Failed to get system volumes");
    res.status(500).json({ error: "Failed to read system disk info" });
  }
});

// ── CRUD ───────────────────────────────────────────────────────────────────

router.get("/", async (req, res) => {
  try {
    const volumes = await db.select().from(volumesTable).orderBy(volumesTable.id);
    res.json(volumes.map(formatVolume));
  } catch (err) {
    req.log.error({ err }, "Failed to list volumes");
    res.status(500).json({ error: "Failed to list volumes" });
  }
});

router.get("/:id", async (req, res) => {
  const parsed = GetVolumeParams.safeParse({ id: Number(req.params.id) });
  if (!parsed.success) return res.status(400).json({ error: "Invalid ID" });

  try {
    const [volume] = await db.select().from(volumesTable).where(eq(volumesTable.id, parsed.data.id));
    if (!volume) return res.status(404).json({ error: "Volume not found" });
    res.json(formatVolume(volume));
  } catch (err) {
    req.log.error({ err }, "Failed to get volume");
    res.status(500).json({ error: "Failed to get volume" });
  }
});

export default router;
