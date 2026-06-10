import { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Badge } from "@/components/ui/badge";
import { useToast } from "@/hooks/use-toast";
import { Mail, Bell, Send, Save, Eye, EyeOff } from "lucide-react";
import { PageToolbar, DataPanel, PageLoading, SettingRow } from "@/components/wac";

interface SmtpSettings {
  enabled: boolean;
  host: string;
  port: number;
  username: string;
  password: string;
  fromEmail: string;
  fromName: string;
  secure: boolean;
}

interface NotificationSettings {
  enabled: boolean;
  onBackupSuccess: boolean;
  onBackupFailure: boolean;
  onDiskFull: boolean;
  diskThreshold: number;
  recipients: string;
}

interface SettingsData {
  smtp: SmtpSettings;
  notifications: NotificationSettings;
}

const defaultSettings: SettingsData = {
  smtp: {
    enabled: false,
    host: "",
    port: 587,
    username: "",
    password: "",
    fromEmail: "",
    fromName: "NAS Server",
    secure: false,
  },
  notifications: {
    enabled: false,
    onBackupSuccess: true,
    onBackupFailure: true,
    onDiskFull: true,
    diskThreshold: 90,
    recipients: "",
  },
};

export default function Settings() {
  const [settings, setSettings] = useState<SettingsData>(defaultSettings);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [testing, setTesting] = useState(false);
  const [showPw, setShowPw] = useState(false);
  const { toast } = useToast();

  useEffect(() => {
    fetch("/api/settings", { credentials: "include" })
      .then((r) => r.json())
      .then((data) => setSettings(data))
      .catch(() => toast({ title: "Failed to load settings", variant: "destructive" }))
      .finally(() => setLoading(false));
  }, []);

  const updateSmtp = (patch: Partial<SmtpSettings>) =>
    setSettings((s) => ({ ...s, smtp: { ...s.smtp, ...patch } }));

  const updateNotif = (patch: Partial<NotificationSettings>) =>
    setSettings((s) => ({ ...s, notifications: { ...s.notifications, ...patch } }));

  const handleSave = async () => {
    setSaving(true);
    try {
      const res = await fetch("/api/settings", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify(settings),
      });
      if (!res.ok) throw new Error();
      toast({ title: "Settings saved" });
    } catch {
      toast({ title: "Failed to save settings", variant: "destructive" });
    } finally {
      setSaving(false);
    }
  };

  const handleTestSmtp = async () => {
    setTesting(true);
    try {
      // Save current settings first
      await fetch("/api/settings", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify(settings),
      });
      const res = await fetch("/api/settings/test-smtp", {
        method: "POST",
        credentials: "include",
      });
      const data = await res.json();
      if (data.ok) {
        toast({ title: "Test email sent successfully!" });
      } else {
        toast({ title: "SMTP test failed", description: data.error, variant: "destructive" });
      }
    } catch {
      toast({ title: "SMTP test failed", variant: "destructive" });
    } finally {
      setTesting(false);
    }
  };

  if (loading) {
    return <PageLoading message="Loading settings…" />;
  }

  return (
    <div className="space-y-4">
      <PageToolbar description="Configure email notifications and alert preferences.">
        <Button onClick={handleSave} disabled={saving}>
          <Save className="h-4 w-4 mr-2" />
          {saving ? "Saving…" : "Save"}
        </Button>
      </PageToolbar>

      <DataPanel title="SMTP / Email" icon={Mail}>
          <SettingRow
            label="Enable SMTP"
            description="Configure outgoing email for alerts and notifications."
            control={
              <div className="flex items-center gap-2">
                <Switch
                  checked={settings.smtp.enabled}
                  onCheckedChange={(v) => updateSmtp({ enabled: v })}
                  id="smtp-enabled"
                />
                <Badge variant={settings.smtp.enabled ? "success" : "secondary"}>
                  {settings.smtp.enabled ? "On" : "Off"}
                </Badge>
              </div>
            }
          />
          <div className="space-y-5 pt-2">

          <div className={`space-y-4 ${!settings.smtp.enabled ? "opacity-50 pointer-events-none" : ""}`}>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <Label>SMTP Host</Label>
                <Input
                  value={settings.smtp.host}
                  onChange={(e) => updateSmtp({ host: e.target.value })}
                  placeholder="smtp.gmail.com"
                />
              </div>
              <div className="space-y-1.5">
                <Label>Port</Label>
                <Input
                  type="number"
                  value={settings.smtp.port}
                  onChange={(e) => updateSmtp({ port: parseInt(e.target.value) || 587 })}
                  placeholder="587"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <Label>Username</Label>
                <Input
                  type="email"
                  value={settings.smtp.username}
                  onChange={(e) => updateSmtp({ username: e.target.value })}
                  placeholder="you@gmail.com"
                />
              </div>
              <div className="space-y-1.5">
                <Label>Password / App Password</Label>
                <div className="relative">
                  <Input
                    type={showPw ? "text" : "password"}
                    value={settings.smtp.password}
                    onChange={(e) => updateSmtp({ password: e.target.value })}
                    placeholder="••••••••"
                    className="pr-10"
                  />
                  <button
                    type="button"
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
                    onClick={() => setShowPw((s) => !s)}
                  >
                    {showPw ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  </button>
                </div>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <Label>From Name</Label>
                <Input
                  value={settings.smtp.fromName}
                  onChange={(e) => updateSmtp({ fromName: e.target.value })}
                  placeholder="NAS Server"
                />
              </div>
              <div className="space-y-1.5">
                <Label>From Email</Label>
                <Input
                  type="email"
                  value={settings.smtp.fromEmail}
                  onChange={(e) => updateSmtp({ fromEmail: e.target.value })}
                  placeholder="nas@yourdomain.com"
                />
              </div>
            </div>

            <div className="flex items-center justify-between pt-1">
              <div className="flex items-center gap-2">
                <Switch
                  checked={settings.smtp.secure}
                  onCheckedChange={(v) => updateSmtp({ secure: v })}
                  id="smtp-secure"
                />
                <Label htmlFor="smtp-secure" className="cursor-pointer">
                  Use SSL/TLS (port 465)
                </Label>
              </div>
              <Button variant="outline" size="sm" onClick={handleTestSmtp} disabled={testing || !settings.smtp.host}>
                <Send className="h-3.5 w-3.5 mr-1.5" />
                {testing ? "Sending…" : "Send Test Email"}
              </Button>
            </div>
          </div>
          </div>
      </DataPanel>

      <DataPanel title="Notifications" icon={Bell}>
          <SettingRow
            label="Email notifications"
            description="Choose which events trigger email alerts."
            control={
              <div className="flex items-center gap-2">
                <Switch
                  checked={settings.notifications.enabled}
                  onCheckedChange={(v) => updateNotif({ enabled: v })}
                  id="notify-enabled"
                />
                <Badge variant={settings.notifications.enabled ? "success" : "secondary"}>
                  {settings.notifications.enabled ? "On" : "Off"}
                </Badge>
              </div>
            }
          />
          <div className="space-y-5 pt-2">

          <div className={`space-y-4 ${!settings.notifications.enabled ? "opacity-50 pointer-events-none" : ""}`}>
            {/* Event toggles */}
            <div className="rounded-xl border bg-muted/30 p-4 space-y-1">
              <SettingRow
                label="Backup completed"
                control={
                  <Switch
                    id="notify-backup-success"
                    checked={settings.notifications.onBackupSuccess}
                    onCheckedChange={(v) => updateNotif({ onBackupSuccess: v })}
                  />
                }
              />
              <SettingRow
                label="Backup failed"
                control={
                  <Switch
                    id="notify-backup-fail"
                    checked={settings.notifications.onBackupFailure}
                    onCheckedChange={(v) => updateNotif({ onBackupFailure: v })}
                  />
                }
              />
              <SettingRow
                label="Disk usage threshold"
                description="Alert when any volume exceeds the threshold %"
                control={
                  <Switch
                    id="notify-disk-full"
                    checked={settings.notifications.onDiskFull}
                    onCheckedChange={(v) => updateNotif({ onDiskFull: v })}
                  />
                }
              />

              {settings.notifications.onDiskFull && (
                <div className="flex items-center gap-3 pl-4 border-l-2 border-primary/30">
                  <Label className="whitespace-nowrap text-sm">Threshold %</Label>
                  <Input
                    type="number"
                    min="50"
                    max="99"
                    className="w-24"
                    value={settings.notifications.diskThreshold}
                    onChange={(e) => updateNotif({ diskThreshold: parseInt(e.target.value) || 90 })}
                  />
                  <span className="text-sm text-muted-foreground">percent</span>
                </div>
              )}
            </div>

            {/* Recipients */}
            <div className="space-y-1.5">
              <Label>Recipient Email Addresses</Label>
              <Input
                value={settings.notifications.recipients}
                onChange={(e) => updateNotif({ recipients: e.target.value })}
                placeholder="admin@company.com, ops@company.com"
              />
              <p className="text-xs text-muted-foreground">Separate multiple addresses with commas.</p>
            </div>
          </div>
          </div>
      </DataPanel>

      <div className="flex justify-end">
        <Button onClick={handleSave} disabled={saving} size="lg">
          <Save className="h-4 w-4 mr-2" />
          {saving ? "Saving…" : "Save all settings"}
        </Button>
      </div>
    </div>
  );
}
