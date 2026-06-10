import { useState } from "react";
import { useListGroups, useDeleteGroup, useCreateGroup, useUpdateGroup, getListGroupsQueryKey } from "@workspace/api-client-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Users2, Plus, Trash2, Edit } from "lucide-react";
import { useQueryClient } from "@tanstack/react-query";
import { useToast } from "@/hooks/use-toast";
import type { Group } from "@workspace/api-client-react/src/generated/api.schemas";

export default function Groups() {
  const { data: groups, isLoading } = useListGroups();
  const deleteGroup = useDeleteGroup();
  const createGroup = useCreateGroup();
  const updateGroup = useUpdateGroup();
  const queryClient = useQueryClient();
  const { toast } = useToast();

  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [editingGroup, setEditingGroup] = useState<Group | null>(null);

  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [members, setMembers] = useState("");

  const openCreateDialog = () => {
    setEditingGroup(null);
    setName("");
    setDescription("");
    setMembers("");
    setIsDialogOpen(true);
  };

  const openEditDialog = (group: Group) => {
    setEditingGroup(group);
    setName(group.name);
    setDescription(group.description || "");
    setMembers(group.members?.join(", ") || "");
    setIsDialogOpen(true);
  };

  const handleSubmit = () => {
    const data = {
      name,
      description,
      members: members.split(",").map((s) => s.trim()).filter(Boolean),
    };

    if (editingGroup) {
      updateGroup.mutate(
        { id: editingGroup.id, data },
        {
          onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: getListGroupsQueryKey() });
            setIsDialogOpen(false);
            toast({ title: "Group updated successfully" });
          },
          onError: (err: any) => {
            toast({ title: "Failed to update group", description: err.message, variant: "destructive" });
          },
        }
      );
    } else {
      createGroup.mutate(
        { data },
        {
          onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: getListGroupsQueryKey() });
            setIsDialogOpen(false);
            toast({ title: "Group created successfully" });
          },
          onError: (err: any) => {
            toast({ title: "Failed to create group", description: err.message, variant: "destructive" });
          },
        }
      );
    }
  };

  const handleDelete = (id: number) => {
    if (confirm("Are you sure you want to delete this group?")) {
      deleteGroup.mutate({ id }, {
        onSuccess: () => {
          queryClient.invalidateQueries({ queryKey: getListGroupsQueryKey() });
          toast({ title: "Group deleted" });
        },
        onError: (err: any) => {
          toast({ title: "Failed to delete group", description: err.message, variant: "destructive" });
        }
      });
    }
  };

  const isPending = createGroup.isPending || updateGroup.isPending;

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Group Management</h1>
          <p className="text-muted-foreground text-sm mt-1">Manage user groups.</p>
        </div>
        <Button onClick={openCreateDialog}>
          <Plus className="mr-2 h-4 w-4" />
          Create Group
        </Button>
      </div>

      <Card>
        <CardHeader className="flex flex-row items-center justify-between space-y-0">
          <CardTitle className="flex items-center gap-2">
            <Users2 className="h-5 w-5" />
            System Groups
          </CardTitle>
        </CardHeader>
        <CardContent>
          {isLoading ? (
            <div className="text-center py-4 text-muted-foreground">Loading groups...</div>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Name</TableHead>
                  <TableHead>Description</TableHead>
                  <TableHead>Members</TableHead>
                  <TableHead className="text-right">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {groups?.map((group) => (
                  <TableRow key={group.id}>
                    <TableCell className="font-medium">{group.name}</TableCell>
                    <TableCell className="text-muted-foreground">{group.description}</TableCell>
                    <TableCell>
                      {group.members && group.members.length > 0 ? (
                        <div className="max-w-[200px] truncate text-sm" title={group.members.join(", ")}>
                          {group.members.join(", ")}
                        </div>
                      ) : (
                        <span className="text-muted-foreground text-sm">None</span>
                      )}
                    </TableCell>
                    <TableCell className="text-right">
                      <Button variant="ghost" size="icon" onClick={() => openEditDialog(group)}>
                        <Edit className="h-4 w-4" />
                      </Button>
                      <Button variant="ghost" size="icon" onClick={() => handleDelete(group.id)}>
                        <Trash2 className="h-4 w-4 text-destructive" />
                      </Button>
                    </TableCell>
                  </TableRow>
                ))}
                {groups?.length === 0 && (
                  <TableRow>
                    <TableCell colSpan={4} className="text-center py-8 text-muted-foreground">
                      No groups found.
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
            <DialogTitle>{editingGroup ? "Edit Group" : "Create Group"}</DialogTitle>
          </DialogHeader>
          <div className="grid gap-4 py-4">
            <div className="grid grid-cols-4 items-center gap-4">
              <Label htmlFor="name" className="text-right">Name</Label>
              <Input id="name" value={name} onChange={(e) => setName(e.target.value)} className="col-span-3" />
            </div>
            <div className="grid grid-cols-4 items-center gap-4">
              <Label htmlFor="description" className="text-right">Description</Label>
              <Textarea id="description" value={description} onChange={(e) => setDescription(e.target.value)} className="col-span-3" />
            </div>
            <div className="grid grid-cols-4 items-center gap-4">
              <Label htmlFor="members" className="text-right">Members</Label>
              <Input id="members" value={members} onChange={(e) => setMembers(e.target.value)} placeholder="user1, user2" className="col-span-3" />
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
