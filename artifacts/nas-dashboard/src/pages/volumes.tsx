import { useListVolumes, useGetSystemVolumes } from "@workspace/api-client-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { HardDrive, Activity, Monitor, RefreshCw } from "lucide-react";
import { formatBytes } from "@/lib/format";
import { Progress } from "@/components/ui/progress";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { useQueryClient } from "@tanstack/react-query";
import { getGetSystemVolumesQueryKey } from "@workspace/api-client-react";

export default function Volumes() {
  const { data: volumes, isLoading } = useListVolumes();
  const { data: sysVolumes, isLoading: sysLoading, isFetching: sysFetching } = useGetSystemVolumes();
  const qc = useQueryClient();

  return (
    <div className="space-y-8">
      {/* ── Host Disks ── */}
      <section className="space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold tracking-tight">Storage Volumes</h1>
            <p className="text-muted-foreground text-sm mt-1">Live disk info from the host OS + configured NAS volumes.</p>
          </div>
          <Button
            variant="outline"
            size="sm"
            disabled={sysFetching}
            onClick={() => qc.invalidateQueries({ queryKey: getGetSystemVolumesQueryKey() })}
          >
            <RefreshCw className={`h-3.5 w-3.5 mr-1.5 ${sysFetching ? "animate-spin" : ""}`} />
            Refresh
          </Button>
        </div>

        <div className="flex items-center gap-2 text-sm text-muted-foreground font-medium">
          <Monitor className="h-4 w-4 text-primary" />
          Host Disks
        </div>

        {sysLoading ? (
          <div className="text-center py-6 text-muted-foreground">Reading host disks…</div>
        ) : !sysVolumes?.length ? (
          <div className="text-center py-6 text-muted-foreground border rounded-lg bg-card">Could not read host disk info.</div>
        ) : (
          <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
            {sysVolumes.map((vol, i) => {
              const pct = vol.totalBytes > 0 ? (vol.usedBytes / vol.totalBytes) * 100 : 0;
              const barColor = pct > 90 ? "bg-destructive" : pct > 70 ? "bg-yellow-500" : "bg-primary";
              return (
                <Card key={i} className="overflow-hidden">
                  <CardHeader className="pb-2 pt-4 px-4">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2 min-w-0">
                        <HardDrive className="h-4 w-4 text-primary flex-shrink-0" />
                        <div className="min-w-0">
                          <CardTitle className="text-sm font-semibold truncate">
                            {vol.label || vol.mountPoint}
                          </CardTitle>
                          <div className="text-xs font-mono text-muted-foreground truncate">{vol.device}</div>
                        </div>
                      </div>
                      <div className="flex items-center gap-1.5 flex-shrink-0 ml-2">
                        <Badge variant="outline" className="text-xs uppercase">{vol.fsType}</Badge>
                      </div>
                    </div>
                  </CardHeader>
                  <CardContent className="px-4 pb-4 space-y-2">
                    <div className="flex justify-between text-xs text-muted-foreground">
                      <span>{formatBytes(vol.usedBytes)} used</span>
                      <span>{formatBytes(vol.freeBytes)} free / {formatBytes(vol.totalBytes)}</span>
                    </div>
                    <div className="w-full h-2 bg-muted rounded-full overflow-hidden">
                      <div
                        className={`h-full rounded-full transition-all ${barColor}`}
                        style={{ width: `${Math.min(pct, 100)}%` }}
                      />
                    </div>
                    <div className="text-xs text-right text-muted-foreground">{pct.toFixed(1)}%</div>
                  </CardContent>
                </Card>
              );
            })}
          </div>
        )}
      </section>

      {/* ── NAS Volumes (DB) ── */}
      <section className="space-y-4">
        <div className="flex items-center gap-2 text-sm text-muted-foreground font-medium border-t pt-4">
          <HardDrive className="h-4 w-4 text-primary" />
          Configured NAS Volumes
        </div>

        {isLoading ? (
          <div className="text-center py-8 text-muted-foreground">Loading volumes…</div>
        ) : volumes?.length === 0 ? (
          <div className="text-center py-8 text-muted-foreground border rounded-lg bg-card">No NAS volumes configured.</div>
        ) : (
          <div className="grid gap-6">
            {volumes?.map((volume) => {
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
                      <Badge variant={volume.status === "healthy" ? "default" : "destructive"} className="capitalize">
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
                          {volume.temperature ? `${volume.temperature}°C` : "N/A"}
                        </div>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
}
