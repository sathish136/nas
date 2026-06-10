import { useListNetworkInterfaces } from "@workspace/api-client-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Network, Activity } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { formatBytes } from "@/lib/format";

export default function NetworkPage() {
  const { data: interfaces, isLoading } = useListNetworkInterfaces();

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Network</h1>
        <p className="text-muted-foreground text-sm mt-1">Network interfaces and traffic.</p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Network className="h-5 w-5" />
            Interfaces
          </CardTitle>
        </CardHeader>
        <CardContent>
          {isLoading ? (
            <div className="text-center py-4 text-muted-foreground">Loading interfaces...</div>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Interface</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead>IP Address</TableHead>
                  <TableHead>MAC Address</TableHead>
                  <TableHead>Speed</TableHead>
                  <TableHead>Rx / Tx</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {interfaces?.map((iface) => (
                  <TableRow key={iface.id}>
                    <TableCell className="font-medium font-mono">{iface.name}</TableCell>
                    <TableCell>
                      <Badge variant={iface.status === 'up' ? "default" : "secondary"}>
                        {iface.status.toUpperCase()}
                      </Badge>
                    </TableCell>
                    <TableCell className="font-mono text-sm">{iface.ipAddress}</TableCell>
                    <TableCell className="font-mono text-sm text-muted-foreground">{iface.macAddress}</TableCell>
                    <TableCell>{iface.speed}</TableCell>
                    <TableCell className="text-sm text-muted-foreground">
                      <div className="flex flex-col gap-1">
                        <span className="flex items-center gap-1 text-green-500"><Activity className="h-3 w-3" /> {formatBytes(iface.rxBytes)}</span>
                        <span className="flex items-center gap-1 text-blue-500"><Activity className="h-3 w-3" /> {formatBytes(iface.txBytes)}</span>
                      </div>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>
    </div>
  );
}