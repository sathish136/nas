import { useState } from "react";
import { useListShares, useDeleteShare, useCreateShare, useUpdateShare, useGetSystemVolumes, getListSharesQueryKey } from "@workspace/api-client-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { FolderGit2, Plus, Trash2, Edit, Lock, Unlock, Users as UsersIcon, Globe, Shield } from "lucide-react";
import { PageToolbar, DataPanel, PageLoading, PageEmpty } from "@/components/wac";
import { formatBytes } from "@/lib/format";
import { useQueryClient } from "@tanstack/react-query";
import { useToast } from "@/hooks/use-toast";
import type { Share } from "@workspace/api-client-react";
import { cn } from "@/lib/utils";

function buildDefaultPath(shareName: string, mountPoint = "C:\\"): string {
  const drive = mountPoint.replace(/\\$/, "");
  const safe = shareName.replace(/[<>:"/\\|?*]/g, "").trim() || "share";
  return `${drive}\\Shares\\${safe}`;
}

const PROTOCOL_COLORS: Record<string, string> = {
  smb: "bg-blue-100 text-blue-700 border-blue-200 dark:bg-blue-900/30 dark:text-blue-400 dark:border-blue-800/50",
  nfs: "bg-purple-100 text-purple-700 border-purple-200 dark:bg-purple-900/30 dark:text-purple-400 dark:border-purple-800/50",
  ftp: "bg-amber-100 text-amber-700 border-amber-200 dark:bg-amber-900/30 dark:text-amber-400 dark:border-amber-800/50",
  sftp: "bg-emerald-100 text-emerald-700 border-emerald-200 dark:bg-emerald-900/30 dark:text-emerald-400 dark:border-emerald-800/50",
  all: "bg-violet-100 text-violet-700 border-violet-200 dark:bg-violet-900/30 dark:text-violet-400 dark:border-violet-800/50",
};

export default function Shares() {
  const { data: shares, isLoading } = useListShares();
  const { data: sysVolumes } = useGetSystemVolumes();
  const deleteShare = useDeleteShare();
  const createShare = useCreateShare();
  const updateShare = useUpdateShare();
  const queryClient = useQueryClient();
  const { toast } = useToast();

  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [editingShare, setEditingShare] = useState<Share | null>(null);

  const [name, setName] = useState("");
  const [path, setPath] = useState("");
  const [protocol, setProtocol] = useState<"smb" | "nfs" | "ftp" | "sftp" | "all">("smb");
  const [description, setDescription] = useState("");
  const [enabled, setEnabled] = useState(true);
  const [readOnly, setReadOnly] = useState(false);
  const [guestAccess, setGuestAccess] = useState(false);
  const [allowedUsers, setAllowedUsers] = useState("");
  const [allowedGroups, setAllowedGroups] = useState("");
  const [diskMount, setDiskMount] = useState("C:\\");

  const openCreateDialog = () => {
    setEditingShare(null);
    setName(""); setPath(""); setProtocol("smb"); setDescription("");
    setEnabled(true); setReadOnly(false); setGuestAccess(false);
    setAllowedUsers(""); setAllowedGroups("");
    setDiskMount(sysVolumes?.[0]?.mountPoint ?? "C:\\");
    setIsDialogOpen(true);
  };

  const openEditDialog = (share: Share) => {
    setEditingShare(share);
    setName(share.name); setPath(share.path);
    setProtocol(share.protocol as any); setDescription(share.description || "");
    setEnabled(share.enabled); setReadOnly(share.readOnly);
    setGuestAccess(share.guestAccess);
    setAllowedUsers(share.allowedUsers?.join(", ") || "");
    setAllowedGroups(share.allowedGroups?.join(", ") || "");
    setIsDialogOpen(true);
  };

  const handleSubmit = () => {
    const data = {
      name, path, protocol, description, enabled, readOnly, guestAccess,
      allowedUsers: allowedUsers.split(",").map((s) => s.trim()).filter(Boolean),
      allowedGroups: allowedGroups.split(",").map((s) => s.trim()).filter(Boolean),
    };
    if (editingShare) {
      updateShare.mutate({ id: editingShare.id, data }, {
        onSuccess: () => { queryClient.invalidateQueries({ queryKey: getListSharesQueryKey() }); setIsDialogOpen(false); toast({ title: "Share updated" }); },
        onError: (err: any) => toast({ title: "Failed to update share", description: err.message, variant: "destructive" }),
      });
    } else {
      createShare.mutate({ data }, {
        onSuccess: () => { queryClient.invalidateQueries({ queryKey: getListSharesQueryKey() }); setIsDialogOpen(false); toast({ title: "Share created" }); },
        onError: (err: any) => toast({ title: "Failed to create share", description: err.message, variant: "destructive" }),
      });
    }
  };

  const handleDelete = (id: number) => {
    if (confirm("Delete this share?")) {
      deleteShare.mutate({ id }, {
        onSuccess: () => { queryClient.invalidateQueries({ queryKey: getListSharesQueryKey() }); toast({ title: "Share deleted" }); },
        onError: (err: any) => toast({ title: "Failed to delete share", description: err.message, variant: "destructive" }),
      });
    }
  };

  const isPending = createShare.isPending || updateShare.isPending;

  return (
    <div className="space-y-4">
      <PageToolbar description="Create and manage SMB, NFS, FTP, and SFTP file shares with access control.">
        <Button onClick={openCreateDialog}>
          <Plus className="mr-2 h-4 w-4" />
          Create share
        </Button>
      </PageToolbar>

      <DataPanel title="File shares" icon={FolderGit2}>
        {isLoading ? (
          <PageLoading message="Loading shares…" />
        ) : shares?.length === 0 ? (
          <PageEmpty
            icon={FolderGit2}
            title="No shares configured"
            description="Create your first file share to give clients network access."
            action={<Button onClick={openCreateDialog}><Plus className="mr-2 h-4 w-4" />Create share</Button>}
          />
        ) : (
          <div className="space-y-2">
            {/* Table header */}
            <div className="grid grid-cols-[2fr_2fr_1fr_auto_auto_auto] gap-4 px-4 py-2 text-[11px] font-bold uppercase tracking-wider text-muted-foreground bg-muted/50 rounded-lg">
              <div>Share name</div>
              <div>Path / UNC</div>
              <div>Protocol</div>
              <div>Access</div>
              <div>Status</div>
              <div className="text-right">Actions</div>
            </div>
            {shares?.map((share) => (
              <div key={share.id} className="grid grid-cols-[2fr_2fr_1fr_auto_auto_auto] gap-4 items-center px-4 py-3 rounded-xl border border-card-border bg-card hover:bg-muted/20 transition-colors">
                {/* Name */}
                <div>
                  <div className="flex items-center gap-2">
                    <div className="nas-icon nas-icon-blue h-8 w-8 rounded-lg flex-shrink-0">
                      <FolderGit2 className="h-4 w-4" />
                    </div>
                    <div>
                      <div className="text-[13px] font-semibold text-foreground">{share.name}</div>
                      {share.description && (
                        <div className="text-[11px] text-muted-foreground truncate max-w-[180px]">{share.description}</div>
                      )}
                    </div>
                  </div>
                </div>
                {/* Path */}
                <div className="min-w-0">
                  <div className="text-[11px] font-mono text-muted-foreground truncate">{share.path}</div>
                  <div className="text-[11px] font-mono text-primary truncate">
                    {`\\\\${window.location.hostname}\\${share.name}`}
                  </div>
                </div>
                {/* Protocol */}
                <div>
                  <span className={cn("inline-flex items-center text-[10px] font-bold uppercase px-2 py-0.5 rounded-md border", PROTOCOL_COLORS[share.protocol] ?? "")}>
                    {share.protocol}
                  </span>
                </div>
                {/* Access */}
                <div className="flex items-center gap-1.5">
                  {share.readOnly ? (
                    <span title="Read Only" className="nas-icon nas-icon-orange h-7 w-7 rounded-md">
                      <Lock className="h-3.5 w-3.5" />
                    </span>
                  ) : (
                    <span title="Read/Write" className="nas-icon nas-icon-green h-7 w-7 rounded-md">
                      <Unlock className="h-3.5 w-3.5" />
                    </span>
                  )}
                  {share.guestAccess && (
                    <span title="Guest access" className="nas-icon nas-icon-purple h-7 w-7 rounded-md">
                      <Globe className="h-3.5 w-3.5" />
                    </span>
                  )}
                  {((share.allowedUsers?.length || 0) + (share.allowedGroups?.length || 0)) > 0 && (
                    <span className="flex items-center gap-1 text-[11px] text-muted-foreground">
                      <UsersIcon className="h-3 w-3" />
                      {(share.allowedUsers?.length || 0) + (share.allowedGroups?.length || 0)}
                    </span>
                  )}
                </div>
                {/* Status */}
                <div>
                  <Badge variant={share.enabled ? "success" : "secondary"} className="text-[10px]">
                    {share.enabled ? "Active" : "Disabled"}
                  </Badge>
                </div>
                {/* Actions */}
                <div className="flex items-center gap-1 justify-end">
                  <Button variant="ghost" size="icon" className="h-7 w-7" onClick={() => openEditDialog(share)}>
                    <Edit className="h-3.5 w-3.5" />
                  </Button>
                  <Button variant="ghost" size="icon" className="h-7 w-7 hover:text-destructive" onClick={() => handleDelete(share.id)}>
                    <Trash2 className="h-3.5 w-3.5" />
                  </Button>
                </div>
              </div>
            ))}
          </div>
        )}
      </DataPanel>

      <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
        <DialogContent className="sm:max-w-[560px]">
          <DialogHeader>
            <DialogTitle>{editingShare ? "Edit share" : "Create share"}</DialogTitle>
          </DialogHeader>
          <div className="space-y-4 py-2 max-h-[70vh] overflow-y-auto">
            <div className="space-y-1.5">
              <Label>Share name</Label>
              <Input
                value={name}
                onChange={(e) => { setName(e.target.value); if (!editingShare && !path) setPath(buildDefaultPath(e.target.value, diskMount)); }}
                placeholder="Documents"
              />
              {name && <p className="text-[11px] text-muted-foreground font-mono">\\{window.location.hostname}\{name}</p>}
            </div>

            {!editingShare && sysVolumes && sysVolumes.length > 0 && (
              <div className="space-y-1.5">
                <Label>Disk</Label>
                <Select value={diskMount} onValueChange={(v) => { setDiskMount(v); if (name) setPath(buildDefaultPath(name, v)); }}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    {sysVolumes.map((vol) => (
                      <SelectItem key={vol.mountPoint} value={vol.mountPoint}>
                        {vol.label || vol.mountPoint} — {formatBytes(vol.freeBytes)} free
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            )}

            <div className="space-y-1.5">
              <Label>Folder path on disk</Label>
              <Input value={path} onChange={(e) => setPath(e.target.value)} placeholder="C:\Shares\Documents" className="font-mono text-sm" />
              <p className="text-[11px] text-muted-foreground">Folder is created automatically if missing.</p>
            </div>

            <div className="space-y-1.5">
              <Label>Protocol</Label>
              <Select value={protocol} onValueChange={(v: any) => setProtocol(v)}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="smb">SMB / CIFS</SelectItem>
                  <SelectItem value="nfs">NFS</SelectItem>
                  <SelectItem value="ftp">FTP</SelectItem>
                  <SelectItem value="sftp">SFTP</SelectItem>
                  <SelectItem value="all">All protocols</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-1.5">
              <Label>Description</Label>
              <Textarea value={description} onChange={(e) => setDescription(e.target.value)} rows={2} />
            </div>

            <div className="rounded-xl border border-border bg-muted/30 p-4 space-y-3">
              <p className="text-[12px] font-semibold text-foreground">Access options</p>
              <div className="space-y-2.5">
                {[
                  { id: "enabled", label: "Enabled", checked: enabled, onChange: setEnabled },
                  { id: "readOnly", label: "Read only", checked: readOnly, onChange: setReadOnly },
                  { id: "guestAccess", label: "Allow guest access", checked: guestAccess, onChange: setGuestAccess },
                ].map(({ id, label, checked, onChange }) => (
                  <div key={id} className="flex items-center justify-between">
                    <span className="text-[13px] text-foreground">{label}</span>
                    <Switch id={id} checked={checked} onCheckedChange={onChange} />
                  </div>
                ))}
              </div>
            </div>

            <div className="grid sm:grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <Label>Allowed users</Label>
                <Input value={allowedUsers} onChange={(e) => setAllowedUsers(e.target.value)} placeholder="user1, user2" />
              </div>
              <div className="space-y-1.5">
                <Label>Allowed groups</Label>
                <Input value={allowedGroups} onChange={(e) => setAllowedGroups(e.target.value)} placeholder="group1, group2" />
              </div>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setIsDialogOpen(false)} disabled={isPending}>Cancel</Button>
            <Button onClick={handleSubmit} disabled={isPending}>{isPending ? "Saving…" : "Save"}</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
