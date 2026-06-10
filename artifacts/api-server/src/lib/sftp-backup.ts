import { Client, type SFTPWrapper } from "ssh2";
import fs from "fs/promises";
import path from "path";
import { createReadStream } from "fs";

export interface SftpBackupConfig {
  host: string;
  port: number;
  username: string;
  password: string;
  remotePath: string;
  localPath: string;
  direction: "pull" | "push";
}

function connectSftp(config: SftpBackupConfig): Promise<{ sftp: SFTPWrapper; end: () => void }> {
  return new Promise((resolve, reject) => {
    const conn = new Client();
    conn
      .on("ready", () => {
        conn.sftp((err, sftp) => {
          if (err) {
            conn.end();
            reject(err);
            return;
          }
          resolve({ sftp, end: () => conn.end() });
        });
      })
      .on("error", reject)
      .connect({
        host: config.host,
        port: config.port,
        username: config.username,
        password: config.password,
        readyTimeout: 30_000,
      });
  });
}

type SftpDirEntry = {
  filename: string;
  attrs: { isDirectory: () => boolean; isFile: () => boolean };
};

async function downloadDir(sftp: SFTPWrapper, remoteDir: string, localDir: string): Promise<void> {
  await fs.mkdir(localDir, { recursive: true });
  const entries = await new Promise<SftpDirEntry[]>((resolve, reject) => {
    sftp.readdir(remoteDir, (err, list) => {
      if (err) reject(err);
      else resolve((list ?? []) as SftpDirEntry[]);
    });
  });

  for (const entry of entries) {
    if (entry.filename === "." || entry.filename === "..") continue;
    const remotePath = `${remoteDir.replace(/\/$/, "")}/${entry.filename}`;
    const localPath = path.join(localDir, entry.filename);

    if (entry.attrs.isDirectory()) {
      await downloadDir(sftp, remotePath, localPath);
    } else if (entry.attrs.isFile()) {
      await new Promise<void>((resolve, reject) => {
        sftp.fastGet(remotePath, localPath, (err) => (err ? reject(err) : resolve()));
      });
    }
  }
}

async function uploadDir(sftp: SFTPWrapper, localDir: string, remoteDir: string): Promise<void> {
  await new Promise<void>((resolve, reject) => {
    sftp.mkdir(remoteDir, () => resolve());
  });

  const entries = await fs.readdir(localDir, { withFileTypes: true });
  for (const entry of entries) {
    const localPath = path.join(localDir, entry.name);
    const remotePath = `${remoteDir.replace(/\/$/, "")}/${entry.name}`;

    if (entry.isDirectory()) {
      await uploadDir(sftp, localPath, remotePath);
    } else if (entry.isFile()) {
      await new Promise<void>((resolve, reject) => {
        const stream = createReadStream(localPath);
        const writeStream = sftp.createWriteStream(remotePath);
        stream.pipe(writeStream);
        writeStream.on("close", () => resolve());
        writeStream.on("error", reject);
        stream.on("error", reject);
      });
    }
  }
}

export async function runSftpBackup(config: SftpBackupConfig): Promise<void> {
  const { sftp, end } = await connectSftp(config);
  try {
    if (config.direction === "pull") {
      await downloadDir(sftp, config.remotePath, config.localPath);
    } else {
      await uploadDir(sftp, config.localPath, config.remotePath);
    }
  } finally {
    end();
  }
}
