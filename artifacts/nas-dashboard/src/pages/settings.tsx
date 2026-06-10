import { useState, useEffect } from "react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Badge } from "@/components/ui/badge";
import { useToast } from "@/hooks/use-toast";
import { Settings2, Mail, Bell, Send, Save, Eye, EyeOff } from "lucide-react";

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
    return (
      <div className="flex items-center justify-center py-20 text-muted-foreground">
        Loading settings…
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Settings</h1>
          <p className="text-muted-foreground text-sm mt-1">Configure SMTP, notifications, and system preferences.</p>
        </div>
        <Button onClick={handleSave} disabled={saving}>
          <Save className="h-4 w-4 mr-2" />
          {saving ? "Saving…" : "Save Changes"}
        </Button>
      </div>

      {/* ── SMTP / Email ── */}
      <Card>
        <CardHeader className="pb-4">
          <div className="flex items-center gap-2">
            <Mail className="h-5 w-5 text-primary" />
            <CardTitle>SMTP / Email</CardTitle>
          </div>
          <CardDescription>Configure outgoing email for alerts and notifications.</CardDescription>
        </CardHeader>
        <CardContent className="space-y-5">
          <div className="flex items-center gap-3">
            <Switch
              checked={settings.smtp.enabled}
              onCheckedChange={(v) => updateSmtp({ enabled: v })}
              id="smtp-enabled"
            />
            <Label htmlFor="smtp-enabled" className="cursor-pointer">
              Enable SMTP
            </Label>
            <Badge variant={settings.smtp.enabled ? "default" : "secondary"}>
              {settings.smtp.enabled ? "On" : "Off"}
            </Badge>
          </div>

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
        </CardContent>
      </Card>

      {/* ── Notifications ── */}
      <Card>
        <CardHeader className="pb-4">
          <div className="flex items-center gap-2">
            <Bell className="h-5 w-5 text-primary" />
            <CardTitle>Notifications</CardTitle>
          </div>
          <CardDescription>Choose which events trigger email alerts.</CardDescription>
        </CardHeader>
        <CardContent className="space-y-5">
          <div className="flex items-center gap-3">
            <Switch
              checked={settings.notifications.enabled}
              onCheckedChange={(v) => updateNotif({ enabled: v })}
              id="notify-enabled"
            />
            <Label htmlFor="notify-enabled" className="cursor-pointer">
              Enable Email Notifications
            </Label>
            <Badge variant={settings.notifications.enabled ? "default" : "secondary"}>
              {settings.notifications.enabled ? "On" : "Off"}
            </Badge>
          </div>

          <div className={`space-y-4 ${!settings.notifications.enabled ? "opacity-50 pointer-events-none" : ""}`}>
            {/* Event toggles */}
            <div className="rounded-lg border bg-card p-4 space-y-3">
              <p className="text-sm font-medium text-muted-foreground uppercase tracking-wider">Trigger Events</p>

              <div className="flex items-center justify-between">
                <Label htmlFor="notify-backup-success" className="cursor-pointer">Backup job completed successfully</Label>
                <Switch
                  id="notify-backup-success"
                  checked={settings.notifications.onBackupSuccess}
                  onCheckedChange={(v) => updateNotif({ onBackupSuccess: v })}
                />
              </div>

              <div className="flex items-center justify-between">
                <Label htmlFor="notify-backup-fail" className="cursor-pointer">Backup job failed</Label>
                <Switch
                  id="notify-backup-fail"
                  checked={settings.notifications.onBackupFailure}
                  onCheckedChange={(v) => updateNotif({ onBackupFailure: v })}
                />
              </div>

              <div className="flex items-center justify-between">
                <div>
                  <Label htmlFor="notify-disk-full" className="cursor-pointer">Disk usage exceeds threshold</Label>
                  <p className="text-xs text-muted-foreground">Alert when any volume is above the threshold %</p>
                </div>
                <Switch
                  id="notify-disk-full"
                  checked={settings.notifications.onDiskFull}
                  onCheckedChange={(v) => updateNotif({ onDiskFull: v })}
                />
              </div>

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
        </CardContent>
      </Card>

      {/* Save footer */}
      <div className="flex justify-end pt-2 pb-4">
        <Button onClick={handleSave} disabled={saving} size="lg">
          <Save className="h-4 w-4 mr-2" />
          {saving ? "Saving…" : "Save All Settings"}
        </Button>
      </div>
    </div>
  );
}
