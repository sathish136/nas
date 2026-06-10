import { useState } from "react";
import {
  useListBackups,
  useDeleteBackup,
  useRunBackup,
  useCreateBackup,
  useUpdateBackup,
  getListBackupsQueryKey,
  useGetSystemVolumes,
} from "@workspace/api-client-react";
import type { BackupJob } from "@workspace/api-client-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  History,
  Plus,
  Trash2,
  Edit,
  Play,
  Loader2,
  CheckCircle2,
  XCircle,
  Clock,
  AlertCircle,
  Terminal,
  FolderOpen,
  FolderPlus,
  ChevronRight,
  Wifi,
  WifiOff,
  Home,
  Database,
} from "lucide-react";
import {
  PageToolbar,
  DataPanel,
  PageLoading,
  PageEmpty,
  FormField,
} from "@/components/wac";
import { formatDate, formatBytes } from "@/lib/format";
import { useQueryClient } from "@tanstack/react-query";
import { useToast } from "@/hooks/use-toast";
import { cn } from "@/lib/utils";

type SourceType = "local" | "ssh" | "sftp" | "smb";
type FlowDirection = "pull" | "push";

const SOURCE_TYPE_LABELS: Record<SourceType, string> = {
  local: "Local (this NAS)",
  smb: "SMB / CIFS",
  ssh: "SSH",
  sftp: "SFTP",
};

function StatusChip({ status }: { status: string }) {
  const cfg: Record<string, { label: string; cls: string; spin?: boolean }> = {
    success:   { label: "Success",   cls: "text-emerald-600 bg-emerald-50 border-emerald-200 dark:bg-emerald-900/20 dark:border-emerald-800/40" },
    failed:    { label: "Failed",    cls: "text-red-600 bg-red-50 border-red-200 dark:bg-red-900/20 dark:border-red-800/40" },
    running:   { label: "Running",   cls: "text-sky-600 bg-sky-50 border-sky-200 dark:bg-sky-900/20 dark:border-sky-800/40", spin: true },
    scheduled: { label: "Scheduled", cls: "text-muted-foreground bg-muted/40 border-border" },
    idle:      { label: "Idle",      cls: "text-muted-foreground bg-muted/40 border-border" },
  };
  const { label, cls, spin } = cfg[status] ?? { label: status, cls: "text-muted-foreground bg-muted/40 border-border" };
  const Icon = status === "success" ? CheckCircle2 : status === "failed" ? XCircle : Clock;
  return (
    <span className={cn("inline-flex items-center gap-1.5 text-[11px] font-semibold border px-2 py-0.5 rounded-md", cls)}>
      {spin ? <Loader2 className="h-3 w-3 animate-spin" /> : <Icon className="h-3 w-3" />}
      {label}
    </span>
  );
}

/* ── SSH Path Browser ─────────────────────────────────── */
const SSH_QUICK_PATHS = [
  { icon: Home,     path: "/home",         label: "Home" },
  { icon: Database, path: "/backup",       label: "Backup" },
  { icon: FolderOpen, path: "/mnt",        label: "Mounts" },
  { icon: FolderOpen, path: "/data",       label: "Data" },
  { icon: FolderOpen, path: "/var/backups",label: "Var backups" },
  { icon: FolderOpen, path: "/srv",        label: "Srv" },
];

function SshPathBrowser({
  value,
  onChange,
  host,
  port,
  username,
  password,
  sourceType,
}: {
  value: string;
  onChange: (v: string) => void;
  host: string;
  port: number;
  username: string;
  password: string;
  sourceType: SourceType;
}) {
  const [status, setStatus] = useState<"idle" | "testing" | "ok" | "fail">("idle");
  const [dirs, setDirs] = useState<string[]>([]);
  const [base, setBase] = useState("");
  const [open, setOpen] = useState(false);
  const { toast } = useToast();

  const fetchDirs = async (path: string) => {
    setStatus("testing");
    try {
      const res = await fetch("/api/backups/ssh-browse", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({ protocol: sourceType, host, port, username, password, path }),
      });
      const data = await res.json();
      if (data.ok) {
        setStatus("ok");
        setDirs(data.paths ?? []);
        setBase(path);
        setOpen(true);
      } else {
        setStatus("fail");
        toast({ title: "Connection failed", description: data.error ?? "Could not connect", variant: "destructive" });
      }
    } catch {
      setStatus("fail");
      toast({ title: "Connection error", description: "Could not reach server", variant: "destructive" });
    }
  };

  const navigate = (path: string) => { onChange(path); fetchDirs(path); };

  return (
    <div className="space-y-2">
      <div className="flex gap-2">
        <Input
          value={value}
          onChange={(e) => onChange(e.target.value)}
          placeholder="/backup/data"
          className="font-mono flex-1"
        />
        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={() => fetchDirs(base || "/")}
          disabled={status === "testing" || !host}
          className="flex-shrink-0"
        >
          {status === "testing" ? <Loader2 className="h-3.5 w-3.5 animate-spin mr-1.5" /> :
           status === "ok"      ? <Wifi     className="h-3.5 w-3.5 mr-1.5 text-emerald-600" /> :
           status === "fail"    ? <WifiOff  className="h-3.5 w-3.5 mr-1.5 text-red-500" /> :
                                  <Terminal className="h-3.5 w-3.5 mr-1.5" />}
          {status === "testing" ? "Connecting…" : "Browse server"}
        </Button>
      </div>

      {/* Quick-pick suggestions */}
      {!open && (
        <div className="flex flex-wrap gap-1.5">
          {SSH_QUICK_PATHS.map(({ path, icon: Icon }) => (
            <button
              key={path}
              type="button"
              onClick={() => onChange(path)}
              className={cn(
                "inline-flex items-center gap-1 text-[11px] px-2 py-1 rounded-md border transition-colors",
                value === path
                  ? "bg-primary/10 text-primary border-primary/30"
                  : "bg-muted/50 text-muted-foreground border-border hover:text-foreground"
              )}
            >
              <Icon className="h-3 w-3" />
              {path}
            </button>
          ))}
        </div>
      )}

      {/* Directory browser */}
      {open && (
        <div className="rounded-xl border border-border bg-muted/20 overflow-hidden">
          <div className="flex items-center gap-2 px-3 py-2 border-b border-border bg-muted/40">
            <Terminal className="h-3.5 w-3.5 text-muted-foreground flex-shrink-0" />
            <span className="font-mono text-[11px] text-muted-foreground flex-1 truncate">
              {username}@{host}:<span className="text-foreground">{base || "/"}</span>
            </span>
            {status === "testing" && <Loader2 className="h-3.5 w-3.5 animate-spin text-muted-foreground" />}
            {status === "ok" && <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600" />}
            <button type="button" className="text-muted-foreground hover:text-foreground text-[11px]" onClick={() => setOpen(false)}>✕</button>
          </div>

          {base && base !== "/" && (
            <button
              type="button"
              className="flex items-center gap-2 w-full px-3 py-2 text-[12px] hover:bg-muted/50 border-b border-border/40 text-muted-foreground"
              onClick={() => navigate(base.split("/").slice(0, -1).join("/") || "/")}
            >
              <ChevronRight className="h-3.5 w-3.5 rotate-180" /> ..
            </button>
          )}

          <div className="max-h-44 overflow-y-auto">
            {dirs.length === 0 && status !== "testing" ? (
              <p className="text-[12px] text-muted-foreground px-3 py-4 text-center">No subdirectories</p>
            ) : dirs.map((p) => (
              <button
                key={p}
                type="button"
                onClick={() => navigate(p)}
                className={cn(
                  "flex items-center gap-2 w-full px-3 py-2 text-[12px] font-mono hover:bg-muted/50 border-b border-border/30 last:border-0 text-left",
                  value === p && "bg-primary/5 text-primary"
                )}
              >
                <FolderOpen className="h-3.5 w-3.5 text-amber-500 flex-shrink-0" />
                <span className="truncate">{p}</span>
                <ChevronRight className="h-3.5 w-3.5 text-muted-foreground ml-auto flex-shrink-0" />
              </button>
            ))}
          </div>

          {value && (
            <div className="px-3 py-2 border-t border-border bg-muted/30 flex items-center justify-between gap-2">
              <span className="font-mono text-[11px] text-muted-foreground truncate">{value}</span>
              <Button size="sm" variant="default" className="h-6 text-[11px] flex-shrink-0" onClick={() => setOpen(false)}>
                Use this path
              </Button>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

/* ── Local Path Input ─────────────────────────────────── */
function LocalPathInput({
  value,
  onChange,
  placeholder,
  autoCreate,
  onAutoCreateChange,
}: {
  value: string;
  onChange: (v: string) => void;
  placeholder?: string;
  autoCreate?: boolean;
  onAutoCreateChange?: (v: boolean) => void;
}) {
  return (
    <div className="space-y-2">
      <Input
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder ?? "/volume1/Backups/Data"}
        className="font-mono"
      />
      {onAutoCreateChange !== undefined && (
        <div className="flex items-center gap-2 pt-0.5">
          <input
            type="checkbox"
            id="auto-create-folder"
            checked={autoCreate ?? false}
            onChange={(e) => onAutoCreateChange(e.target.checked)}
            className="h-3.5 w-3.5 rounded accent-primary"
          />
          <label htmlFor="auto-create-folder" className="text-[12px] text-muted-foreground cursor-pointer flex items-center gap-1.5">
            <FolderPlus className="h-3.5 w-3.5" />
            Create folder automatically if it doesn't exist
          </label>
        </div>
      )}
    </div>
  );
}

/* ── Main Page ────────────────────────────────────────── */
export default function Backups() {
  const { data: backups, isLoading } = useListBackups();
  useGetSystemVolumes(); // keep warm for future use
  const deleteBackup = useDeleteBackup();
  const runBackup    = useRunBackup();
  const createBackup = useCreateBackup();
  const updateBackup = useUpdateBackup();
  const queryClient  = useQueryClient();
  const { toast }    = useToast();

  const [dialogOpen, setDialogOpen] = useState(false);
  const [editJob, setEditJob]       = useState<BackupJob | null>(null);

  // ── Form state ──
  const [name,       setName]       = useState("");
  const [sourcePath, setSourcePath] = useState("");
  const [destPath,   setDestPath]   = useState("");
  const [schedule,   setSchedule]   = useState("0 2 * * *");
  const [enabled,    setEnabled]    = useState(true);
  const [retention,  setRetention]  = useState(30);
  const [compress,   setCompress]   = useState(true);
  const [encrypt,    setEncrypt]    = useState(false);

  // ── UX helpers (not sent to API) ──
  const [sourceType, setSourceType]   = useState<SourceType>("local");
  const [direction,  setDirection]    = useState<FlowDirection>("pull");
  const [remoteHost, setRemoteHost]   = useState("");
  const [remotePort, setRemotePort]   = useState(22);
  const [authUser,   setAuthUser]     = useState("");
  const [authPass,   setAuthPass]     = useState("");
  const [autoCreate, setAutoCreate]   = useState(true);

  const isRemote  = sourceType !== "local";
  const isSshLike = sourceType === "ssh" || sourceType === "sftp";

  const resetForm = () => {
    setName(""); setSourcePath(""); setDestPath(""); setSchedule("0 2 * * *");
    setEnabled(true); setRetention(30); setCompress(true); setEncrypt(false);
    setSourceType("local"); setDirection("pull");
    setRemoteHost(""); setRemotePort(22); setAuthUser(""); setAuthPass("");
    setAutoCreate(true);
  };

  const openCreate = () => { setEditJob(null); resetForm(); setDialogOpen(true); };

  const openEdit = (job: BackupJob) => {
    setEditJob(job);
    setName(job.name); setSourcePath(job.sourcePath); setDestPath(job.destinationPath);
    setSchedule(job.schedule); setEnabled(job.enabled); setRetention(job.retentionDays);
    setCompress(job.compressionEnabled ?? true); setEncrypt(job.encryptionEnabled ?? false);
    setSourceType("local"); setDirection("pull"); setRemoteHost(""); setRemotePort(22);
    setAuthUser(""); setAuthPass(""); setAutoCreate(false);
    setDialogOpen(true);
  };

  const handleSourceTypeChange = (v: SourceType) => {
    setSourceType(v);
    if (v !== "local" && direction === "pull") setRemotePort(v === "smb" ? 445 : 22);
    if (v === "local") setDirection("pull");
  };

  const handleSubmit = () => {
    const data = {
      name,
      sourcePath,
      destinationPath: destPath,
      schedule,
      enabled,
      retentionDays: Number(retention),
      compressionEnabled: compress,
      encryptionEnabled: encrypt,
    };
    if (editJob) {
      updateBackup.mutate({ id: editJob.id, data }, {
        onSuccess: () => { queryClient.invalidateQueries({ queryKey: getListBackupsQueryKey() }); setDialogOpen(false); toast({ title: "Backup job updated" }); },
        onError: (err: Error) => toast({ title: "Failed to update", description: err.message, variant: "destructive" }),
      });
    } else {
      createBackup.mutate({ data }, {
        onSuccess: () => { queryClient.invalidateQueries({ queryKey: getListBackupsQueryKey() }); setDialogOpen(false); toast({ title: "Backup job created" }); },
        onError: (err: Error) => toast({ title: "Failed to create", description: err.message, variant: "destructive" }),
      });
    }
  };

  const handleDelete = (id: number) => {
    if (!confirm("Delete this backup job?")) return;
    deleteBackup.mutate({ id }, {
      onSuccess: () => { queryClient.invalidateQueries({ queryKey: getListBackupsQueryKey() }); toast({ title: "Deleted" }); },
      onError:   (err: Error) => toast({ title: "Failed to delete", description: err.message, variant: "destructive" }),
    });
  };

  const handleRun = (id: number) => {
    runBackup.mutate({ id }, {
      onSuccess: () => { queryClient.invalidateQueries({ queryKey: getListBackupsQueryKey() }); toast({ title: "Backup started" }); },
      onError:   (err: Error) => toast({ title: "Failed to start", description: err.message, variant: "destructive" }),
    });
  };

  const isPending = createBackup.isPending || updateBackup.isPending;

  return (
    <div className="space-y-4">
      <PageToolbar description="Schedule and manage backup jobs.">
        <Button onClick={openCreate}>
          <Plus className="mr-2 h-4 w-4" />
          Create job
        </Button>
      </PageToolbar>

      <DataPanel title="Backup jobs" icon={History}>
        {isLoading ? (
          <PageLoading message="Loading backup jobs…" />
        ) : backups?.length === 0 ? (
          <PageEmpty
            icon={History}
            title="No backup jobs"
            description="Create your first backup job to protect your data."
            action={<Button onClick={openCreate}><Plus className="mr-2 h-4 w-4" />Create job</Button>}
          />
        ) : (
          <div className="space-y-2">
            <div className="grid grid-cols-[2fr_1fr_1fr_auto_auto_auto] gap-4 px-4 py-2 text-[11px] font-bold uppercase tracking-wider text-muted-foreground bg-muted/50 rounded-lg">
              <div>Job</div><div>Schedule</div><div>Last run</div>
              <div>Status</div><div>Size</div><div className="text-right">Actions</div>
            </div>
            {backups?.map((job) => (
              <div
                key={job.id}
                className="grid grid-cols-[2fr_1fr_1fr_auto_auto_auto] gap-4 items-center px-4 py-3.5 rounded-xl border border-card-border bg-card hover:bg-muted/20 transition-colors"
              >
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <div className={cn("nas-icon h-8 w-8 rounded-lg flex-shrink-0",
                      job.status === "failed"  ? "nas-icon-red"   :
                      job.status === "success" ? "nas-icon-green" :
                      job.status === "running" ? "nas-icon-blue"  : "nas-icon-slate"
                    )}>
                      <History className="h-4 w-4" />
                    </div>
                    <div className="min-w-0">
                      <div className="text-[13px] font-semibold text-foreground flex items-center gap-1.5">
                        {job.name}
                        {!job.enabled && <span className="text-[10px] text-muted-foreground">(disabled)</span>}
                      </div>
                      <div className="text-[11px] font-mono text-muted-foreground truncate">
                        {job.sourcePath} → {job.destinationPath}
                      </div>
                    </div>
                  </div>
                </div>
                <div className="text-[11px] font-mono text-muted-foreground">{job.schedule}</div>
                <div>
                  <div className="text-[12px] text-muted-foreground">{job.lastRunAt ? formatDate(job.lastRunAt) : "Never"}</div>
                  {job.nextRunAt && <div className="text-[10px] text-primary/70">Next: {formatDate(job.nextRunAt)}</div>}
                </div>
                <div><StatusChip status={job.status} /></div>
                <div className="text-[12px] text-muted-foreground font-mono">{job.lastRunBytes ? formatBytes(job.lastRunBytes) : "—"}</div>
                <div className="flex items-center gap-1 justify-end">
                  <Button variant="ghost" size="icon" className="h-7 w-7" onClick={() => handleRun(job.id)} title="Run now" disabled={job.status === "running"}>
                    {job.status === "running" ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Play className="h-3.5 w-3.5" />}
                  </Button>
                  <Button variant="ghost" size="icon" className="h-7 w-7" onClick={() => openEdit(job)}>
                    <Edit className="h-3.5 w-3.5" />
                  </Button>
                  <Button variant="ghost" size="icon" className="h-7 w-7 hover:text-destructive" onClick={() => handleDelete(job.id)} disabled={job.status === "running"}>
                    <Trash2 className="h-3.5 w-3.5" />
                  </Button>
                </div>
              </div>
            ))}
          </div>
        )}
      </DataPanel>

      {/* ── Create / Edit dialog ── */}
      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent className="sm:max-w-[560px] max-h-[92vh] flex flex-col p-0 gap-0">
          <DialogHeader className="px-6 pt-6 pb-4 border-b border-border">
            <DialogTitle>{editJob ? "Edit backup job" : "Create backup job"}</DialogTitle>
          </DialogHeader>

          <div className="overflow-y-auto px-6 py-5 space-y-5 flex-1">

            {/* Name */}
            <FormField label="Job name">
              <Input value={name} onChange={(e) => setName(e.target.value)} placeholder="Nightly server backup" />
            </FormField>

            {/* Source type + direction */}
            <div className="grid sm:grid-cols-2 gap-4">
              <FormField label="Source type">
                <Select value={sourceType} onValueChange={(v) => handleSourceTypeChange(v as SourceType)}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="local">Local (this NAS)</SelectItem>
                    <SelectItem value="smb">SMB / CIFS</SelectItem>
                    <SelectItem value="ssh">SSH</SelectItem>
                    <SelectItem value="sftp">SFTP</SelectItem>
                  </SelectContent>
                </Select>
              </FormField>
              {isRemote && (
                <FormField label="Direction">
                  <Select value={direction} onValueChange={(v) => setDirection(v as FlowDirection)}>
                    <SelectTrigger><SelectValue /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="pull">Pull — remote → this NAS</SelectItem>
                      <SelectItem value="push">Push — this NAS → remote</SelectItem>
                    </SelectContent>
                  </Select>
                </FormField>
              )}
            </div>

            {/* Remote server credentials */}
            {isRemote && (
              <div className="rounded-xl border border-border bg-muted/20 p-4 space-y-4">
                <p className="text-[12px] font-semibold text-muted-foreground uppercase tracking-wide">Remote server</p>
                <div className="grid sm:grid-cols-[1fr_auto] gap-4">
                  <FormField label="Host / IP">
                    <Input value={remoteHost} onChange={(e) => setRemoteHost(e.target.value)} placeholder="192.168.1.100" className="font-mono" />
                  </FormField>
                  {isSshLike && (
                    <FormField label="Port">
                      <Input type="number" value={remotePort} onChange={(e) => setRemotePort(Number(e.target.value))} className="w-24" />
                    </FormField>
                  )}
                </div>
                <div className="grid sm:grid-cols-2 gap-4">
                  <FormField label="Username">
                    <Input value={authUser} onChange={(e) => setAuthUser(e.target.value)} placeholder={sourceType === "smb" ? "DOMAIN\\user" : "backup-user"} className="font-mono" autoComplete="username" />
                  </FormField>
                  <FormField label="Password">
                    <Input type="password" value={authPass} onChange={(e) => setAuthPass(e.target.value)} placeholder="Password" autoComplete="new-password" />
                  </FormField>
                </div>
              </div>
            )}

            {/* Source path */}
            <FormField
              label="Source path"
              hint={
                isSshLike && direction === "pull"
                  ? 'After entering the server credentials above, click "Browse server" to pick a folder directly from the remote.'
                  : isRemote && direction === "pull"
                  ? `Remote path on ${SOURCE_TYPE_LABELS[sourceType]} share to pull from.`
                  : "Folder on this NAS to copy from."
              }
            >
              {isSshLike && direction === "pull" ? (
                <SshPathBrowser
                  value={sourcePath}
                  onChange={setSourcePath}
                  host={remoteHost}
                  port={remotePort}
                  username={authUser}
                  password={authPass}
                  sourceType={sourceType}
                />
              ) : (
                <LocalPathInput
                  value={sourcePath}
                  onChange={setSourcePath}
                  placeholder={isRemote && direction === "pull" ? "/backup/data" : "/volume1/Shares/Data"}
                />
              )}
            </FormField>

            {/* Destination path */}
            <FormField
              label="Destination path"
              hint={
                isSshLike && direction === "push"
                  ? 'Click "Browse server" to pick the destination folder on the remote server.'
                  : isRemote && direction === "push"
                  ? `Remote ${SOURCE_TYPE_LABELS[sourceType]} path to push into.`
                  : "Folder on this NAS where backup files will be stored."
              }
            >
              {isSshLike && direction === "push" ? (
                <SshPathBrowser
                  value={destPath}
                  onChange={setDestPath}
                  host={remoteHost}
                  port={remotePort}
                  username={authUser}
                  password={authPass}
                  sourceType={sourceType}
                />
              ) : (
                <LocalPathInput
                  value={destPath}
                  onChange={setDestPath}
                  placeholder={isRemote && direction === "push" ? "/backup/nas" : "/volume1/Backups/Data"}
                  autoCreate={!isRemote || direction === "pull" ? autoCreate : undefined}
                  onAutoCreateChange={!isRemote || direction === "pull" ? setAutoCreate : undefined}
                />
              )}
            </FormField>

            {/* Schedule + Retention */}
            <div className="grid sm:grid-cols-2 gap-4">
              <FormField label="Schedule (cron)" hint="e.g. 0 2 * * * = daily at 2 AM">
                <Input value={schedule} onChange={(e) => setSchedule(e.target.value)} placeholder="0 2 * * *" className="font-mono" />
              </FormField>
              <FormField label="Retention (days)">
                <Input type="number" min={1} value={retention} onChange={(e) => setRetention(Number(e.target.value))} />
              </FormField>
            </div>

            {/* Options */}
            <div className="rounded-xl border border-border p-4 space-y-3">
              <p className="text-[12px] font-semibold text-foreground">Options</p>
              {[
                { id: "opt-enabled",  label: "Job enabled",    desc: "Run according to schedule",     checked: enabled,  onChange: setEnabled  },
                { id: "opt-compress", label: "Compression",    desc: "Reduce backup file size",        checked: compress, onChange: setCompress },
                { id: "opt-encrypt",  label: "Encryption",     desc: "Encrypt backup data at rest",    checked: encrypt,  onChange: setEncrypt  },
              ].map(({ id, label, desc, checked, onChange }) => (
                <div key={id} className="flex items-center justify-between">
                  <div>
                    <Label htmlFor={id} className="text-[13px] cursor-pointer">{label}</Label>
                    <p className="text-[11px] text-muted-foreground">{desc}</p>
                  </div>
                  <Switch id={id} checked={checked} onCheckedChange={onChange} />
                </div>
              ))}
            </div>
          </div>

          <DialogFooter className="px-6 py-4 border-t border-border">
            <Button variant="outline" onClick={() => setDialogOpen(false)} disabled={isPending}>Cancel</Button>
            <Button onClick={handleSubmit} disabled={isPending || !name || !sourcePath || !destPath}>
              {isPending ? "Saving…" : "Save job"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
