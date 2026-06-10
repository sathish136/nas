import { useState } from "react";
import { useListBackups, useDeleteBackup, useRunBackup, useCreateBackup, useUpdateBackup, getListBackupsQueryKey } from "@workspace/api-client-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { History, Plus, Trash2, Edit, Play, Loader2 } from "lucide-react";
import { formatDate, formatBytes } from "@/lib/format";
import { useQueryClient } from "@tanstack/react-query";
import { useToast } from "@/hooks/use-toast";
import type { BackupJob } from "@workspace/api-client-react/src/generated/api.schemas";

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
  const [sourcePath, setSourcePath] = useState("");
  const [destinationPath, setDestinationPath] = useState("");
  const [schedule, setSchedule] = useState("0 2 * * *");
  const [enabled, setEnabled] = useState(true);
  const [retentionDays, setRetentionDays] = useState(30);
  const [compressionEnabled, setCompressionEnabled] = useState(true);
  const [encryptionEnabled, setEncryptionEnabled] = useState(false);

  const openCreateDialog = () => {
    setEditingJob(null);
    setName("");
    setSourcePath("");
    setDestinationPath("");
    setSchedule("0 2 * * *");
    setEnabled(true);
    setRetentionDays(30);
    setCompressionEnabled(true);
    setEncryptionEnabled(false);
    setIsDialogOpen(true);
  };

  const openEditDialog = (job: BackupJob) => {
    setEditingJob(job);
    setName(job.name);
    setSourcePath(job.sourcePath);
    setDestinationPath(job.destinationPath);
    setSchedule(job.schedule);
    setEnabled(job.enabled);
    setRetentionDays(job.retentionDays);
    setCompressionEnabled(job.compressionEnabled);
    setEncryptionEnabled(job.encryptionEnabled);
    setIsDialogOpen(true);
  };

  const handleSubmit = () => {
    const data = {
      name,
      sourcePath,
      destinationPath,
      schedule,
      enabled,
      retentionDays: Number(retentionDays),
      compressionEnabled,
      encryptionEnabled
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
          onError: (err: any) => {
            toast({ title: "Failed to update backup job", description: err.message, variant: "destructive" });
          }
        }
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
          onError: (err: any) => {
            toast({ title: "Failed to create backup job", description: err.message, variant: "destructive" });
          }
        }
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
        onError: (err: any) => {
          toast({ title: "Failed to delete backup job", description: err.message, variant: "destructive" });
        }
      });
    }
  };

  const handleRun = (id: number) => {
    runBackup.mutate({ id }, {
      onSuccess: () => {
        queryClient.invalidateQueries({ queryKey: getListBackupsQueryKey() });
        toast({ title: "Backup job started" });
      },
      onError: (err: any) => {
        toast({ title: "Failed to start backup job", description: err.message, variant: "destructive" });
      }
    });
  };

  const isPending = createBackup.isPending || updateBackup.isPending;

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Backup Jobs</h1>
          <p className="text-muted-foreground text-sm mt-1">Manage scheduled backups and replication.</p>
        </div>
        <Button onClick={openCreateDialog}>
          <Plus className="mr-2 h-4 w-4" />
          Create Job
        </Button>
      </div>

      <Card>
        <CardHeader className="flex flex-row items-center justify-between space-y-0">
          <CardTitle className="flex items-center gap-2">
            <History className="h-5 w-5" />
            Backup Schedules
          </CardTitle>
        </CardHeader>
        <CardContent>
          {isLoading ? (
            <div className="text-center py-4 text-muted-foreground">Loading backups...</div>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Name</TableHead>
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
                    <TableCell className="font-mono text-xs">{job.schedule}</TableCell>
                    <TableCell className="text-sm text-muted-foreground">
                      <div className="max-w-[150px] truncate" title={job.sourcePath}>{job.sourcePath}</div>
                      <div className="max-w-[150px] truncate mt-1" title={job.destinationPath}>&rarr; {job.destinationPath}</div>
                    </TableCell>
                    <TableCell>
                      <Badge variant={job.status === 'success' ? 'default' : job.status === 'failed' ? 'destructive' : job.status === 'running' ? 'outline' : 'secondary'} className="capitalize">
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
                      <Button variant="ghost" size="icon" onClick={() => handleRun(job.id)} title="Run Now" disabled={job.status === 'running' || runBackup.isPending}>
                        {job.status === 'running' ? <Loader2 className="h-4 w-4 animate-spin" /> : <Play className="h-4 w-4" />}
                      </Button>
                      <Button variant="ghost" size="icon" onClick={() => openEditDialog(job)}>
                        <Edit className="h-4 w-4" />
                      </Button>
                      <Button variant="ghost" size="icon" onClick={() => handleDelete(job.id)} disabled={job.status === 'running'}>
                        <Trash2 className="h-4 w-4 text-destructive" />
                      </Button>
                    </TableCell>
                  </TableRow>
                ))}
                {backups?.length === 0 && (
                  <TableRow>
                    <TableCell colSpan={7} className="text-center py-8 text-muted-foreground">
                      No backup jobs configured.
                    </TableCell>
                  </TableRow>
                )}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>

      <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
        <DialogContent className="sm:max-w-[500px]">
          <DialogHeader>
            <DialogTitle>{editingJob ? "Edit Backup Job" : "Create Backup Job"}</DialogTitle>
          </DialogHeader>
          <div className="grid gap-4 py-4">
            <div className="grid grid-cols-4 items-center gap-4">
              <Label htmlFor="name" className="text-right">Name</Label>
              <Input id="name" value={name} onChange={(e) => setName(e.target.value)} className="col-span-3" />
            </div>
            <div className="grid grid-cols-4 items-center gap-4">
              <Label htmlFor="sourcePath" className="text-right">Source</Label>
              <Input id="sourcePath" value={sourcePath} onChange={(e) => setSourcePath(e.target.value)} placeholder="/volumes/main/data" className="col-span-3" />
            </div>
            <div className="grid grid-cols-4 items-center gap-4">
              <Label htmlFor="destinationPath" className="text-right">Destination</Label>
              <Input id="destinationPath" value={destinationPath} onChange={(e) => setDestinationPath(e.target.value)} placeholder="/volumes/backup/data" className="col-span-3" />
            </div>
            <div className="grid grid-cols-4 items-center gap-4">
              <Label htmlFor="schedule" className="text-right">Schedule</Label>
              <div className="col-span-3">
                <Input id="schedule" value={schedule} onChange={(e) => setSchedule(e.target.value)} placeholder="0 2 * * *" className="font-mono text-sm" />
                <p className="text-[10px] text-muted-foreground mt-1">Cron expression (e.g. 0 2 * * * for 2 AM daily)</p>
              </div>
            </div>
            <div className="grid grid-cols-4 items-center gap-4">
              <Label htmlFor="retentionDays" className="text-right">Retention</Label>
              <div className="col-span-3 flex items-center gap-2">
                <Input id="retentionDays" type="number" min={1} value={retentionDays} onChange={(e) => setRetentionDays(Number(e.target.value))} className="w-24" />
                <span className="text-sm text-muted-foreground">days</span>
              </div>
            </div>
            <div className="grid grid-cols-4 items-center gap-4">
              <Label className="text-right">Options</Label>
              <div className="col-span-3 flex flex-col gap-3">
                <div className="flex items-center space-x-2">
                  <Switch id="jobEnabled" checked={enabled} onCheckedChange={setEnabled} />
                  <Label htmlFor="jobEnabled">Enabled</Label>
                </div>
                <div className="flex flex-wrap gap-4 pt-2">
                  <div className="flex items-center space-x-2">
                    <Switch id="compressionEnabled" checked={compressionEnabled} onCheckedChange={setCompressionEnabled} />
                    <Label htmlFor="compressionEnabled" className="text-xs">Compression</Label>
                  </div>
                  <div className="flex items-center space-x-2">
                    <Switch id="encryptionEnabled" checked={encryptionEnabled} onCheckedChange={setEncryptionEnabled} />
                    <Label htmlFor="encryptionEnabled" className="text-xs">Encryption</Label>
                  </div>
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
