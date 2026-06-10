import { useListShares, useDeleteShare, getListSharesQueryKey } from "@workspace/api-client-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { FolderGit2, Plus, Trash2, Edit } from "lucide-react";
import { formatBytes } from "@/lib/format";
import { useQueryClient } from "@tanstack/react-query";

export default function Shares() {
  const { data: shares, isLoading } = useListShares();
  const deleteShare = useDeleteShare();
  const queryClient = useQueryClient();

  const handleDelete = (id: number) => {
    if (confirm("Are you sure you want to delete this share?")) {
      deleteShare.mutate({ id }, {
        onSuccess: () => {
          queryClient.invalidateQueries({ queryKey: getListSharesQueryKey() });
        }
      });
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Shares Management</h1>
          <p className="text-muted-foreground text-sm mt-1">Manage file shares and access permissions.</p>
        </div>
        <Button>
          <Plus className="mr-2 h-4 w-4" />
          Create Share
        </Button>
      </div>

      <Card>
        <CardHeader className="flex flex-row items-center justify-between space-y-0">
          <CardTitle className="flex items-center gap-2">
            <FolderGit2 className="h-5 w-5" />
            File Shares
          </CardTitle>
        </CardHeader>
        <CardContent>
          {isLoading ? (
            <div className="text-center py-4 text-muted-foreground">Loading shares...</div>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Name</TableHead>
                  <TableHead>Path</TableHead>
                  <TableHead>Protocol</TableHead>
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
                    <TableCell>
                      <Badge variant="outline" className="uppercase">{share.protocol}</Badge>
                    </TableCell>
                    <TableCell>
                      <Badge variant={share.enabled ? "default" : "secondary"}>
                        {share.enabled ? "Enabled" : "Disabled"}
                      </Badge>
                    </TableCell>
                    <TableCell>{formatBytes(share.usedBytes)}</TableCell>
                    <TableCell className="text-right">
                      <Button variant="ghost" size="icon">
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
                    <TableCell colSpan={6} className="text-center py-8 text-muted-foreground">
                      No shares configured.
                    </TableCell>
                  </TableRow>
                )}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>
    </div>
  );
}