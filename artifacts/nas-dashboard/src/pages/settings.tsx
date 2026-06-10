import { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Badge } from "@/components/ui/badge";
import { useToast } from "@/hooks/use-toast";
import { Mail, Bell, Send, Save, Eye, EyeOff, CheckCircle2, XCircle } from "lucide-react";
import { PageToolbar, DataPanel, PageLoading, SettingRow } from "@/components/wac";

interface SmtpSettings {
  enabled: boolean; host: string; port: number; username: string;
  password: string; fromEmail: string; fromName: string; secure: boolean;
}
interface NotificationSettings {
  enabled: boolean; onBackupSuccess: boolean; onBackupFailure: boolean;
  onDiskFull: boolean; diskThreshold: number; recipients: string;
}
interface SettingsData { smtp: SmtpSettings; notifications: NotificationSettings; }

const defaultSettings: SettingsData = {
  smtp: { enabled: false, host: "", port: 587, username: "", password: "", fromEmail: "", fromName: "NAS Server", secure: false },
  notifications: { enabled: false, onBackupSuccess: true, onBackupFailure: true, onDiskFull: true, diskThreshold: 90, recipients: "" },
};

export default function Settings() {
  const [settings, setSettings] = useState<SettingsData>(defaultSettings);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [testing, setTesting] = useState(false);
  const [testResult, setTestResult] = useState<"success" | "fail" | null>(null);
  const [showPw, setShowPw] = useState(false);
  const { toast } = useToast();

  useEffect(() => {
    fetch("/api/settings", { credentials: "include" })
      .then((r) => r.json())
      .then((data) => setSettings(data))
      .catch(() => toast({ title: "Failed to load settings", variant: "destructive" }))
      .finally(() => setLoading(false));
  }, []);

  const updateSmtp = (patch: Partial<SmtpSettings>) => setSettings((s) => ({ ...s, smtp: { ...s.smtp, ...patch } }));
  const updateNotif = (patch: Partial<NotificationSettings>) => setSettings((s) => ({ ...s, notifications: { ...s.notifications, ...patch } }));

  const handleSave = async () => {
    setSaving(true);
    try {
      const res = await fetch("/api/settings", { method: "PATCH", headers: { "Content-Type": "application/json" }, credentials: "include", body: JSON.stringify(settings) });
      if (!res.ok) throw new Error();
      toast({ title: "Settings saved" });
    } catch {
      toast({ title: "Failed to save settings", variant: "destructive" });
    } finally { setSaving(false); }
  };

  const handleTestSmtp = async () => {
    setTesting(true); setTestResult(null);
    try {
      await fetch("/api/settings", { method: "PATCH", headers: { "Content-Type": "application/json" }, credentials: "include", body: JSON.stringify(settings) });
      const res = await fetch("/api/settings/test-smtp", { method: "POST", credentials: "include" });
      const data = await res.json();
      if (data.ok) { setTestResult("success"); toast({ title: "Test email sent!" }); }
      else { setTestResult("fail"); toast({ title: "SMTP test failed", description: data.error, variant: "destructive" }); }
    } catch {
      setTestResult("fail"); toast({ title: "SMTP test failed", variant: "destructive" });
    } finally { setTesting(false); }
  };

  if (loading) return <PageLoading message="Loading settings…" />;

  return (
    <div className="space-y-4">
      <PageToolbar description="Configure email notifications and system alert preferences.">
        <Button onClick={handleSave} disabled={saving}>
          <Save className="h-4 w-4 mr-2" />
          {saving ? "Saving…" : "Save settings"}
        </Button>
      </PageToolbar>

      {/* SMTP */}
      <DataPanel title="SMTP / Email" icon={Mail}>
        <SettingRow
          label="Enable SMTP"
          description="Configure outgoing email server for sending alerts and notifications."
          control={
            <div className="flex items-center gap-2">
              <Switch checked={settings.smtp.enabled} onCheckedChange={(v) => updateSmtp({ enabled: v })} />
              <Badge variant={settings.smtp.enabled ? "success" : "secondary"} className="text-[10px]">
                {settings.smtp.enabled ? "On" : "Off"}
              </Badge>
            </div>
          }
        />
        <div className={`space-y-4 pt-2 ${!settings.smtp.enabled ? "opacity-50 pointer-events-none" : ""}`}>
          <div className="grid sm:grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <Label>SMTP Host</Label>
              <Input value={settings.smtp.host} onChange={(e) => updateSmtp({ host: e.target.value })} placeholder="smtp.gmail.com" />
            </div>
            <div className="space-y-1.5">
              <Label>Port</Label>
              <Input type="number" value={settings.smtp.port} onChange={(e) => updateSmtp({ port: parseInt(e.target.value) || 587 })} placeholder="587" />
            </div>
            <div className="space-y-1.5">
              <Label>Username</Label>
              <Input type="email" value={settings.smtp.username} onChange={(e) => updateSmtp({ username: e.target.value })} placeholder="you@gmail.com" />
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
                <button type="button" className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground" onClick={() => setShowPw((s) => !s)}>
                  {showPw ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
            </div>
            <div className="space-y-1.5">
              <Label>From name</Label>
              <Input value={settings.smtp.fromName} onChange={(e) => updateSmtp({ fromName: e.target.value })} placeholder="NAS Server" />
            </div>
            <div className="space-y-1.5">
              <Label>From email</Label>
              <Input type="email" value={settings.smtp.fromEmail} onChange={(e) => updateSmtp({ fromEmail: e.target.value })} placeholder="nas@yourdomain.com" />
            </div>
          </div>
          <div className="flex items-center justify-between pt-1">
            <div className="flex items-center gap-2">
              <Switch checked={settings.smtp.secure} onCheckedChange={(v) => updateSmtp({ secure: v })} id="smtp-secure" />
              <Label htmlFor="smtp-secure" className="cursor-pointer text-[13px]">Use SSL/TLS (port 465)</Label>
            </div>
            <div className="flex items-center gap-2">
              {testResult === "success" && <span className="flex items-center gap-1 text-[12px] text-emerald-600"><CheckCircle2 className="h-3.5 w-3.5" />Sent</span>}
              {testResult === "fail" && <span className="flex items-center gap-1 text-[12px] text-red-600"><XCircle className="h-3.5 w-3.5" />Failed</span>}
              <Button variant="outline" size="sm" onClick={handleTestSmtp} disabled={testing || !settings.smtp.host}>
                <Send className="h-3.5 w-3.5 mr-1.5" />
                {testing ? "Sending…" : "Test email"}
              </Button>
            </div>
          </div>
        </div>
      </DataPanel>

      {/* Notifications */}
      <DataPanel title="Notifications" icon={Bell}>
        <SettingRow
          label="Email notifications"
          description="Choose which events trigger email alerts to administrators."
          control={
            <div className="flex items-center gap-2">
              <Switch checked={settings.notifications.enabled} onCheckedChange={(v) => updateNotif({ enabled: v })} />
              <Badge variant={settings.notifications.enabled ? "success" : "secondary"} className="text-[10px]">
                {settings.notifications.enabled ? "On" : "Off"}
              </Badge>
            </div>
          }
        />
        <div className={`space-y-4 pt-2 ${!settings.notifications.enabled ? "opacity-50 pointer-events-none" : ""}`}>
          <div className="rounded-xl border border-border bg-muted/20 divide-y divide-border/50">
            {[
              { label: "Backup completed", desc: "Notify when any backup job finishes successfully.", key: "onBackupSuccess" as const },
              { label: "Backup failed", desc: "Notify when a backup job fails or encounters an error.", key: "onBackupFailure" as const },
              { label: "Disk usage threshold", desc: "Notify when any volume exceeds the usage threshold.", key: "onDiskFull" as const },
            ].map(({ label, desc, key }) => (
              <div key={key} className="flex items-center justify-between px-4 py-3">
                <div>
                  <div className="text-[13px] font-medium text-foreground">{label}</div>
                  <div className="text-[11px] text-muted-foreground">{desc}</div>
                </div>
                <Switch checked={settings.notifications[key]} onCheckedChange={(v) => updateNotif({ [key]: v })} />
              </div>
            ))}
            {settings.notifications.onDiskFull && (
              <div className="flex items-center gap-4 px-4 py-3 bg-muted/20">
                <div className="w-3 border-l-2 border-primary/40 h-4" />
                <Label className="text-[12px] whitespace-nowrap">Alert threshold</Label>
                <Input type="number" min="50" max="99" className="w-24" value={settings.notifications.diskThreshold} onChange={(e) => updateNotif({ diskThreshold: parseInt(e.target.value) || 90 })} />
                <span className="text-[12px] text-muted-foreground">percent full</span>
              </div>
            )}
          </div>
          <div className="space-y-1.5">
            <Label>Recipient email addresses</Label>
            <Input value={settings.notifications.recipients} onChange={(e) => updateNotif({ recipients: e.target.value })} placeholder="admin@company.com, ops@company.com" />
            <p className="text-[11px] text-muted-foreground">Separate multiple addresses with commas.</p>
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
