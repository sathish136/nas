import { exec } from "child_process";
import { promisify } from "util";
import fs from "fs/promises";
import os from "os";
import path from "path";
import { runSftpBackup } from "./sftp-backup";

const execAsync = promisify(exec);

export interface BackupRunConfig {
  sourcePath: string;
  destinationPath: string;
  protocol: string;
  direction: string;
  remoteHost?: string | null;
  remotePort?: number | null;
  authUsername?: string | null;
  authPassword?: string | null;
}

export interface BackupRunResult {
  durationSec: number;
  bytes: number;
}

function isUncPath(p: string): boolean {
  return p.startsWith("\\\\");
}

function isWindowsPath(p: string): boolean {
  return /^[a-zA-Z]:\\/.test(p) || isUncPath(p);
}

function uncShareRoot(p: string): string | null {
  if (!isUncPath(p)) return null;
  const parts = p.replace(/^\\\\/, "").split("\\").filter(Boolean);
  if (parts.length < 2) return null;
  return `\\\\${parts[0]}\\${parts[1]}`;
}

function buildSmbUnc(host: string, remotePath: string): string {
  const normalized = remotePath.replace(/\//g, "\\").replace(/^\\+/, "");
  return `\\\\${host}\\${normalized}`;
}

async function connectNetworkShare(
  targetPath: string,
  username?: string | null,
  password?: string | null,
): Promise<() => Promise<void>> {
  const share = uncShareRoot(targetPath);
  if (!share || !username || !password) return async () => {};

  const user = username.replace(/"/g, '""');
  const pass = password.replace(/"/g, '""');
  await execAsync(`net use "${share}" "${pass}" /user:"${user}" /persistent:no`);
  return async () => {
    try {
      await execAsync(`net use "${share}" /delete /y`);
    } catch {
      // ignore disconnect errors
    }
  };
}

async function directorySize(dir: string): Promise<number> {
  if (os.platform() === "win32") {
    const escaped = dir.replace(/'/g, "''");
    const ps = `(Get-ChildItem -LiteralPath '${escaped}' -Recurse -File -ErrorAction SilentlyContinue | Measure-Object -Property Length -Sum).Sum`;
    const { stdout } = await execAsync(`powershell -NoProfile -Command "${ps}"`);
    const n = Number(stdout.trim());
    return Number.isFinite(n) ? n : 0;
  }
  const { stdout } = await execAsync(`du -sb "${dir.replace(/"/g, '\\"')}" 2>/dev/null | cut -f1`);
  return parseInt(stdout.trim(), 10) || 0;
}

function robocopyExitOk(code: number | string | undefined): boolean {
  const n = Number(code);
  return Number.isFinite(n) && n >= 0 && n <= 7;
}

async function runRobocopy(sourcePath: string, destinationPath: string): Promise<void> {
  await fs.mkdir(destinationPath, { recursive: true });
  const args = [
    `"${sourcePath}"`,
    `"${destinationPath}"`,
    "/E",
    "/COPY:DAT",
    "/R:2",
    "/W:3",
    "/NP",
    "/BYTES",
    "/NFL",
    "/NDL",
    "/NJH",
    "/NJS",
  ];
  try {
    await execAsync(`robocopy ${args.join(" ")}`, { maxBuffer: 10 * 1024 * 1024 });
  } catch (err: unknown) {
    const code = (err as { code?: number | string }).code;
    if (!robocopyExitOk(code)) {
      throw new Error(`robocopy failed (exit ${code ?? "unknown"})`);
    }
  }
}

async function runSmbBackup(config: BackupRunConfig): Promise<{ sourcePath: string; destinationPath: string }> {
  const host = config.remoteHost;
  if (!host) throw new Error("SMB backup requires remote host");

  let sourcePath = config.sourcePath;
  let destinationPath = config.destinationPath;

  if (config.direction === "pull") {
    sourcePath = isUncPath(config.sourcePath)
      ? config.sourcePath
      : buildSmbUnc(host, config.sourcePath);
    destinationPath = config.destinationPath;
  } else if (config.direction === "push") {
    sourcePath = config.sourcePath;
    destinationPath = isUncPath(config.destinationPath)
      ? config.destinationPath
      : buildSmbUnc(host, config.destinationPath);
  }

  const disconnectors: Array<() => Promise<void>> = [];
  if (isUncPath(sourcePath)) {
    disconnectors.push(await connectNetworkShare(sourcePath, config.authUsername, config.authPassword));
  }
  if (isUncPath(destinationPath)) {
    disconnectors.push(await connectNetworkShare(destinationPath, config.authUsername, config.authPassword));
  }

  try {
    await fs.access(sourcePath);
    await runRobocopy(sourcePath, destinationPath);
  } finally {
    for (const disconnect of disconnectors) {
      await disconnect();
    }
  }

  return { sourcePath, destinationPath };
}

async function runRemoteSftpBackup(config: BackupRunConfig): Promise<string> {
  const host = config.remoteHost;
  if (!host) throw new Error("SSH/SFTP backup requires remote host");
  if (!config.authUsername || !config.authPassword) {
    throw new Error("SSH/SFTP backup requires username and password");
  }

  const port = config.remotePort ?? 22;
  const isPull = config.direction === "pull";

  await runSftpBackup({
    host,
    port,
    username: config.authUsername,
    password: config.authPassword,
    remotePath: isPull ? config.sourcePath : config.destinationPath,
    localPath: isPull ? config.destinationPath : config.sourcePath,
    direction: isPull ? "pull" : "push",
  });

  return isPull ? config.destinationPath : config.sourcePath;
}

export async function runBackupJob(config: BackupRunConfig): Promise<BackupRunResult> {
  const start = Date.now();
  const protocol = config.protocol || "local";
  let sizePath = config.destinationPath;

  if (protocol === "local") {
    try {
      await fs.access(config.sourcePath);
    } catch {
      throw new Error(`Source path not found: ${config.sourcePath}`);
    }
    if (os.platform() === "win32") {
      await runRobocopy(config.sourcePath, config.destinationPath);
    } else {
      await fs.mkdir(config.destinationPath, { recursive: true });
      await execAsync(
        `rsync -a "${config.sourcePath.replace(/"/g, '\\"')}/" "${config.destinationPath.replace(/"/g, '\\"')}/"`,
      );
    }
  } else if (protocol === "smb") {
    const result = await runSmbBackup(config);
    sizePath = result.destinationPath;
  } else if (protocol === "ssh" || protocol === "sftp") {
    sizePath = await runRemoteSftpBackup(config);
    if (!isWindowsPath(sizePath)) {
      sizePath = config.direction === "pull" ? config.destinationPath : config.sourcePath;
    }
  } else {
    throw new Error(`Unsupported backup protocol: ${protocol}`);
  }

  const durationSec = Math.max(1, Math.round((Date.now() - start) / 1000));
  const bytes = await directorySize(sizePath);
  return { durationSec, bytes };
}
