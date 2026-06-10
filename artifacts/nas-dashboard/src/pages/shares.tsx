import { useState } from "react";
import { useListShares, useDeleteShare, useCreateShare, useUpdateShare, useGetSystemVolumes, getListSharesQueryKey } from "@workspace/api-client-react";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { FolderGit2, Plus, Trash2, Edit, Lock, Unlock, Users as UsersIcon } from "lucide-react";
import { PageToolbar, DataPanel, PageLoading } from "@/components/wac";
import { formatBytes } from "@/lib/format";
import { useQueryClient } from "@tanstack/react-query";
import { useToast } from "@/hooks/use-toast";
import type { Share } from "@workspace/api-client-react/src/generated/api.schemas";

function buildDefaultPath(shareName: string, mountPoint = "C:\\"): string {
  const drive = mountPoint.replace(/\\$/, "");
  const safe = shareName.replace(/[<>:"/\\|?*]/g, "").trim() || "share";
  return `${drive}\\Shares\\${safe}`;
}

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

  // Form state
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
    setName("");
    setPath("");
    setProtocol("smb");
    setDescription("");
    setEnabled(true);
    setReadOnly(false);
    setGuestAccess(false);
    setAllowedUsers("");
    setAllowedGroups("");
    setDiskMount(sysVolumes?.[0]?.mountPoint ?? "C:\\");
    setIsDialogOpen(true);
  };

  const openEditDialog = (share: Share) => {
    setEditingShare(share);
    setName(share.name);
    setPath(share.path);
    setProtocol(share.protocol as any);
    setDescription(share.description || "");
    setEnabled(share.enabled);
    setReadOnly(share.readOnly);
    setGuestAccess(share.guestAccess);
    setAllowedUsers(share.allowedUsers?.join(", ") || "");
    setAllowedGroups(share.allowedGroups?.join(", ") || "");
    setIsDialogOpen(true);
  };

  const handleSubmit = () => {
    const data = {
      name,
      path,
      protocol,
      description,
      enabled,
      readOnly,
      guestAccess,
      allowedUsers: allowedUsers.split(",").map((s) => s.trim()).filter(Boolean),
      allowedGroups: allowedGroups.split(",").map((s) => s.trim()).filter(Boolean),
    };

    if (editingShare) {
      updateShare.mutate(
        { id: editingShare.id, data },
        {
          onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: getListSharesQueryKey() });
            setIsDialogOpen(false);
            toast({ title: "Share updated successfully" });
          },
          onError: (err: any) => {
            toast({ title: "Failed to update share", description: err.message, variant: "destructive" });
          },
        }
      );
    } else {
      createShare.mutate(
        { data },
        {
          onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: getListSharesQueryKey() });
            setIsDialogOpen(false);
            toast({ title: "Share created successfully" });
          },
          onError: (err: any) => {
            toast({ title: "Failed to create share", description: err.message, variant: "destructive" });
          },
        }
      );
    }
  };

  const handleDelete = (id: number) => {
    if (confirm("Are you sure you want to delete this share?")) {
      deleteShare.mutate({ id }, {
        onSuccess: () => {
          queryClient.invalidateQueries({ queryKey: getListSharesQueryKey() });
          toast({ title: "Share deleted" });
        },
        onError: (err: any) => {
          toast({ title: "Failed to delete share", description: err.message, variant: "destructive" });
        }
      });
    }
  };

  const isPending = createShare.isPending || updateShare.isPending;

  return (
    <div className="space-y-4">
      <PageToolbar description="Create real Windows SMB shares on your NAS disks — clients connect via \\hostname\sharename">
        <Button onClick={openCreateDialog}>
          <Plus className="mr-2 h-4 w-4" />
          Create share
        </Button>
      </PageToolbar>

      <DataPanel title="File shares" icon={FolderGit2}>
          {isLoading ? (
            <PageLoading message="Loading shares…" />
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Name</TableHead>
                  <TableHead>Disk path</TableHead>
                  <TableHead>Network path</TableHead>
                  <TableHead>Protocol</TableHead>
                  <TableHead>Access</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead>Usage</TableHead>
                  <TableHead className="text-right">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {shares?.map((share) => (
                  <TableRow key={share.id}>
                    <TableCell className="font-medium">{share.name}</TableCell>
                    <TableCell className="text-muted-foreground font-mono text-sm">{share.path}</TableCell>
                    <TableCell className="font-mono text-xs text-primary">
                      {share.uncPath ?? `\\\\${window.location.hostname}\\${share.name}`}
                    </TableCell>
                    <TableCell>
                      <Badge variant="outline" className="uppercase">{share.protocol}</Badge>
                    </TableCell>
                    <TableCell>
                      <div className="flex items-center gap-2">
                        {share.readOnly ? (
                          <Lock className="h-4 w-4 text-muted-foreground" title="Read Only" />
                        ) : (
                          <Unlock className="h-4 w-4 text-muted-foreground" title="Read/Write" />
                        )}
                        {share.guestAccess && (
                          <Badge variant="secondary" className="text-[10px]">Guest</Badge>
                        )}
                        <div className="flex items-center gap-1 text-xs text-muted-foreground" title="Allowed Users/Groups">
                          <UsersIcon className="h-3 w-3" />
                          {(share.allowedUsers?.length || 0) + (share.allowedGroups?.length || 0)}
                        </div>
                      </div>
                    </TableCell>
                    <TableCell>
                      <Badge variant={share.enabled ? "success" : "secondary"}>
                        {share.enabled ? "Enabled" : "Disabled"}
                      </Badge>
                    </TableCell>
                    <TableCell>{formatBytes(share.usedBytes || 0)}</TableCell>
                    <TableCell className="text-right">
                      <Button variant="ghost" size="icon" onClick={() => openEditDialog(share)}>
                        <Edit className="h-4 w-4" />
                      </Button>
                      <Button variant="ghost" size="icon" onClick={() => handleDelete(share.id)}>
                        <Trash2 className="h-4 w-4 text-destructive" />
                      </Button>
                    </TableCell>
                  </TableRow>
                ))}
                {shares?.length === 0 && (
                  <TableRow>
                    <TableCell colSpan={8} className="text-center py-8 text-muted-foreground">
                      No shares configured.
                    </TableCell>
                  </TableRow>
                )}
              </TableBody>
            </Table>
          )}
      </DataPanel>

      <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
        <DialogContent className="sm:max-w-[560px]">
          <DialogHeader>
            <DialogTitle>{editingShare ? "Edit share" : "Create share"}</DialogTitle>
          </DialogHeader>
          <div className="grid gap-4 px-4 py-4">
            <div className="grid grid-cols-4 items-center gap-4">
              <Label htmlFor="name" className="text-right">Share name</Label>
              <div className="col-span-3 space-y-1">
                <Input
                  id="name"
                  value={name}
                  onChange={(e) => {
                    setName(e.target.value);
                    if (!editingShare && !path) {
                      setPath(buildDefaultPath(e.target.value, diskMount));
                    }
                  }}
                  placeholder="Documents"
                />
                {name && (
                  <p className="text-[10px] text-muted-foreground font-mono">
                    Clients connect: \\{window.location.hostname}\{name}
                  </p>
                )}
              </div>
            </div>
            {!editingShare && sysVolumes && sysVolumes.length > 0 && (
              <div className="grid grid-cols-4 items-center gap-4">
                <Label className="text-right">Disk</Label>
                <div className="col-span-3">
                  <Select
                    value={diskMount}
                    onValueChange={(v) => {
                      setDiskMount(v);
                      if (name) setPath(buildDefaultPath(name, v));
                    }}
                  >
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {sysVolumes.map((vol) => (
                        <SelectItem key={vol.mountPoint} value={vol.mountPoint}>
                          {vol.label || vol.mountPoint} ({vol.mountPoint}) — {formatBytes(vol.freeBytes)} free
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              </div>
            )}
            <div className="grid grid-cols-4 items-center gap-4">
              <Label htmlFor="path" className="text-right">Folder on disk</Label>
              <div className="col-span-3 space-y-1">
                <Input
                  id="path"
                  value={path}
                  onChange={(e) => setPath(e.target.value)}
                  placeholder="C:\Shares\Documents"
                  className="font-mono text-sm"
                />
                <p className="text-[10px] text-muted-foreground">
                  Folder is created on the disk if missing. SMB share is registered in Windows.
                </p>
              </div>
            </div>
            <div className="grid grid-cols-4 items-center gap-4">
              <Label htmlFor="protocol" className="text-right">Protocol</Label>
              <div className="col-span-3">
                <Select value={protocol} onValueChange={(v: any) => setProtocol(v)}>
                  <SelectTrigger>
                    <SelectValue placeholder="Select protocol" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="smb">SMB</SelectItem>
                    <SelectItem value="nfs">NFS</SelectItem>
                    <SelectItem value="ftp">FTP</SelectItem>
                    <SelectItem value="sftp">SFTP</SelectItem>
                    <SelectItem value="all">All</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>
            <div className="grid grid-cols-4 items-center gap-4">
              <Label htmlFor="description" className="text-right">Description</Label>
              <Textarea id="description" value={description} onChange={(e) => setDescription(e.target.value)} className="col-span-3" />
            </div>
            
            <div className="grid grid-cols-4 items-center gap-4">
              <Label className="text-right">Options</Label>
              <div className="col-span-3 flex flex-col gap-3">
                <div className="flex items-center space-x-2">
                  <Switch id="enabled" checked={enabled} onCheckedChange={setEnabled} />
                  <Label htmlFor="enabled">Enabled</Label>
                </div>
                <div className="flex items-center space-x-2">
                  <Switch id="readOnly" checked={readOnly} onCheckedChange={setReadOnly} />
                  <Label htmlFor="readOnly">Read Only</Label>
                </div>
                <div className="flex items-center space-x-2">
                  <Switch id="guestAccess" checked={guestAccess} onCheckedChange={setGuestAccess} />
                  <Label htmlFor="guestAccess">Guest Access</Label>
                </div>
              </div>
            </div>

            <div className="grid grid-cols-4 items-center gap-4">
              <Label htmlFor="allowedUsers" className="text-right">Allowed Users</Label>
              <Input id="allowedUsers" value={allowedUsers} onChange={(e) => setAllowedUsers(e.target.value)} placeholder="user1, user2" className="col-span-3" />
            </div>
            <div className="grid grid-cols-4 items-center gap-4">
              <Label htmlFor="allowedGroups" className="text-right">Allowed Groups</Label>
              <Input id="allowedGroups" value={allowedGroups} onChange={(e) => setAllowedGroups(e.target.value)} placeholder="group1, group2" className="col-span-3" />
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
