import { Router } from "express";
import { db } from "@workspace/db";
import { appSettingsTable } from "@workspace/db";
import { eq } from "drizzle-orm";
import nodemailer from "nodemailer";

const router = Router();

const DEFAULT_SETTINGS: Record<string, string> = {
  smtp_enabled: "false",
  smtp_host: "",
  smtp_port: "587",
  smtp_username: "",
  smtp_password: "",
  smtp_from_email: "",
  smtp_from_name: "NAS Server",
  smtp_secure: "false",
  notify_enabled: "false",
  notify_on_backup_success: "true",
  notify_on_backup_failure: "true",
  notify_on_disk_full: "true",
  notify_disk_threshold: "90",
  notify_recipients: "",
};

async function getAllSettings(): Promise<Record<string, string>> {
  const rows = await db.select().from(appSettingsTable);
  const map: Record<string, string> = { ...DEFAULT_SETTINGS };
  for (const row of rows) {
    map[row.key] = row.value;
  }
  return map;
}

function toTyped(raw: Record<string, string>) {
  return {
    smtp: {
      enabled: raw.smtp_enabled === "true",
      host: raw.smtp_host,
      port: parseInt(raw.smtp_port) || 587,
      username: raw.smtp_username,
      password: raw.smtp_password ? "••••••••" : "",
      fromEmail: raw.smtp_from_email,
      fromName: raw.smtp_from_name,
      secure: raw.smtp_secure === "true",
    },
    notifications: {
      enabled: raw.notify_enabled === "true",
      onBackupSuccess: raw.notify_on_backup_success === "true",
      onBackupFailure: raw.notify_on_backup_failure === "true",
      onDiskFull: raw.notify_on_disk_full === "true",
      diskThreshold: parseInt(raw.notify_disk_threshold) || 90,
      recipients: raw.notify_recipients,
    },
  };
}

router.get("/", async (req, res) => {
  try {
    const raw = await getAllSettings();
    res.json(toTyped(raw));
  } catch (err) {
    req.log.error({ err }, "Failed to get settings");
    res.status(500).json({ error: "Failed to get settings" });
  }
});

router.patch("/", async (req, res) => {
  const { smtp, notifications } = req.body;

  const updates: Record<string, string> = {};

  if (smtp) {
    if (smtp.enabled !== undefined) updates.smtp_enabled = String(smtp.enabled);
    if (smtp.host !== undefined) updates.smtp_host = smtp.host;
    if (smtp.port !== undefined) updates.smtp_port = String(smtp.port);
    if (smtp.username !== undefined) updates.smtp_username = smtp.username;
    if (smtp.password !== undefined && smtp.password !== "••••••••") updates.smtp_password = smtp.password;
    if (smtp.fromEmail !== undefined) updates.smtp_from_email = smtp.fromEmail;
    if (smtp.fromName !== undefined) updates.smtp_from_name = smtp.fromName;
    if (smtp.secure !== undefined) updates.smtp_secure = String(smtp.secure);
  }

  if (notifications) {
    if (notifications.enabled !== undefined) updates.notify_enabled = String(notifications.enabled);
    if (notifications.onBackupSuccess !== undefined) updates.notify_on_backup_success = String(notifications.onBackupSuccess);
    if (notifications.onBackupFailure !== undefined) updates.notify_on_backup_failure = String(notifications.onBackupFailure);
    if (notifications.onDiskFull !== undefined) updates.notify_on_disk_full = String(notifications.onDiskFull);
    if (notifications.diskThreshold !== undefined) updates.notify_disk_threshold = String(notifications.diskThreshold);
    if (notifications.recipients !== undefined) updates.notify_recipients = notifications.recipients;
  }

  try {
    for (const [key, value] of Object.entries(updates)) {
      await db
        .insert(appSettingsTable)
        .values({ key, value, updatedAt: new Date() })
        .onConflictDoUpdate({ target: appSettingsTable.key, set: { value, updatedAt: new Date() } });
    }
    const raw = await getAllSettings();
    res.json(toTyped(raw));
  } catch (err) {
    req.log.error({ err }, "Failed to update settings");
    res.status(500).json({ error: "Failed to update settings" });
  }
});

router.post("/test-smtp", async (req, res) => {
  try {
    const raw = await getAllSettings();

    if (raw.smtp_host === "") {
      return res.status(400).json({ ok: false, error: "SMTP host not configured" });
    }

    const transporter = nodemailer.createTransport({
      host: raw.smtp_host,
      port: parseInt(raw.smtp_port) || 587,
      secure: raw.smtp_secure === "true",
      auth:
        raw.smtp_username
          ? { user: raw.smtp_username, pass: raw.smtp_password }
          : undefined,
    });

    await transporter.sendMail({
      from: `"${raw.smtp_from_name}" <${raw.smtp_from_email || raw.smtp_username}>`,
      to: raw.notify_recipients || raw.smtp_from_email || raw.smtp_username,
      subject: "NAS Server — SMTP Test",
      text: "Your NAS server SMTP configuration is working correctly.",
      html: "<p>Your NAS server SMTP configuration is working correctly.</p>",
    });

    res.json({ ok: true });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Unknown error";
    req.log.error({ err }, "SMTP test failed");
    res.json({ ok: false, error: message });
  }
});

export default router;
