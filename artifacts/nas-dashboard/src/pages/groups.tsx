import { useState } from "react";
import { useListGroups, useDeleteGroup, useCreateGroup, useUpdateGroup, getListGroupsQueryKey } from "@workspace/api-client-react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Users2, Plus, Trash2, Edit } from "lucide-react";
import { PageToolbar, DataPanel, PageLoading, PageEmpty } from "@/components/wac";
import { useQueryClient } from "@tanstack/react-query";
import { useToast } from "@/hooks/use-toast";
import type { Group } from "@workspace/api-client-react";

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
    setEditingGroup(null); setName(""); setDescription(""); setMembers(""); setIsDialogOpen(true);
  };
  const openEditDialog = (group: Group) => {
    setEditingGroup(group); setName(group.name); setDescription(group.description || "");
    setMembers(group.members?.join(", ") || ""); setIsDialogOpen(true);
  };

  const handleSubmit = () => {
    const data = { name, description, members: members.split(",").map((s) => s.trim()).filter(Boolean) };
    if (editingGroup) {
      updateGroup.mutate({ id: editingGroup.id, data }, {
        onSuccess: () => { queryClient.invalidateQueries({ queryKey: getListGroupsQueryKey() }); setIsDialogOpen(false); toast({ title: "Group updated" }); },
        onError: (err: any) => toast({ title: "Failed to update group", description: err.message, variant: "destructive" }),
      });
    } else {
      createGroup.mutate({ data }, {
        onSuccess: () => { queryClient.invalidateQueries({ queryKey: getListGroupsQueryKey() }); setIsDialogOpen(false); toast({ title: "Group created" }); },
        onError: (err: any) => toast({ title: "Failed to create group", description: err.message, variant: "destructive" }),
      });
    }
  };

  const handleDelete = (id: number) => {
    if (confirm("Delete this group?")) {
      deleteGroup.mutate({ id }, {
        onSuccess: () => { queryClient.invalidateQueries({ queryKey: getListGroupsQueryKey() }); toast({ title: "Group deleted" }); },
        onError: (err: any) => toast({ title: "Failed to delete group", description: err.message, variant: "destructive" }),
      });
    }
  };

  const isPending = createGroup.isPending || updateGroup.isPending;

  return (
    <div className="space-y-4">
      <PageToolbar description="Organize users into groups for streamlined share and permission management.">
        <Button onClick={openCreateDialog}>
          <Plus className="mr-2 h-4 w-4" />
          Create group
        </Button>
      </PageToolbar>

      <DataPanel title="System groups" icon={Users2}>
        {isLoading ? (
          <PageLoading message="Loading groups…" />
        ) : groups?.length === 0 ? (
          <PageEmpty icon={Users2} title="No groups yet" description="Groups make it easier to assign permissions to multiple users." action={<Button onClick={openCreateDialog}><Plus className="mr-2 h-4 w-4" />Create group</Button>} />
        ) : (
          <div className="space-y-2">
            <div className="grid grid-cols-[auto_1fr_2fr_auto_auto] gap-4 px-4 py-2 text-[11px] font-bold uppercase tracking-wider text-muted-foreground bg-muted/50 rounded-lg">
              <div className="w-9" />
              <div>Group name</div>
              <div>Members</div>
              <div>Description</div>
              <div className="text-right">Actions</div>
            </div>
            {groups?.map((group) => (
              <div key={group.id} className="grid grid-cols-[auto_1fr_2fr_auto_auto] gap-4 items-center px-4 py-3 rounded-xl border border-card-border bg-card hover:bg-muted/20 transition-colors">
                <div className="w-9 h-9 rounded-lg nas-icon nas-icon-purple flex-shrink-0">
                  <Users2 className="h-4 w-4" />
                </div>
                <div>
                  <div className="text-[13px] font-semibold text-foreground">{group.name}</div>
                </div>
                <div>
                  {group.members && group.members.length > 0 ? (
                    <div className="flex flex-wrap gap-1">
                      {group.members.slice(0, 4).map((m) => (
                        <span key={m} className="text-[10px] px-1.5 py-0.5 rounded bg-muted text-muted-foreground font-medium">{m}</span>
                      ))}
                      {group.members.length > 4 && (
                        <span className="text-[10px] px-1.5 py-0.5 rounded bg-muted text-muted-foreground">+{group.members.length - 4} more</span>
                      )}
                    </div>
                  ) : (
                    <span className="text-[12px] text-muted-foreground">No members</span>
                  )}
                </div>
                <div className="text-[12px] text-muted-foreground max-w-[200px] truncate">{group.description || "—"}</div>
                <div className="flex items-center gap-1 justify-end">
                  <Button variant="ghost" size="icon" className="h-7 w-7" onClick={() => openEditDialog(group)}>
                    <Edit className="h-3.5 w-3.5" />
                  </Button>
                  <Button variant="ghost" size="icon" className="h-7 w-7 hover:text-destructive" onClick={() => handleDelete(group.id)}>
                    <Trash2 className="h-3.5 w-3.5" />
                  </Button>
                </div>
              </div>
            ))}
          </div>
        )}
      </DataPanel>

      <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
        <DialogContent className="sm:max-w-[420px]">
          <DialogHeader>
            <DialogTitle>{editingGroup ? "Edit group" : "Create group"}</DialogTitle>
          </DialogHeader>
          <div className="space-y-4 py-2">
            <div className="space-y-1.5">
              <Label>Group name</Label>
              <Input value={name} onChange={(e) => setName(e.target.value)} placeholder="media-users" />
            </div>
            <div className="space-y-1.5">
              <Label>Description</Label>
              <Textarea value={description} onChange={(e) => setDescription(e.target.value)} rows={2} placeholder="Optional description" />
            </div>
            <div className="space-y-1.5">
              <Label>Members</Label>
              <Input value={members} onChange={(e) => setMembers(e.target.value)} placeholder="user1, user2" />
              <p className="text-[11px] text-muted-foreground">Separate usernames with commas.</p>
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
