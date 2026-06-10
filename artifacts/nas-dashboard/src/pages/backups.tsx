import { useState } from "react";
import { useListBackups, useDeleteBackup, useRunBackup, useCreateBackup, useUpdateBackup, getListBackupsQueryKey } from "@workspace/api-client-react";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { History, Plus, Trash2, Edit, Play, Loader2 } from "lucide-react";
import { PageToolbar, DataPanel, PageLoading, FormField } from "@/components/wac";
import { formatDate, formatBytes } from "@/lib/format";
import { useQueryClient } from "@tanstack/react-query";
import { useToast } from "@/hooks/use-toast";
import type { BackupJob, BackupJobInputProtocol, BackupJobInputDirection } from "@workspace/api-client-react/src/generated/api.schemas";

type Protocol = BackupJobInputProtocol;
type Direction = BackupJobInputDirection;

const PROTOCOL_LABELS: Record<Protocol, string> = {
  local: "Local",
  smb: "SMB/CIFS",
  ssh: "SSH",
  sftp: "SFTP",
};

function defaultPort(protocol: Protocol): number {
  return protocol === "smb" ? 445 : 22;
}

function buildJobPayload(
  protocol: Protocol,
  direction: Direction,
  remoteHost: string,
  remotePort: number,
  remotePath: string,
  localSource: string,
  localDest: string,
) {
  if (protocol === "local") {
    return {
      protocol,
      direction: "local" as const,
      sourcePath: localSource,
      destinationPath: localDest,
    };
  }

  const host = remoteHost.trim();
  if (direction === "pull") {
    return {
      protocol,
      direction,
      remoteHost: host,
      remotePort,
      sourcePath: remotePath,
      destinationPath: localDest,
    };
  }

  return {
    protocol,
    direction,
    remoteHost: host,
    remotePort,
    sourcePath: localSource,
    destinationPath: remotePath,
  };
}

function loadFormFromJob(job: BackupJob) {
  const protocol = (job.protocol ?? "local") as Protocol;
  const direction = (job.direction ?? "local") as Direction;

  if (protocol === "local") {
    return {
      protocol,
      direction: "local" as Direction,
      remoteHost: "",
      remotePort: 22,
      remotePath: "",
      localSource: job.sourcePath,
      localDest: job.destinationPath,
    };
  }

  if (direction === "pull") {
    return {
      protocol,
      direction,
      remoteHost: job.remoteHost ?? "",
      remotePort: job.remotePort ?? defaultPort(protocol),
      remotePath: job.sourcePath,
      localSource: "",
      localDest: job.destinationPath,
    };
  }

  return {
    protocol,
    direction,
    remoteHost: job.remoteHost ?? "",
    remotePort: job.remotePort ?? defaultPort(protocol),
    remotePath: job.destinationPath,
    localSource: job.sourcePath,
    localDest: "",
  };
}

export default function Backups() {
  const { data: backups, isLoading } = useListBackups();
  const deleteBackup = useDeleteBackup();
  const runBackup = useRunBackup();
  const createBackup = useCreateBackup();
  const updateBackup = useUpdateBackup();
  const queryClient = useQueryClient();
  const { toast } = useToast();

  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [editingJob, setEditingJob] = useState<BackupJob | null>(null);

  const [name, setName] = useState("");
  const [protocol, setProtocol] = useState<Protocol>("local");
  const [direction, setDirection] = useState<Direction>("pull");
  const [remoteHost, setRemoteHost] = useState("");
  const [remotePort, setRemotePort] = useState(22);
  const [remotePath, setRemotePath] = useState("");
  const [localSource, setLocalSource] = useState("");
  const [localDest, setLocalDest] = useState("");
  const [schedule, setSchedule] = useState("0 2 * * *");
  const [enabled, setEnabled] = useState(true);
  const [retentionDays, setRetentionDays] = useState(30);
  const [compressionEnabled, setCompressionEnabled] = useState(true);
  const [encryptionEnabled, setEncryptionEnabled] = useState(false);
  const [authUsername, setAuthUsername] = useState("");
  const [authPassword, setAuthPassword] = useState("");

  const resetForm = () => {
    setName("");
    setProtocol("local");
    setDirection("pull");
    setRemoteHost("");
    setRemotePort(22);
    setRemotePath("");
    setLocalSource("");
    setLocalDest("");
    setSchedule("0 2 * * *");
    setEnabled(true);
    setRetentionDays(30);
    setCompressionEnabled(true);
    setEncryptionEnabled(false);
    setAuthUsername("");
    setAuthPassword("");
  };

  const openCreateDialog = () => {
    setEditingJob(null);
    resetForm();
    setIsDialogOpen(true);
  };

  const openEditDialog = (job: BackupJob) => {
    setEditingJob(job);
    const form = loadFormFromJob(job);
    setName(job.name);
    setProtocol(form.protocol);
    setDirection(form.direction);
    setRemoteHost(form.remoteHost);
    setRemotePort(form.remotePort);
    setRemotePath(form.remotePath);
    setLocalSource(form.localSource);
    setLocalDest(form.localDest);
    setSchedule(job.schedule);
    setEnabled(job.enabled);
    setRetentionDays(job.retentionDays);
    setCompressionEnabled(job.compressionEnabled ?? true);
    setEncryptionEnabled(job.encryptionEnabled ?? false);
    setAuthUsername(job.authUsername ?? "");
    setAuthPassword("");
    setIsDialogOpen(true);
  };

  const handleProtocolChange = (value: Protocol) => {
    setProtocol(value);
    setRemotePort(defaultPort(value));
    if (value === "local") {
      setDirection("local");
    } else if (direction === "local") {
      setDirection("pull");
    }
  };

  const handleSubmit = () => {
    const paths = buildJobPayload(protocol, direction, remoteHost, remotePort, remotePath, localSource, localDest);

    const data = {
      name,
      schedule,
      enabled,
      retentionDays: Number(retentionDays),
      compressionEnabled,
      encryptionEnabled,
      ...paths,
      ...(protocol !== "local" ? {
        authUsername,
        ...(authPassword ? { authPassword } : {}),
      } : {}),
    };

    if (editingJob) {
      updateBackup.mutate(
        { id: editingJob.id, data },
        {
          onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: getListBackupsQueryKey() });
            setIsDialogOpen(false);
            toast({ title: "Backup job updated" });
          },
          onError: (err: Error) => {
            toast({ title: "Failed to update backup job", description: err.message, variant: "destructive" });
          },
        },
      );
    } else {
      createBackup.mutate(
        { data },
        {
          onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: getListBackupsQueryKey() });
            setIsDialogOpen(false);
            toast({ title: "Backup job created" });
          },
          onError: (err: Error) => {
            toast({ title: "Failed to create backup job", description: err.message, variant: "destructive" });
          },
        },
      );
    }
  };

  const handleDelete = (id: number) => {
    if (confirm("Are you sure you want to delete this backup job?")) {
      deleteBackup.mutate({ id }, {
        onSuccess: () => {
          queryClient.invalidateQueries({ queryKey: getListBackupsQueryKey() });
          toast({ title: "Backup job deleted" });
        },
        onError: (err: Error) => {
          toast({ title: "Failed to delete backup job", description: err.message, variant: "destructive" });
        },
      });
    }
  };

  const handleRun = (id: number) => {
    runBackup.mutate({ id }, {
      onSuccess: () => {
        queryClient.invalidateQueries({ queryKey: getListBackupsQueryKey() });
        toast({ title: "Backup job started" });
      },
      onError: (err: Error) => {
        toast({ title: "Failed to start backup job", description: err.message, variant: "destructive" });
      },
    });
  };

  const isPending = createBackup.isPending || updateBackup.isPending;
  const needsAuth = protocol !== "local";
  const isRemote = protocol !== "local";

  return (
    <div className="space-y-4">
      <PageToolbar description="Schedule backups via Local, SMB/CIFS, SSH, or SFTP — pull or push to this Windows NAS.">
        <Button onClick={openCreateDialog}>
          <Plus className="mr-2 h-4 w-4" />
          Create job
        </Button>
      </PageToolbar>

      <DataPanel title="Backup schedules" icon={History}>
          {isLoading ? (
            <PageLoading message="Loading backup jobs…" />
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Name</TableHead>
                  <TableHead>Protocol</TableHead>
                  <TableHead>Schedule</TableHead>
                  <TableHead>Source &rarr; Dest</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead>Timing</TableHead>
                  <TableHead>Last Run Size</TableHead>
                  <TableHead className="text-right">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {backups?.map((job) => (
                  <TableRow key={job.id}>
                    <TableCell className="font-medium">
                      {job.name}
                      {!job.enabled && <Badge variant="secondary" className="ml-2 text-[10px]">Disabled</Badge>}
                    </TableCell>
                    <TableCell>
                      <Badge variant="outline" className="font-mono text-[10px] uppercase">
                        {PROTOCOL_LABELS[(job.protocol ?? "local") as Protocol]}
                      </Badge>
                    </TableCell>
                    <TableCell className="font-mono text-xs">{job.schedule}</TableCell>
                    <TableCell className="text-sm text-muted-foreground">
                      <div className="max-w-[150px] truncate" title={job.sourcePath}>{job.sourcePath}</div>
                      <div className="max-w-[150px] truncate mt-1" title={job.destinationPath}>&rarr; {job.destinationPath}</div>
                    </TableCell>
                    <TableCell>
                      <Badge variant={job.status === "success" ? "default" : job.status === "failed" ? "destructive" : job.status === "running" ? "outline" : "secondary"} className="capitalize">
                        {job.status}
                      </Badge>
                    </TableCell>
                    <TableCell className="text-xs text-muted-foreground">
                      <div>Last: {job.lastRunAt ? formatDate(job.lastRunAt) : "Never"}</div>
                      <div>Next: {job.nextRunAt ? formatDate(job.nextRunAt) : "N/A"}</div>
                    </TableCell>
                    <TableCell className="text-sm">
                      {job.lastRunBytes ? formatBytes(job.lastRunBytes) : "0 B"}
                    </TableCell>
                    <TableCell className="text-right whitespace-nowrap">
                      <Button variant="ghost" size="icon" onClick={() => handleRun(job.id)} title="Run Now" disabled={job.status === "running" || runBackup.isPending}>
                        {job.status === "running" ? <Loader2 className="h-4 w-4 animate-spin" /> : <Play className="h-4 w-4" />}
                      </Button>
                      <Button variant="ghost" size="icon" onClick={() => openEditDialog(job)}>
                        <Edit className="h-4 w-4" />
                      </Button>
                      <Button variant="ghost" size="icon" onClick={() => handleDelete(job.id)} disabled={job.status === "running"}>
                        <Trash2 className="h-4 w-4 text-destructive" />
                      </Button>
                    </TableCell>
                  </TableRow>
                ))}
                {backups?.length === 0 && (
                  <TableRow>
                    <TableCell colSpan={8} className="text-center py-8 text-muted-foreground">
                      No backup jobs configured.
                    </TableCell>
                  </TableRow>
                )}
              </TableBody>
            </Table>
          )}
      </DataPanel>

      <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
        <DialogContent className="sm:max-w-[520px] max-h-[90vh] flex flex-col p-0 gap-0">
          <DialogHeader>
            <DialogTitle>{editingJob ? "Edit backup job" : "Create backup job"}</DialogTitle>
          </DialogHeader>
          <div className="overflow-y-auto px-6 py-4 space-y-4 flex-1">
            <FormField label="Job name">
              <Input id="name" value={name} onChange={(e) => setName(e.target.value)} placeholder="Nightly SMB backup" />
            </FormField>

            <FormField label="Protocol">
              <Select value={protocol} onValueChange={(v) => handleProtocolChange(v as Protocol)}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="local">Local — this Windows NAS</SelectItem>
                  <SelectItem value="smb">SMB / CIFS</SelectItem>
                  <SelectItem value="ssh">SSH</SelectItem>
                  <SelectItem value="sftp">SFTP</SelectItem>
                </SelectContent>
              </Select>
            </FormField>

            {isRemote && (
              <>
                <FormField label="Direction">
                  <Select value={direction} onValueChange={(v) => setDirection(v as Direction)}>
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="pull">Pull — remote → this NAS</SelectItem>
                      <SelectItem value="push">Push — this NAS → remote</SelectItem>
                    </SelectContent>
                  </Select>
                </FormField>

                <FormField label="Remote host" hint="IP address or hostname of the remote server">
                  <Input
                    value={remoteHost}
                    onChange={(e) => setRemoteHost(e.target.value)}
                    placeholder="192.168.1.100"
                    className="font-mono"
                  />
                </FormField>

                {(protocol === "ssh" || protocol === "sftp") && (
                  <FormField label="Port">
                    <Input
                      type="number"
                      value={remotePort}
                      onChange={(e) => setRemotePort(Number(e.target.value))}
                      className="w-32"
                    />
                  </FormField>
                )}

                <FormField label={direction === "pull" ? "Remote path" : "Local source"}>
                  <Input
                    value={direction === "pull" ? remotePath : localSource}
                    onChange={(e) => (direction === "pull" ? setRemotePath(e.target.value) : setLocalSource(e.target.value))}
                    placeholder={direction === "pull" ? (protocol === "smb" ? "share\\folder" : "/home/backup") : "C:\\Shares\\Data"}
                    className="font-mono"
                  />
                </FormField>

                <FormField label={direction === "pull" ? "Local destination" : "Remote path"}>
                  <Input
                    value={direction === "pull" ? localDest : remotePath}
                    onChange={(e) => (direction === "pull" ? setLocalDest(e.target.value) : setRemotePath(e.target.value))}
                    placeholder={direction === "pull" ? "D:\\Backups\\Data" : (protocol === "smb" ? "share\\backup" : "/backup/nas")}
                    className="font-mono"
                  />
                </FormField>
              </>
            )}

            {protocol === "local" && (
              <>
                <FormField label="Source folder">
                  <Input value={localSource} onChange={(e) => setLocalSource(e.target.value)} placeholder="C:\Shares\Data" className="font-mono" />
                </FormField>
                <FormField label="Destination folder">
                  <Input value={localDest} onChange={(e) => setLocalDest(e.target.value)} placeholder="D:\Backups\Data" className="font-mono" />
                </FormField>
              </>
            )}

            {needsAuth && (
              <div className="rounded-lg border border-border bg-muted/30 p-4 space-y-3">
                <p className="text-[13px] font-medium">Authentication</p>
                <Input
                  value={authUsername}
                  onChange={(e) => setAuthUsername(e.target.value)}
                  placeholder={protocol === "smb" ? "DOMAIN\\username" : "ssh username"}
                  autoComplete="username"
                />
                <Input
                  type="password"
                  value={authPassword}
                  onChange={(e) => setAuthPassword(e.target.value)}
                  placeholder={editingJob?.hasAuthPassword ? "Leave blank to keep password" : "Password"}
                  autoComplete="new-password"
                />
              </div>
            )}

            <div className="grid gap-4 sm:grid-cols-2">
              <FormField label="Schedule (cron)" hint="Daily 2 AM = 0 2 * * *">
                <Input id="schedule" value={schedule} onChange={(e) => setSchedule(e.target.value)} placeholder="0 2 * * *" className="font-mono" />
              </FormField>
              <FormField label="Retention (days)">
                <Input id="retentionDays" type="number" min={1} value={retentionDays} onChange={(e) => setRetentionDays(Number(e.target.value))} />
              </FormField>
            </div>

            <div className="rounded-lg border border-border p-4 space-y-3">
              <p className="text-[13px] font-medium">Options</p>
              <div className="flex items-center gap-2">
                <Switch id="jobEnabled" checked={enabled} onCheckedChange={setEnabled} />
                <Label htmlFor="jobEnabled">Enabled</Label>
              </div>
              <div className="flex flex-wrap gap-6">
                <div className="flex items-center gap-2">
                  <Switch id="compressionEnabled" checked={compressionEnabled} onCheckedChange={setCompressionEnabled} />
                  <Label htmlFor="compressionEnabled">Compression</Label>
                </div>
                <div className="flex items-center gap-2">
                  <Switch id="encryptionEnabled" checked={encryptionEnabled} onCheckedChange={setEncryptionEnabled} />
                  <Label htmlFor="encryptionEnabled">Encryption</Label>
                </div>
              </div>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setIsDialogOpen(false)} disabled={isPending}>Cancel</Button>
            <Button onClick={handleSubmit} disabled={isPending}>
              {isPending ? "Saving..." : "Save"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
