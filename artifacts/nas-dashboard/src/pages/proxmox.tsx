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
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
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
} from "lucide-react";

// ── Node form ──────────────────────────────────────────────────────────────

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

  return (
    <Dialog open={open} onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="max-w-lg">
        <DialogHeader>
          <DialogTitle>{initial?.name ? "Edit Proxmox Node" : "Add Proxmox Node"}</DialogTitle>
        </DialogHeader>
        <div className="grid gap-4 py-2">
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <Label>Display Name</Label>
              <Input value={form.name} onChange={(e) => set("name", e.target.value)} placeholder="My Proxmox" />
            </div>
            <div className="space-y-1.5">
              <Label>Host / IP</Label>
              <Input value={form.host} onChange={(e) => set("host", e.target.value)} placeholder="192.168.1.100" />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <Label>Port</Label>
              <Input type="number" value={form.port} onChange={(e) => set("port", parseInt(e.target.value) || 8006)} />
            </div>
            <div className="space-y-1.5">
              <Label>Username</Label>
              <Input value={form.username} onChange={(e) => set("username", e.target.value)} placeholder="root@pam" />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <Label>API Token ID</Label>
              <Input value={form.tokenId} onChange={(e) => set("tokenId", e.target.value)} placeholder="backup-token" />
            </div>
            <div className="space-y-1.5">
              <Label>API Token Secret</Label>
              <Input
                type="password"
                value={form.tokenSecret}
                onChange={(e) => set("tokenSecret", e.target.value)}
                placeholder={initial?.name ? "leave blank to keep" : "xxxxxxxx-xxxx-..."}
              />
            </div>
          </div>

          <div className="flex items-center gap-6 pt-1">
            <div className="flex items-center gap-2">
              <Switch checked={form.enabled} onCheckedChange={(v) => set("enabled", v)} id="node-enabled" />
              <Label htmlFor="node-enabled">Enabled</Label>
            </div>
            <div className="flex items-center gap-2">
              <Switch checked={form.verifySSL} onCheckedChange={(v) => set("verifySSL", v)} id="node-ssl" />
              <Label htmlFor="node-ssl">Verify SSL</Label>
            </div>
          </div>
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={onClose}>Cancel</Button>
          <Button onClick={() => onSave(form)} disabled={saving || !form.name || !form.host || !form.tokenId}>
            {saving ? "Saving…" : "Save"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

// ── Backup table for a single node ────────────────────────────────────────

function NodeBackups({ nodeId }: { nodeId: number }) {
  const { data: backups, isLoading } = useListNodeProxmoxBackups(nodeId);

  if (isLoading) return <div className="text-sm text-muted-foreground py-4 text-center">Loading backups…</div>;
  if (!backups?.length)
    return (
      <div className="text-sm text-muted-foreground py-4 text-center">
        No backups synced yet — click Sync Now above.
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
          <TableHead>Backed Up</TableHead>
          <TableHead>Notes</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {backups.map((b) => (
          <TableRow key={b.id}>
            <TableCell className="font-medium">
              {b.vmName}
              <span className="ml-1.5 text-xs text-muted-foreground font-mono">#{b.vmId}</span>
            </TableCell>
            <TableCell>
              <Badge variant={b.vmType === "qemu" ? "default" : "secondary"} className="uppercase text-xs">
                {b.vmType}
              </Badge>
            </TableCell>
            <TableCell className="font-mono text-xs">{b.storage}</TableCell>
            <TableCell>{formatBytes(b.size)}</TableCell>
            <TableCell className="text-sm">{new Date(b.backupAt).toLocaleString()}</TableCell>
            <TableCell className="text-sm text-muted-foreground">{b.notes ?? "—"}</TableCell>
          </TableRow>
        ))}
      </TableBody>
    </Table>
  );
}

// ── Node card ──────────────────────────────────────────────────────────────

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

  const handleSync = async () => {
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
            toast({ title: "Sync complete", description: `${result.added} new backups found (${result.total} total)` });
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
      <Card>
        <CardHeader className="pb-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="p-2 bg-primary/10 rounded-md">
                <Server className="h-5 w-5 text-primary" />
              </div>
              <div>
                <CardTitle className="text-base">{node.name}</CardTitle>
                <div className="text-xs font-mono text-muted-foreground mt-0.5">
                  {node.host}:{node.port} · {node.username}
                </div>
              </div>
            </div>
            <div className="flex items-center gap-2">
              <Badge variant={node.enabled ? "default" : "secondary"}>
                {node.enabled ? "Enabled" : "Disabled"}
              </Badge>
              {node.lastSyncAt && (
                <span className="text-xs text-muted-foreground hidden sm:inline">
                  Synced {new Date(node.lastSyncAt).toLocaleDateString()}
                </span>
              )}
              <Button size="sm" variant="outline" onClick={handleSync} disabled={syncing || !node.enabled}>
                <RefreshCw className={`h-3.5 w-3.5 mr-1.5 ${syncing ? "animate-spin" : ""}`} />
                {syncing ? "Syncing…" : "Sync Now"}
              </Button>
              <Button size="sm" variant="ghost" onClick={() => setEditing(true)}>
                <Edit2 className="h-3.5 w-3.5" />
              </Button>
              <Button size="sm" variant="ghost" onClick={handleDelete} className="text-destructive hover:text-destructive">
                <Trash2 className="h-3.5 w-3.5" />
              </Button>
              <Button size="sm" variant="ghost" onClick={() => setExpanded((e) => !e)}>
                {expanded ? <ChevronDown className="h-4 w-4" /> : <ChevronRight className="h-4 w-4" />}
              </Button>
            </div>
          </div>
        </CardHeader>
        {expanded && (
          <CardContent className="pt-0 border-t">
            <NodeBackups nodeId={node.id} />
          </CardContent>
        )}
      </Card>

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

// ── Page ──────────────────────────────────────────────────────────────────

export default function Proxmox() {
  const [adding, setAdding] = useState(false);
  const { data: nodes, isLoading } = useListProxmoxNodes();
  const createNode = useCreateProxmoxNode();
  const { toast } = useToast();
  const qc = useQueryClient();

  const handleCreate = (v: NodeFormValues) => {
    createNode.mutate(v as ProxmoxNodeInput, {
      onSuccess: () => {
        qc.invalidateQueries({ queryKey: getListProxmoxNodesQueryKey() });
        setAdding(false);
        toast({ title: "Node added" });
      },
      onError: () => toast({ title: "Failed to add node", variant: "destructive" }),
    });
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Proxmox Backup</h1>
          <p className="text-muted-foreground text-sm mt-1">
            Connect Proxmox VE nodes and browse VM / CT backups.
          </p>
        </div>
        <Button onClick={() => setAdding(true)}>
          <Plus className="h-4 w-4 mr-2" />
          Add Node
        </Button>
      </div>

      {/* Info banner */}
      <Card className="border-primary/30 bg-accent/40">
        <CardContent className="py-3 px-4 flex items-start gap-3 text-sm">
          <Box className="h-4 w-4 text-primary mt-0.5 flex-shrink-0" />
          <div className="text-muted-foreground">
            <span className="text-foreground font-medium">How it works: </span>
            Add a Proxmox node with an API token (create one in{" "}
            <span className="font-mono text-xs bg-muted px-1 py-0.5 rounded">
              Datacenter → API Tokens
            </span>
            ). Click <strong>Sync Now</strong> to fetch backup files from all storage pools.
            Token needs at minimum <span className="font-mono text-xs bg-muted px-1 py-0.5 rounded">Datastore.Audit</span> privilege.
          </div>
        </CardContent>
      </Card>

      {/* Node list */}
      {isLoading ? (
        <div className="text-center py-12 text-muted-foreground">Loading nodes…</div>
      ) : nodes?.length === 0 ? (
        <div className="text-center py-12 border rounded-lg bg-card">
          <HardDrive className="h-10 w-10 text-muted-foreground mx-auto mb-3" />
          <p className="text-muted-foreground">No Proxmox nodes configured.</p>
          <Button variant="outline" className="mt-4" onClick={() => setAdding(true)}>
            <Plus className="h-4 w-4 mr-2" />
            Add your first node
          </Button>
        </div>
      ) : (
        <div className="space-y-4">
          {nodes?.map((node) => <NodeCard key={node.id} node={node} />)}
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
