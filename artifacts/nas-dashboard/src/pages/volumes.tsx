import { useListVolumes, useGetSystemVolumes } from "@workspace/api-client-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { HardDrive, Activity, Monitor, RefreshCw } from "lucide-react";
import { formatBytes } from "@/lib/format";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { useQueryClient } from "@tanstack/react-query";
import { getGetSystemVolumesQueryKey } from "@workspace/api-client-react";
import { PageToolbar, PageLoading, SectionLabel, DataPanel, PageEmpty } from "@/components/wac";

export default function Volumes() {
  const { data: volumes, isLoading } = useListVolumes();
  const { data: sysVolumes, isLoading: sysLoading, isFetching: sysFetching } = useGetSystemVolumes();
  const qc = useQueryClient();

  return (
    <div className="space-y-4">
      <PageToolbar description="Live disk information from the host OS and configured NAS storage volumes.">
        <Button
          variant="outline"
          size="sm"
          disabled={sysFetching}
          onClick={() => qc.invalidateQueries({ queryKey: getGetSystemVolumesQueryKey() })}
        >
          <RefreshCw className={`h-3.5 w-3.5 mr-1.5 ${sysFetching ? "animate-spin" : ""}`} />
          Refresh
        </Button>
      </PageToolbar>

      <section className="space-y-3">
        <SectionLabel icon={Monitor}>Host disks</SectionLabel>
        {sysLoading ? (
          <PageLoading message="Reading host disks…" />
        ) : !sysVolumes?.length ? (
          <PageEmpty title="Could not read host disk info" />
        ) : (
          <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
            {sysVolumes.map((vol, i) => {
              const pct = vol.totalBytes > 0 ? (vol.usedBytes / vol.totalBytes) * 100 : 0;
              return (
                <Card key={i} className="ds-widget border-0 shadow-sm">
                  <CardHeader className="py-2.5 px-4">
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2 min-w-0">
                        <HardDrive className="h-4 w-4 text-primary flex-shrink-0" />
                        <div className="min-w-0">
                          <CardTitle className="truncate">{vol.label || vol.mountPoint}</CardTitle>
                          <div className="text-[11px] font-mono text-muted-foreground truncate">{vol.device}</div>
                        </div>
                      </div>
                      <Badge variant="outline">{vol.fsType}</Badge>
                    </div>
                  </CardHeader>
                  <CardContent className="px-4 pb-4 space-y-2">
                    <div className="flex justify-between text-[12px] text-muted-foreground">
                      <span>{formatBytes(vol.usedBytes)} used</span>
                      <span>{formatBytes(vol.freeBytes)} free</span>
                    </div>
                    <Progress value={pct} />
                    <div className="text-[11px] text-right text-muted-foreground">
                      {pct.toFixed(1)}% of {formatBytes(vol.totalBytes)}
                    </div>
                  </CardContent>
                </Card>
              );
            })}
          </div>
        )}
      </section>

      <DataPanel title="Configured NAS volumes" icon={HardDrive}>
        {isLoading ? (
          <PageLoading message="Loading volumes…" />
        ) : volumes?.length === 0 ? (
          <PageEmpty title="No NAS volumes configured" description="Volumes registered in the database will appear here." />
        ) : (
          <div className="space-y-4">
            {volumes?.map((volume) => {
              const usagePercent = volume.totalBytes > 0 ? (volume.usedBytes / volume.totalBytes) * 100 : 0;
              return (
                <div key={volume.id} className="border border-border rounded-sm p-4 space-y-3">
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div className="flex items-center gap-3">
                      <div className="h-9 w-9 rounded-sm bg-accent flex items-center justify-center">
                        <HardDrive className="h-5 w-5 text-primary" />
                      </div>
                      <div>
                        <div className="text-[14px] font-semibold">{volume.name}</div>
                        <div className="text-[12px] font-mono text-muted-foreground">
                          {volume.device} · {volume.mountPoint}
                        </div>
                      </div>
                    </div>
                    <div className="flex flex-wrap items-center gap-1.5">
                      <Badge variant={volume.status === "healthy" ? "success" : "destructive"}>
                        {volume.status}
                      </Badge>
                      <Badge variant="outline">{volume.raidType}</Badge>
                      <Badge variant="secondary">{volume.fsType}</Badge>
                    </div>
                  </div>
                  <div>
                    <div className="flex justify-between text-[12px] mb-1.5">
                      <span className="font-medium">Usage</span>
                      <span className="text-muted-foreground">
                        {formatBytes(volume.usedBytes)} / {formatBytes(volume.totalBytes)} ({usagePercent.toFixed(1)}%)
                      </span>
                    </div>
                    <Progress value={usagePercent} />
                  </div>
                  <div className="grid grid-cols-3 gap-4 pt-2 border-t border-border/60">
                    <div>
                      <div className="text-[11px] text-muted-foreground uppercase tracking-wide mb-0.5">Free</div>
                      <div className="text-[13px] font-medium">{formatBytes(volume.freeBytes)}</div>
                    </div>
                    <div>
                      <div className="text-[11px] text-muted-foreground uppercase tracking-wide mb-0.5">Disks</div>
                      <div className="text-[13px] font-medium">{volume.diskCount} drives</div>
                    </div>
                    <div>
                      <div className="text-[11px] text-muted-foreground uppercase tracking-wide mb-0.5">Temperature</div>
                      <div className="text-[13px] font-medium flex items-center gap-1">
                        <Activity className="h-3 w-3 text-muted-foreground" />
                        {volume.temperature ? `${volume.temperature}°C` : "N/A"}
                      </div>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </DataPanel>
    </div>
  );
}
