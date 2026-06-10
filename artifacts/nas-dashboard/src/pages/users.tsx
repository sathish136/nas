import { useState } from "react";
import { useListUsers, useDeleteUser, useCreateUser, useUpdateUser, getListUsersQueryKey } from "@workspace/api-client-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Users, Plus, Trash2, Edit, Shield, UserCheck } from "lucide-react";
import { PageToolbar, DataPanel, PageLoading, PageEmpty } from "@/components/wac";
import { formatDate } from "@/lib/format";
import { useQueryClient } from "@tanstack/react-query";
import { useToast } from "@/hooks/use-toast";
import type { NasUser } from "@workspace/api-client-react";
import { cn } from "@/lib/utils";

const ROLE_STYLE: Record<string, string> = {
  admin: "bg-violet-100 text-violet-700 border-violet-200 dark:bg-violet-900/30 dark:text-violet-400 dark:border-violet-800/50",
  user: "bg-sky-100 text-sky-700 border-sky-200 dark:bg-sky-900/30 dark:text-sky-400 dark:border-sky-800/50",
  readonly: "bg-slate-100 text-slate-700 border-slate-200 dark:bg-slate-800 dark:text-slate-400 dark:border-slate-700/50",
};

export default function UsersPage() {
  const { data: users, isLoading } = useListUsers();
  const deleteUser = useDeleteUser();
  const createUser = useCreateUser();
  const updateUser = useUpdateUser();
  const queryClient = useQueryClient();
  const { toast } = useToast();

  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [editingUser, setEditingUser] = useState<NasUser | null>(null);

  const [username, setUsername] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [role, setRole] = useState<"admin" | "user" | "readonly">("user");
  const [enabled, setEnabled] = useState(true);
  const [smbEnabled, setSmbEnabled] = useState(true);
  const [nfsEnabled, setNfsEnabled] = useState(false);
  const [ftpEnabled, setFtpEnabled] = useState(false);
  const [groups, setGroups] = useState("");

  const openCreateDialog = () => {
    setEditingUser(null);
    setUsername(""); setEmail(""); setPassword(""); setRole("user");
    setEnabled(true); setSmbEnabled(true); setNfsEnabled(false); setFtpEnabled(false); setGroups("");
    setIsDialogOpen(true);
  };

  const openEditDialog = (user: NasUser) => {
    setEditingUser(user);
    setUsername(user.username); setEmail(user.email); setPassword("");
    setRole(user.role as any); setEnabled(user.enabled);
    setSmbEnabled(user.smbEnabled); setNfsEnabled(user.nfsEnabled); setFtpEnabled(user.ftpEnabled);
    setGroups(user.groups?.join(", ") || "");
    setIsDialogOpen(true);
  };

  const handleSubmit = () => {
    const data: any = {
      email, role, enabled, smbEnabled, nfsEnabled, ftpEnabled,
      groups: groups.split(",").map((s) => s.trim()).filter(Boolean),
    };
    if (password) data.password = password;

    if (editingUser) {
      updateUser.mutate({ id: editingUser.id, data }, {
        onSuccess: () => { queryClient.invalidateQueries({ queryKey: getListUsersQueryKey() }); setIsDialogOpen(false); toast({ title: "User updated" }); },
        onError: (err: any) => toast({ title: "Failed to update user", description: err.message, variant: "destructive" }),
      });
    } else {
      data.username = username;
      createUser.mutate({ data }, {
        onSuccess: () => { queryClient.invalidateQueries({ queryKey: getListUsersQueryKey() }); setIsDialogOpen(false); toast({ title: "User created" }); },
        onError: (err: any) => toast({ title: "Failed to create user", description: err.message, variant: "destructive" }),
      });
    }
  };

  const handleDelete = (id: number) => {
    if (confirm("Delete this user?")) {
      deleteUser.mutate({ id }, {
        onSuccess: () => { queryClient.invalidateQueries({ queryKey: getListUsersQueryKey() }); toast({ title: "User deleted" }); },
        onError: (err: any) => toast({ title: "Failed to delete user", description: err.message, variant: "destructive" }),
      });
    }
  };

  const isPending = createUser.isPending || updateUser.isPending;

  return (
    <div className="space-y-4">
      <PageToolbar description="Manage NAS user accounts, roles, and per-protocol access permissions.">
        <Button onClick={openCreateDialog}>
          <Plus className="mr-2 h-4 w-4" />
          Add user
        </Button>
      </PageToolbar>

      <DataPanel title="System users" icon={Users}>
        {isLoading ? (
          <PageLoading message="Loading users…" />
        ) : users?.length === 0 ? (
          <PageEmpty icon={Users} title="No users found" description="Add your first NAS user account." action={<Button onClick={openCreateDialog}><Plus className="mr-2 h-4 w-4" />Add user</Button>} />
        ) : (
          <div className="space-y-2">
            {/* Header */}
            <div className="grid grid-cols-[auto_1fr_1fr_auto_auto_auto_auto] gap-4 px-4 py-2 text-[11px] font-bold uppercase tracking-wider text-muted-foreground bg-muted/50 rounded-lg">
              <div className="w-8" />
              <div>Username</div>
              <div>Email</div>
              <div>Role</div>
              <div>Protocols</div>
              <div>Last login</div>
              <div className="text-right">Actions</div>
            </div>
            {users?.map((user) => (
              <div key={user.id} className="grid grid-cols-[auto_1fr_1fr_auto_auto_auto_auto] gap-4 items-center px-4 py-3 rounded-xl border border-card-border bg-card hover:bg-muted/20 transition-colors">
                {/* Avatar */}
                <div className="w-8 h-8 rounded-lg bg-primary/10 text-primary flex items-center justify-center text-[12px] font-bold uppercase">
                  {user.username.slice(0, 1)}
                </div>
                {/* Username */}
                <div>
                  <div className="text-[13px] font-semibold text-foreground flex items-center gap-1.5">
                    {user.username}
                    {!user.enabled && <span className="text-[10px] text-muted-foreground font-normal">(disabled)</span>}
                  </div>
                  {user.groups && user.groups.length > 0 && (
                    <div className="text-[11px] text-muted-foreground">{user.groups.join(", ")}</div>
                  )}
                </div>
                {/* Email */}
                <div className="text-[12px] text-muted-foreground truncate">{user.email || "—"}</div>
                {/* Role */}
                <div>
                  <span className={cn("inline-flex items-center text-[10px] font-bold capitalize px-2 py-0.5 rounded-md border", ROLE_STYLE[user.role] ?? "")}>
                    {user.role === "admin" && <Shield className="h-2.5 w-2.5 mr-1" />}
                    {user.role}
                  </span>
                </div>
                {/* Protocols */}
                <div className="flex gap-1">
                  {user.smbEnabled && <span className="text-[10px] font-bold px-1.5 py-0.5 rounded bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-400">SMB</span>}
                  {user.nfsEnabled && <span className="text-[10px] font-bold px-1.5 py-0.5 rounded bg-purple-100 text-purple-700 dark:bg-purple-900/30 dark:text-purple-400">NFS</span>}
                  {user.ftpEnabled && <span className="text-[10px] font-bold px-1.5 py-0.5 rounded bg-amber-100 text-amber-700 dark:bg-amber-900/30 dark:text-amber-400">FTP</span>}
                  {!user.smbEnabled && !user.nfsEnabled && !user.ftpEnabled && <span className="text-[11px] text-muted-foreground">None</span>}
                </div>
                {/* Last login */}
                <div className="text-[11px] text-muted-foreground whitespace-nowrap">{user.lastLogin ? formatDate(user.lastLogin) : "Never"}</div>
                {/* Actions */}
                <div className="flex items-center gap-1 justify-end">
                  <Button variant="ghost" size="icon" className="h-7 w-7" onClick={() => openEditDialog(user)}>
                    <Edit className="h-3.5 w-3.5" />
                  </Button>
                  <Button variant="ghost" size="icon" className="h-7 w-7 hover:text-destructive" onClick={() => handleDelete(user.id)}>
                    <Trash2 className="h-3.5 w-3.5" />
                  </Button>
                </div>
              </div>
            ))}
          </div>
        )}
      </DataPanel>

      <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
        <DialogContent className="sm:max-w-[460px]">
          <DialogHeader>
            <DialogTitle>{editingUser ? "Edit user" : "Create user"}</DialogTitle>
          </DialogHeader>
          <div className="space-y-4 py-2">
            {!editingUser && (
              <div className="space-y-1.5">
                <Label>Username</Label>
                <Input value={username} onChange={(e) => setUsername(e.target.value)} />
              </div>
            )}
            <div className="grid sm:grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <Label>Email</Label>
                <Input type="email" value={email} onChange={(e) => setEmail(e.target.value)} />
              </div>
              <div className="space-y-1.5">
                <Label>Password{editingUser ? " (blank = keep)" : ""}</Label>
                <Input type="password" value={password} onChange={(e) => setPassword(e.target.value)} />
              </div>
            </div>
            <div className="grid sm:grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <Label>Role</Label>
                <Select value={role} onValueChange={(v: any) => setRole(v)}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="admin">Admin</SelectItem>
                    <SelectItem value="user">User</SelectItem>
                    <SelectItem value="readonly">Read Only</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-1.5">
                <Label>Groups</Label>
                <Input value={groups} onChange={(e) => setGroups(e.target.value)} placeholder="group1, group2" />
              </div>
            </div>
            <div className="rounded-xl border border-border bg-muted/30 p-4 space-y-3">
              <p className="text-[12px] font-semibold text-foreground">Access settings</p>
              <div className="flex items-center justify-between">
                <span className="text-[13px] text-foreground">Account enabled</span>
                <Switch checked={enabled} onCheckedChange={setEnabled} />
              </div>
              <div className="border-t border-border/50 pt-3">
                <p className="text-[11px] text-muted-foreground mb-2.5 uppercase tracking-wide font-semibold">Protocol access</p>
                <div className="flex gap-6">
                  {[
                    { id: "smb", label: "SMB", checked: smbEnabled, onChange: setSmbEnabled },
                    { id: "nfs", label: "NFS", checked: nfsEnabled, onChange: setNfsEnabled },
                    { id: "ftp", label: "FTP", checked: ftpEnabled, onChange: setFtpEnabled },
                  ].map(({ id, label, checked, onChange }) => (
                    <div key={id} className="flex items-center gap-2">
                      <Switch id={id} checked={checked} onCheckedChange={onChange} />
                      <Label htmlFor={id} className="text-[12px] cursor-pointer">{label}</Label>
                    </div>
                  ))}
                </div>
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
