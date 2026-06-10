import { useState } from "react";
import { useListUsers, useDeleteUser, useCreateUser, useUpdateUser, getListUsersQueryKey } from "@workspace/api-client-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Users, Plus, Trash2, Edit } from "lucide-react";
import { formatDate } from "@/lib/format";
import { useQueryClient } from "@tanstack/react-query";
import { useToast } from "@/hooks/use-toast";
import type { NasUser } from "@workspace/api-client-react/src/generated/api.schemas";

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
    setUsername("");
    setEmail("");
    setPassword("");
    setRole("user");
    setEnabled(true);
    setSmbEnabled(true);
    setNfsEnabled(false);
    setFtpEnabled(false);
    setGroups("");
    setIsDialogOpen(true);
  };

  const openEditDialog = (user: NasUser) => {
    setEditingUser(user);
    setUsername(user.username);
    setEmail(user.email);
    setPassword(""); // Leave blank to keep current
    setRole(user.role as any);
    setEnabled(user.enabled);
    setSmbEnabled(user.smbEnabled);
    setNfsEnabled(user.nfsEnabled);
    setFtpEnabled(user.ftpEnabled);
    setGroups(user.groups?.join(", ") || "");
    setIsDialogOpen(true);
  };

  const handleSubmit = () => {
    const data: any = {
      email,
      role,
      enabled,
      smbEnabled,
      nfsEnabled,
      ftpEnabled,
      groups: groups.split(",").map((s) => s.trim()).filter(Boolean),
    };

    if (password) {
      data.password = password;
    }

    if (editingUser) {
      updateUser.mutate(
        { id: editingUser.id, data },
        {
          onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: getListUsersQueryKey() });
            setIsDialogOpen(false);
            toast({ title: "User updated successfully" });
          },
          onError: (err: any) => {
            toast({ title: "Failed to update user", description: err.message, variant: "destructive" });
          },
        }
      );
    } else {
      data.username = username; // username is only required on create
      createUser.mutate(
        { data },
        {
          onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: getListUsersQueryKey() });
            setIsDialogOpen(false);
            toast({ title: "User created successfully" });
          },
          onError: (err: any) => {
            toast({ title: "Failed to create user", description: err.message, variant: "destructive" });
          },
        }
      );
    }
  };

  const handleDelete = (id: number) => {
    if (confirm("Are you sure you want to delete this user?")) {
      deleteUser.mutate({ id }, {
        onSuccess: () => {
          queryClient.invalidateQueries({ queryKey: getListUsersQueryKey() });
          toast({ title: "User deleted" });
        },
        onError: (err: any) => {
          toast({ title: "Failed to delete user", description: err.message, variant: "destructive" });
        }
      });
    }
  };

  const isPending = createUser.isPending || updateUser.isPending;

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">User Management</h1>
          <p className="text-muted-foreground text-sm mt-1">Manage users, roles, and access permissions.</p>
        </div>
        <Button onClick={openCreateDialog}>
          <Plus className="mr-2 h-4 w-4" />
          Create User
        </Button>
      </div>

      <Card>
        <CardHeader className="flex flex-row items-center justify-between space-y-0">
          <CardTitle className="flex items-center gap-2">
            <Users className="h-5 w-5" />
            System Users
          </CardTitle>
        </CardHeader>
        <CardContent>
          {isLoading ? (
            <div className="text-center py-4 text-muted-foreground">Loading users...</div>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Username</TableHead>
                  <TableHead>Email</TableHead>
                  <TableHead>Role</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead>Protocols</TableHead>
                  <TableHead>Last Login</TableHead>
                  <TableHead className="text-right">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {users?.map((user) => (
                  <TableRow key={user.id}>
                    <TableCell className="font-medium">{user.username}</TableCell>
                    <TableCell className="text-muted-foreground">{user.email}</TableCell>
                    <TableCell>
                      <Badge variant={user.role === 'admin' ? 'default' : 'secondary'} className="capitalize">
                        {user.role}
                      </Badge>
                    </TableCell>
                    <TableCell>
                      <Badge variant={user.enabled ? "default" : "secondary"}>
                        {user.enabled ? "Active" : "Disabled"}
                      </Badge>
                    </TableCell>
                    <TableCell>
                      <div className="flex gap-1">
                        {user.smbEnabled && <Badge variant="outline" className="text-[10px]">SMB</Badge>}
                        {user.nfsEnabled && <Badge variant="outline" className="text-[10px]">NFS</Badge>}
                        {user.ftpEnabled && <Badge variant="outline" className="text-[10px]">FTP</Badge>}
                      </div>
                    </TableCell>
                    <TableCell className="text-muted-foreground">{formatDate(user.lastLogin || "")}</TableCell>
                    <TableCell className="text-right">
                      <Button variant="ghost" size="icon" onClick={() => openEditDialog(user)}>
                        <Edit className="h-4 w-4" />
                      </Button>
                      <Button variant="ghost" size="icon" onClick={() => handleDelete(user.id)}>
                        <Trash2 className="h-4 w-4 text-destructive" />
                      </Button>
                    </TableCell>
                  </TableRow>
                ))}
                {users?.length === 0 && (
                  <TableRow>
                    <TableCell colSpan={7} className="text-center py-8 text-muted-foreground">
                      No users found.
                    </TableCell>
                  </TableRow>
                )}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>

      <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
        <DialogContent className="sm:max-w-[425px]">
          <DialogHeader>
            <DialogTitle>{editingUser ? "Edit User" : "Create User"}</DialogTitle>
          </DialogHeader>
          <div className="grid gap-4 py-4">
            <div className="grid grid-cols-4 items-center gap-4">
              <Label htmlFor="username" className="text-right">Username</Label>
              <Input id="username" value={username} onChange={(e) => setUsername(e.target.value)} disabled={!!editingUser} className="col-span-3" />
            </div>
            <div className="grid grid-cols-4 items-center gap-4">
              <Label htmlFor="email" className="text-right">Email</Label>
              <Input id="email" type="email" value={email} onChange={(e) => setEmail(e.target.value)} className="col-span-3" />
            </div>
            <div className="grid grid-cols-4 items-center gap-4">
              <Label htmlFor="password" className="text-right">Password</Label>
              <Input id="password" type="password" value={password} onChange={(e) => setPassword(e.target.value)} placeholder={editingUser ? "Leave blank to keep current" : ""} className="col-span-3" />
            </div>
            <div className="grid grid-cols-4 items-center gap-4">
              <Label htmlFor="role" className="text-right">Role</Label>
              <div className="col-span-3">
                <Select value={role} onValueChange={(v: any) => setRole(v)}>
                  <SelectTrigger>
                    <SelectValue placeholder="Select role" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="admin">Admin</SelectItem>
                    <SelectItem value="user">User</SelectItem>
                    <SelectItem value="readonly">Read Only</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>
            <div className="grid grid-cols-4 items-center gap-4">
              <Label className="text-right">Access</Label>
              <div className="col-span-3 flex flex-col gap-3">
                <div className="flex items-center space-x-2">
                  <Switch id="userEnabled" checked={enabled} onCheckedChange={setEnabled} />
                  <Label htmlFor="userEnabled">Account Enabled</Label>
                </div>
                <div className="flex flex-wrap gap-4 pt-2">
                  <div className="flex items-center space-x-2">
                    <Switch id="smbEnabled" checked={smbEnabled} onCheckedChange={setSmbEnabled} />
                    <Label htmlFor="smbEnabled" className="text-xs">SMB</Label>
                  </div>
                  <div className="flex items-center space-x-2">
                    <Switch id="nfsEnabled" checked={nfsEnabled} onCheckedChange={setNfsEnabled} />
                    <Label htmlFor="nfsEnabled" className="text-xs">NFS</Label>
                  </div>
                  <div className="flex items-center space-x-2">
                    <Switch id="ftpEnabled" checked={ftpEnabled} onCheckedChange={setFtpEnabled} />
                    <Label htmlFor="ftpEnabled" className="text-xs">FTP</Label>
                  </div>
                </div>
              </div>
            </div>
            <div className="grid grid-cols-4 items-center gap-4">
              <Label htmlFor="groups" className="text-right">Groups</Label>
              <Input id="groups" value={groups} onChange={(e) => setGroups(e.target.value)} placeholder="group1, group2" className="col-span-3" />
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
