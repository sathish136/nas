import { useListNetworkInterfaces } from "@workspace/api-client-react";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Network, Activity } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { formatBytes } from "@/lib/format";
import { PageToolbar, PageLoading, DataPanel } from "@/components/wac";

export default function NetworkPage() {
  const { data: interfaces, isLoading } = useListNetworkInterfaces();

  return (
    <div className="space-y-4">
      <PageToolbar description="Network adapters, IP addresses, and traffic statistics for this server." />

      <DataPanel title="Interfaces" icon={Network}>
        {isLoading ? (
          <PageLoading message="Loading interfaces…" />
        ) : !interfaces?.length ? (
          <p className="text-[13px] text-muted-foreground py-8 text-center">No network interfaces found.</p>
        ) : (
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Interface</TableHead>
                <TableHead>Status</TableHead>
                <TableHead>IP address</TableHead>
                <TableHead>MAC address</TableHead>
                <TableHead>Speed</TableHead>
                <TableHead>Rx / Tx</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {interfaces.map((iface) => (
                <TableRow key={iface.id}>
                  <TableCell className="font-medium font-mono">{iface.name}</TableCell>
                  <TableCell>
                    <Badge variant={iface.status === "up" ? "success" : "secondary"}>
                      {iface.status}
                    </Badge>
                  </TableCell>
                  <TableCell className="font-mono">{iface.ipAddress}</TableCell>
                  <TableCell className="font-mono text-muted-foreground">{iface.macAddress}</TableCell>
                  <TableCell>{iface.speed}</TableCell>
                  <TableCell className="text-muted-foreground">
                    <div className="flex flex-col gap-0.5">
                      <span className="flex items-center gap-1 text-emerald-600">
                        <Activity className="h-3 w-3" /> {formatBytes(iface.rxBytes)}
                      </span>
                      <span className="flex items-center gap-1 text-primary">
                        <Activity className="h-3 w-3" /> {formatBytes(iface.txBytes)}
                      </span>
                    </div>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        )}
      </DataPanel>
    </div>
  );
}
