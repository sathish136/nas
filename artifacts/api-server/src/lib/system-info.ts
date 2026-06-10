import { exec } from "child_process";
import { promisify } from "util";
import os from "os";

const execAsync = promisify(exec);

export interface SystemDisk {
  device: string;
  fsType: string;
  totalBytes: number;
  usedBytes: number;
  freeBytes: number;
  mountPoint: string;
  label: string | null;
}

async function getSystemDisksLinux(): Promise<SystemDisk[]> {
  const { stdout } = await execAsync(
    "df -B1 --output=source,fstype,size,used,avail,target 2>/dev/null | tail -n +2",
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
        label: null,
      };
    })
    .filter((v) => v.totalBytes > 0);
}

async function getSystemDisksWindows(): Promise<SystemDisk[]> {
  const ps = `Get-CimInstance Win32_LogicalDisk | Select-Object DeviceID,FileSystem,@{N='Size';E={[long]$_.Size}},@{N='FreeSpace';E={[long]$_.FreeSpace}},VolumeName | ConvertTo-Json -Compress`;
  const { stdout } = await execAsync(`powershell -NoProfile -Command "${ps}"`);
  const raw = JSON.parse(stdout.trim());
  const disks = Array.isArray(raw) ? raw : [raw];
  return disks
    .filter((d: { Size: number }) => d.Size > 0)
    .map((d: { DeviceID: string; FileSystem: string; Size: number; FreeSpace: number; VolumeName: string }) => ({
      device: d.DeviceID,
      fsType: d.FileSystem || "NTFS",
      totalBytes: d.Size,
      usedBytes: d.Size - d.FreeSpace,
      freeBytes: d.FreeSpace,
      mountPoint: `${d.DeviceID}\\`,
      label: d.VolumeName || null,
    }));
}

export async function getSystemDisks(): Promise<SystemDisk[]> {
  return os.platform() === "win32" ? getSystemDisksWindows() : getSystemDisksLinux();
}

export async function getCpuPercent(): Promise<number> {
  if (os.platform() === "win32") {
    try {
      const ps = `(Get-CimInstance Win32_Processor | Measure-Object -Property LoadPercentage -Average).Average`;
      const { stdout } = await execAsync(`powershell -NoProfile -Command "${ps}"`);
      const val = parseFloat(stdout.trim());
      return Number.isFinite(val) ? Math.round(val * 10) / 10 : 0;
    } catch {
      return 0;
    }
  }
  const [load] = os.loadavg();
  const cpus = os.cpus().length || 1;
  return Math.round(Math.min((load / cpus) * 100, 100) * 10) / 10;
}

export async function getSmbSessionCount(): Promise<number> {
  if (os.platform() !== "win32") return 0;
  try {
    const { stdout } = await execAsync(
      `powershell -NoProfile -Command "(Get-SmbSession -ErrorAction SilentlyContinue | Measure-Object).Count"`,
    );
    return parseInt(stdout.trim(), 10) || 0;
  } catch {
    return 0;
  }
}

export function formatUptime(seconds: number): string {
  const d = Math.floor(seconds / 86400);
  const h = Math.floor((seconds % 86400) / 3600);
  const m = Math.floor((seconds % 3600) / 60);
  const parts: string[] = [];
  if (d > 0) parts.push(`${d} day${d !== 1 ? "s" : ""}`);
  if (h > 0) parts.push(`${h} hour${h !== 1 ? "s" : ""}`);
  if (m > 0 || parts.length === 0) parts.push(`${m} minute${m !== 1 ? "s" : ""}`);
  return parts.join(", ");
}

export function getPrimaryIp(): string {
  for (const addrs of Object.values(os.networkInterfaces())) {
    if (!addrs) continue;
    const ipv4 = addrs.find((a) => (a.family === "IPv4" || a.family === 4) && !a.internal);
    if (ipv4) return ipv4.address;
  }
  return "127.0.0.1";
}

export function getOsDisplayName(): string {
  if (os.platform() === "win32") return `Windows ${os.release()}`;
  return `${os.type()} ${os.release()}`;
}
