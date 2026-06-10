import { exec } from "child_process";
import { promisify } from "util";
import fs from "fs/promises";
import os from "os";
import path from "path";
import { randomBytes } from "crypto";

const execAsync = promisify(exec);

const DEFAULT_SHARES_ROOT = process.env.NAS_SHARES_ROOT ?? "C:\\Shares";

export function isWindowsHost(): boolean {
  return os.platform() === "win32";
}

export function defaultSharePath(shareName: string): string {
  const safe = shareName.replace(/[<>:"/\\|?*]/g, "").trim() || "share";
  return path.win32.join(DEFAULT_SHARES_ROOT, safe);
}

export function toUncPath(shareName: string): string {
  return `\\\\${os.hostname()}\\${shareName}`;
}

export function normalizeWindowsPath(p: string): string {
  return path.win32.normalize(p.trim());
}

export function isValidWindowsPath(p: string): boolean {
  return /^[a-zA-Z]:\\/.test(normalizeWindowsPath(p));
}

async function runPs(script: string): Promise<string> {
  const scriptFile = path.join(os.tmpdir(), `nas-${randomBytes(8).toString("hex")}.ps1`);
  try {
    await fs.writeFile(scriptFile, script, "utf8");
    const { stdout } = await execAsync(
      `powershell -NoProfile -ExecutionPolicy Bypass -File "${scriptFile}"`,
      { maxBuffer: 10 * 1024 * 1024 },
    );
    return stdout.trim();
  } catch (err: unknown) {
    const e = err as { stderr?: string; stdout?: string; message?: string };
    const detail = (e.stderr || e.stdout || e.message || "PowerShell command failed").trim();
    throw new Error(detail);
  } finally {
    await fs.unlink(scriptFile).catch(() => {});
  }
}

function psQuote(value: string): string {
  return value.replace(/'/g, "''");
}

/** PowerShell accepts forward slashes; avoids \\ escaping through -Command. */
function psPath(folderPath: string): string {
  return normalizeWindowsPath(folderPath).replace(/\\/g, "/");
}

export async function ensureShareDirectory(folderPath: string): Promise<void> {
  const normalized = normalizeWindowsPath(folderPath);
  await runPs(
    `New-Item -ItemType Directory -Force -Path '${psQuote(psPath(normalized))}' | Out-Null`,
  );
  await fs.access(normalized);
}

export interface SmbShareConfig {
  name: string;
  path: string;
  enabled: boolean;
  readOnly: boolean;
  guestAccess: boolean;
  description?: string | null;
  allowedUsers: string[];
}

export async function applyWindowsSmbShare(config: SmbShareConfig): Promise<void> {
  if (!isWindowsHost()) return;

  const shareName = psQuote(config.name.trim());
  const folderPath = psQuote(psPath(config.path));
  const desc = psQuote(config.description ?? "");
  const accessRight = config.readOnly ? "Read" : "Full";
  const users = config.allowedUsers.filter(Boolean);

  const lines = [
    `$ErrorActionPreference = 'Stop'`,
    `Remove-SmbShare -Name '${shareName}' -Force -ErrorAction SilentlyContinue`,
  ];

  if (!config.enabled) {
    await runPs(lines.join("\n"));
    return;
  }

  lines.push(`New-Item -ItemType Directory -Force -Path '${folderPath}' | Out-Null`);

  if (config.guestAccess) {
    lines.push(
      `New-SmbShare -Name '${shareName}' -Path '${folderPath}' -Description '${desc}' -GuestAccess`,
    );
  } else if (users.length > 0) {
    lines.push(`New-SmbShare -Name '${shareName}' -Path '${folderPath}' -Description '${desc}'`);
    lines.push(
      `Revoke-SmbShareAccess -Name '${shareName}' -AccountName 'Everyone' -Force -ErrorAction SilentlyContinue`,
    );
    for (const user of users) {
      lines.push(
        `Grant-SmbShareAccess -Name '${shareName}' -AccountName '${psQuote(user)}' -AccessRight ${accessRight} -Force`,
      );
    }
  } else {
    const flag = config.readOnly ? "-ReadAccess 'Everyone'" : "-FullAccess 'Everyone'";
    lines.push(
      `New-SmbShare -Name '${shareName}' -Path '${folderPath}' -Description '${desc}' ${flag}`,
    );
  }

  await runPs(lines.join("\n"));
  await fs.access(config.path);
}

export async function removeWindowsSmbShare(name: string): Promise<void> {
  if (!isWindowsHost()) return;
  await runPs(
    `Remove-SmbShare -Name '${psQuote(name.trim())}' -Force -ErrorAction SilentlyContinue`,
  );
}

export async function getFolderUsedBytes(folderPath: string): Promise<number> {
  if (!isWindowsHost()) return 0;
  try {
    await fs.access(folderPath);
    const out = await runPs(
      `(Get-ChildItem -LiteralPath '${psQuote(psPath(folderPath))}' -Recurse -File -ErrorAction SilentlyContinue | Measure-Object -Property Length -Sum).Sum`,
    );
    const n = Number(out);
    return Number.isFinite(n) ? n : 0;
  } catch {
    return 0;
  }
}

export async function listWindowsSmbShares(): Promise<Array<{ name: string; path: string }>> {
  if (!isWindowsHost()) return [];
  const out = await runPs(
    `Get-SmbShare | Where-Object { $_.Name -notmatch '^IPC\$' -and $_.Special -eq $false } | Select-Object Name, Path | ConvertTo-Json -Compress`,
  );
  if (!out) return [];
  const raw = JSON.parse(out);
  const rows = Array.isArray(raw) ? raw : [raw];
  return rows.map((r: { Name: string; Path: string }) => ({ name: r.Name, path: r.Path }));
}
