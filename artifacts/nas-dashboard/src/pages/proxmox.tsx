import { useState } from "react";
import {
  useListProxmoxNodes,
  useCreateProxmoxNode,
  useUpdateProxmoxNode,
  useDeleteProxmoxNode,
  useSyncProxmoxNode,
  useListNodeProxmoxBackups,
} from "@workspace/api-client-react";
import type { ProxmoxNode, ProxmoxNodeInput } from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { getListProxmoxNodesQueryKey, getListNodeProxmoxBackupsQueryKey } from "@workspace/api-client-react";
import { PageToolbar, InfoBanner, PageLoading, PageEmpty, DataPanel } from "@/components/wac";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { useToast } from "@/hooks/use-toast";
import { formatBytes } from "@/lib/format";
import {
  Box,
  Plus,
  RefreshCw,
  Trash2,
  Edit2,
  ChevronDown,
  ChevronRight,
  Server,
  HardDrive,
  ExternalLink,
} from "lucide-react";
import { cn } from "@/lib/utils";

interface NodeFormValues {
  name: string;
  host: string;
  port: number;
  username: string;
  tokenId: string;
  tokenSecret: string;
  enabled: boolean;
  verifySSL: boolean;
}

const defaultForm: NodeFormValues = {
  name: "",
  host: "",
  port: 8006,
  username: "root@pam",
  tokenId: "",
  tokenSecret: "",
  enabled: true,
  verifySSL: false,
};

function NodeModal({
  open,
  onClose,
  initial,
  onSave,
  saving,
}: {
  open: boolean;
  onClose: () => void;
  initial?: Partial<NodeFormValues>;
  onSave: (v: NodeFormValues) => void;
  saving: boolean;
}) {
  const [form, setForm] = useState<NodeFormValues>({ ...defaultForm, ...initial });
  const set = (k: keyof NodeFormValues, v: unknown) =>
    setForm((f) => ({ ...f, [k]: v }));

  const isEdit = !!initial?.name;

  return (
    <Dialog open={open} onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="max-w-lg">
        <DialogHeader>
          <DialogTitle>{isEdit ? "Edit Proxmox Node" : "Add Proxmox Node"}</DialogTitle>
        </DialogHeader>

        <div className="space-y-4 py-2">
          {/* Connection */}
          <div className="rounded-xl border border-border bg-muted/20 p-4 space-y-4">
            <p className="text-[12px] font-semibold text-muted-foreground uppercase tracking-wide">Connection</p>
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <Label>Display name</Label>
                <Input
                  value={form.name}
                  onChange={(e) => set("name", e.target.value)}
                  placeholder="My Proxmox"
                />
              </div>
              <div className="space-y-1.5">
                <Label>Host / IP</Label>
                <Input
                  value={form.host}
                  onChange={(e) => set("host", e.target.value)}
                  placeholder="192.168.1.100"
                  className="font-mono"
                />
              </div>
              <div className="space-y-1.5">
                <Label>Port</Label>
                <Input
                  type="number"
                  value={form.port}
                  onChange={(e) => set("port", parseInt(e.target.value) || 8006)}
                />
                <p className="text-[11px] text-muted-foreground">Default: 8006</p>
              </div>
              <div className="space-y-1.5">
                <Label>Username</Label>
                <Input
                  value={form.username}
                  onChange={(e) => set("username", e.target.value)}
                  placeholder="root@pam"
                  className="font-mono"
                />
              </div>
            </div>
          </div>

          {/* API Token */}
          <div className="rounded-xl border border-border bg-muted/20 p-4 space-y-4">
            <div className="flex items-center justify-between">
              <p className="text-[12px] font-semibold text-muted-foreground uppercase tracking-wide">API Token</p>
              <a
                href={form.host ? `https://${form.host}:${form.port}/#v1:0:=datacenter:4:` : "#"}
                target="_blank"
                rel="noreferrer"
                className="text-[11px] text-primary hover:underline flex items-center gap-1"
                title="Open Proxmox UI to create token"
              >
                <ExternalLink className="h-3 w-3" /> Open Proxmox UI
              </a>
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <Label>Token ID</Label>
                <Input
                  value={form.tokenId}
                  onChange={(e) => set("tokenId", e.target.value)}
                  placeholder="backup-token"
                  className="font-mono"
                />
              </div>
              <div className="space-y-1.5">
                <Label>Token secret</Label>
                <Input
                  type="password"
                  value={form.tokenSecret}
                  onChange={(e) => set("tokenSecret", e.target.value)}
                  placeholder={isEdit ? "leave blank to keep" : "xxxxxxxx-xxxx-…"}
                  className="font-mono"
                />
              </div>
            </div>
            <p className="text-[11px] text-muted-foreground">
              Token needs <span className="font-mono bg-muted px-1.5 py-0.5 rounded text-foreground">Datastore.Audit</span> privilege in Datacenter → API Tokens.
            </p>
          </div>

          {/* Options */}
          <div className="flex items-center gap-6 pt-1">
            <div className="flex items-center gap-2">
              <Switch checked={form.enabled} onCheckedChange={(v) => set("enabled", v)} id="node-enabled" />
              <Label htmlFor="node-enabled" className="cursor-pointer">Enabled</Label>
            </div>
            <div className="flex items-center gap-2">
              <Switch checked={form.verifySSL} onCheckedChange={(v) => set("verifySSL", v)} id="node-ssl" />
              <Label htmlFor="node-ssl" className="cursor-pointer">Verify SSL</Label>
            </div>
          </div>
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={onClose}>Cancel</Button>
          <Button
            onClick={() => onSave(form)}
            disabled={saving || !form.name || !form.host || !form.tokenId}
          >
            {saving ? "Saving…" : "Save"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

function NodeBackups({ nodeId }: { nodeId: number }) {
  const { data: backups, isLoading } = useListNodeProxmoxBackups(nodeId);

  if (isLoading)
    return <div className="text-[13px] text-muted-foreground py-6 text-center">Loading backups…</div>;
  if (!backups?.length)
    return (
      <div className="text-[13px] text-muted-foreground py-6 text-center">
        No backups synced yet — click <strong>Sync Now</strong> above.
      </div>
    );

  return (
    <Table>
      <TableHeader>
        <TableRow>
          <TableHead>VM / CT</TableHead>
          <TableHead>Type</TableHead>
          <TableHead>Storage</TableHead>
          <TableHead>Size</TableHead>
          <TableHead>Backed up</TableHead>
          <TableHead>Notes</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {backups.map((b) => (
          <TableRow key={b.id}>
            <TableCell className="font-medium">
              {b.vmName}
              <span className="ml-1.5 text-[11px] text-muted-foreground font-mono">#{b.vmId}</span>
            </TableCell>
            <TableCell>
              <Badge
                variant={b.vmType === "qemu" ? "default" : "secondary"}
                className="uppercase text-[10px]"
              >
                {b.vmType}
              </Badge>
            </TableCell>
            <TableCell className="font-mono text-[11px]">{b.storage}</TableCell>
            <TableCell className="text-[12px]">{formatBytes(b.size)}</TableCell>
            <TableCell className="text-[12px]">{new Date(b.backupAt).toLocaleString()}</TableCell>
            <TableCell className="text-[12px] text-muted-foreground">{b.notes ?? "—"}</TableCell>
          </TableRow>
        ))}
      </TableBody>
    </Table>
  );
}

function NodeCard({ node }: { node: ProxmoxNode }) {
  const [expanded, setExpanded] = useState(false);
  const [editing, setEditing] = useState(false);
  const [syncing, setSyncing] = useState(false);
  const { toast } = useToast();
  const qc = useQueryClient();

  const updateNode = useUpdateProxmoxNode();
  const deleteNode = useDeleteProxmoxNode();
  const syncNode = useSyncProxmoxNode();

  const handleDelete = () => {
    if (!confirm(`Delete node "${node.name}"? This also removes all cached backups.`)) return;
    deleteNode.mutate(
      { id: node.id },
      {
        onSuccess: () => {
          qc.invalidateQueries({ queryKey: getListProxmoxNodesQueryKey() });
          toast({ title: "Node deleted" });
        },
        onError: () => toast({ title: "Delete failed", variant: "destructive" }),
      }
    );
  };

  const handleSync = () => {
    setSyncing(true);
    syncNode.mutate(
      { id: node.id },
      {
        onSuccess: (result) => {
          setSyncing(false);
          qc.invalidateQueries({ queryKey: getListProxmoxNodesQueryKey() });
          qc.invalidateQueries({ queryKey: getListNodeProxmoxBackupsQueryKey(node.id) });
          if (result.error) {
            toast({ title: "Sync failed", description: result.error, variant: "destructive" });
          } else {
            toast({ title: "Sync complete", description: `${result.added} new backups (${result.total} total)` });
            setExpanded(true);
          }
        },
        onError: (err) => {
          setSyncing(false);
          toast({ title: "Sync error", description: String(err), variant: "destructive" });
        },
      }
    );
  };

  const handleUpdate = (v: NodeFormValues) => {
    const payload: Record<string, unknown> = {
      name: v.name, host: v.host, port: v.port,
      username: v.username, tokenId: v.tokenId,
      enabled: v.enabled, verifySSL: v.verifySSL,
    };
    if (v.tokenSecret && !v.tokenSecret.startsWith("•")) payload.tokenSecret = v.tokenSecret;
    updateNode.mutate(
      { id: node.id, data: payload as Parameters<typeof updateNode.mutate>[0]["data"] },
      {
        onSuccess: () => {
          qc.invalidateQueries({ queryKey: getListProxmoxNodesQueryKey() });
          setEditing(false);
          toast({ title: "Node updated" });
        },
        onError: () => toast({ title: "Update failed", variant: "destructive" }),
      }
    );
  };

  return (
    <>
      <div className="nas-card overflow-hidden">
        <div className="nas-card-header">
          <div className="flex items-center gap-3">
            <div className={cn("nas-icon h-10 w-10 rounded-xl", node.enabled ? "nas-icon-blue" : "nas-icon-slate")}>
              <Server className="h-5 w-5" />
            </div>
            <div>
              <div className="text-[14px] font-semibold text-foreground">{node.name}</div>
              <div className="text-[11px] font-mono text-muted-foreground">
                {node.host}:{node.port} · {node.username}
              </div>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <Badge variant={node.enabled ? "success" : "secondary"}>
              {node.enabled ? "Enabled" : "Disabled"}
            </Badge>
            {node.lastSyncAt && (
              <span className="text-[11px] text-muted-foreground hidden sm:inline">
                Synced {new Date(node.lastSyncAt).toLocaleDateString()}
              </span>
            )}
            <Button size="sm" variant="outline" onClick={handleSync} disabled={syncing || !node.enabled}>
              <RefreshCw className={`h-3.5 w-3.5 mr-1.5 ${syncing ? "animate-spin" : ""}`} />
              {syncing ? "Syncing…" : "Sync Now"}
            </Button>
            <Button size="sm" variant="ghost" className="h-8 w-8 p-0" onClick={() => setEditing(true)}>
              <Edit2 className="h-3.5 w-3.5" />
            </Button>
            <Button size="sm" variant="ghost" className="h-8 w-8 p-0 hover:text-destructive" onClick={handleDelete}>
              <Trash2 className="h-3.5 w-3.5" />
            </Button>
            <Button size="sm" variant="ghost" className="h-8 w-8 p-0" onClick={() => setExpanded((e) => !e)}>
              {expanded ? <ChevronDown className="h-4 w-4" /> : <ChevronRight className="h-4 w-4" />}
            </Button>
          </div>
        </div>
        {expanded && (
          <div className="border-t border-border">
            <NodeBackups nodeId={node.id} />
          </div>
        )}
      </div>

      <NodeModal
        open={editing}
        onClose={() => setEditing(false)}
        initial={{ ...node, tokenSecret: "" }}
        onSave={handleUpdate}
        saving={updateNode.isPending}
      />
    </>
  );
}

export default function Proxmox() {
  const [adding, setAdding] = useState(false);
  const { data: nodes, isLoading } = useListProxmoxNodes();
  const createNode = useCreateProxmoxNode();
  const { toast } = useToast();
  const qc = useQueryClient();

  const handleCreate = (v: NodeFormValues) => {
    createNode.mutate(
      { data: v as ProxmoxNodeInput },
      {
        onSuccess: () => {
          qc.invalidateQueries({ queryKey: getListProxmoxNodesQueryKey() });
          setAdding(false);
          toast({ title: "Node added" });
        },
        onError: () => toast({ title: "Failed to add node", variant: "destructive" }),
      }
    );
  };

  return (
    <div className="space-y-4">
      <PageToolbar description="Connect Proxmox VE nodes and browse VM / CT backups.">
        <Button onClick={() => setAdding(true)}>
          <Plus className="h-4 w-4 mr-2" />
          Add node
        </Button>
      </PageToolbar>

      <InfoBanner icon={Box}>
        <span className="text-foreground font-medium">How it works: </span>
        Add a Proxmox node with an API token — create one in{" "}
        <span className="font-mono text-[11px] bg-card px-1.5 py-0.5 rounded border">
          Datacenter → API Tokens
        </span>
        . Click <strong>Sync Now</strong> to fetch backups. The token needs the{" "}
        <span className="font-mono text-[11px] bg-card px-1.5 py-0.5 rounded border">
          Datastore.Audit
        </span>{" "}
        privilege.
      </InfoBanner>

      {isLoading ? (
        <PageLoading message="Loading nodes…" />
      ) : nodes?.length === 0 ? (
        <PageEmpty
          icon={HardDrive}
          title="No Proxmox nodes configured"
          description="Add a node to start syncing VM and container backups."
          action={
            <Button onClick={() => setAdding(true)}>
              <Plus className="h-4 w-4 mr-2" />
              Add your first node
            </Button>
          }
        />
      ) : (
        <div className="space-y-3">
          {nodes?.map((node) => (
            <NodeCard key={node.id} node={node} />
          ))}
        </div>
      )}

      <NodeModal
        open={adding}
        onClose={() => setAdding(false)}
        onSave={handleCreate}
        saving={createNode.isPending}
      />
    </div>
  );
}
