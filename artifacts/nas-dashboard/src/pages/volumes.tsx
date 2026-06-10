import { useListVolumes } from "@workspace/api-client-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { HardDrive, Activity } from "lucide-react";
import { formatBytes } from "@/lib/format";
import { Progress } from "@/components/ui/progress";
import { Badge } from "@/components/ui/badge";

export default function Volumes() {
  const { data: volumes, isLoading } = useListVolumes();

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Storage Volumes</h1>
        <p className="text-muted-foreground text-sm mt-1">Monitor and manage storage arrays.</p>
      </div>

      <div className="grid gap-6">
        {isLoading ? (
          <div className="text-center py-8 text-muted-foreground">Loading volumes...</div>
        ) : volumes?.length === 0 ? (
          <div className="text-center py-8 text-muted-foreground border rounded-lg bg-card">No volumes configured.</div>
        ) : (
          volumes?.map((volume) => {
            const usagePercent = volume.totalBytes > 0 ? (volume.usedBytes / volume.totalBytes) * 100 : 0;
            return (
              <Card key={volume.id}>
                <CardHeader className="flex flex-row items-center justify-between pb-2">
                  <div className="flex items-center gap-3">
                    <div className="p-2 bg-primary/10 rounded-md">
                      <HardDrive className="h-6 w-6 text-primary" />
                    </div>
                    <div>
                      <CardTitle className="text-lg">{volume.name}</CardTitle>
                      <div className="text-sm font-mono text-muted-foreground mt-1">{volume.device} • {volume.mountPoint}</div>
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <Badge variant={volume.status === 'healthy' ? 'default' : 'destructive'} className="capitalize">
                      {volume.status}
                    </Badge>
                    <Badge variant="outline" className="uppercase">{volume.raidType}</Badge>
                    <Badge variant="secondary">{volume.fsType}</Badge>
                  </div>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div>
                    <div className="flex justify-between text-sm mb-2">
                      <span className="font-medium text-foreground">Usage</span>
                      <span className="text-muted-foreground">
                        {formatBytes(volume.usedBytes)} / {formatBytes(volume.totalBytes)} ({usagePercent.toFixed(1)}%)
                      </span>
                    </div>
                    <Progress value={usagePercent} className="h-2" />
                  </div>
                  
                  <div className="grid grid-cols-3 gap-4 pt-4 border-t">
                    <div>
                      <div className="text-xs text-muted-foreground uppercase tracking-wider mb-1">Free Space</div>
                      <div className="font-medium">{formatBytes(volume.freeBytes)}</div>
                    </div>
                    <div>
                      <div className="text-xs text-muted-foreground uppercase tracking-wider mb-1">Disks</div>
                      <div className="font-medium">{volume.diskCount} drives</div>
                    </div>
                    <div>
                      <div className="text-xs text-muted-foreground uppercase tracking-wider mb-1">Temperature</div>
                      <div className="font-medium flex items-center gap-1">
                        <Activity className="h-3 w-3 text-muted-foreground" />
                        {volume.temperature ? `${volume.temperature}°C` : 'N/A'}
                      </div>
                    </div>
                  </div>
                </CardContent>
              </Card>
            );
          })
        )}
      </div>
    </div>
  );
}