import { useListVolumes, useGetSystemVolumes } from "@workspace/api-client-react";
import { HardDrive, Activity, Monitor, RefreshCw, Thermometer, Database } from "lucide-react";
import { formatBytes } from "@/lib/format";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { useQueryClient } from "@tanstack/react-query";
import { getGetSystemVolumesQueryKey } from "@workspace/api-client-react";
import { PageToolbar, PageLoading, SectionLabel, DataPanel, PageEmpty } from "@/components/wac";
import { cn } from "@/lib/utils";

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

      {/* Host disks */}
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
              const isWarn = pct > 80;
              const isDanger = pct > 90;
              return (
                <div key={i} className="nas-disk-card">
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-center gap-3 min-w-0">
                      <div className={cn(
                        "nas-icon h-10 w-10 rounded-xl flex-shrink-0",
                        isDanger ? "nas-icon-red" : isWarn ? "nas-icon-orange" : "nas-icon-blue"
                      )}>
                        <HardDrive className="h-5 w-5" />
                      </div>
                      <div className="min-w-0">
                        <div className="text-[13px] font-semibold text-foreground truncate">{vol.label || vol.mountPoint}</div>
                        <div className="text-[11px] font-mono text-muted-foreground truncate">{vol.device}</div>
                      </div>
                    </div>
                    <Badge variant="outline" className="flex-shrink-0 text-[10px]">{vol.fsType}</Badge>
                  </div>
                  <div className="space-y-1.5">
                    <div className="flex justify-between text-[12px]">
                      <span className="text-muted-foreground">{formatBytes(vol.usedBytes)} used</span>
                      <span className={cn("font-semibold font-mono", isDanger ? "text-red-600" : isWarn ? "text-amber-600" : "text-foreground")}>
                        {pct.toFixed(1)}%
                      </span>
                    </div>
                    <Progress
                      value={pct}
                      className={cn("h-2", isDanger && "[&>div]:bg-red-500", isWarn && !isDanger && "[&>div]:bg-amber-500")}
                    />
                    <div className="flex justify-between text-[11px] text-muted-foreground">
                      <span>{formatBytes(vol.freeBytes)} free</span>
                      <span>of {formatBytes(vol.totalBytes)}</span>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>

      {/* Configured NAS volumes */}
      <DataPanel title="Configured NAS volumes" icon={Database}>
        {isLoading ? (
          <PageLoading message="Loading volumes…" />
        ) : volumes?.length === 0 ? (
          <PageEmpty title="No NAS volumes configured" description="Volumes registered in the database will appear here." />
        ) : (
          <div className="space-y-3">
            {volumes?.map((volume) => {
              const usagePercent = volume.totalBytes > 0 ? (volume.usedBytes / volume.totalBytes) * 100 : 0;
              const isHealthy = volume.status === "healthy";
              return (
                <div key={volume.id} className="rounded-xl border border-border bg-card overflow-hidden">
                  {/* Header */}
                  <div className="flex flex-wrap items-center justify-between gap-3 px-4 py-3 border-b border-border/60 bg-muted/20">
                    <div className="flex items-center gap-3">
                      <div className={cn("nas-icon h-10 w-10 rounded-xl", isHealthy ? "nas-icon-blue" : "nas-icon-red")}>
                        <HardDrive className="h-5 w-5" />
                      </div>
                      <div>
                        <div className="text-[14px] font-semibold text-foreground">{volume.name}</div>
                        <div className="text-[11px] font-mono text-muted-foreground">
                          {volume.device} · {volume.mountPoint}
                        </div>
                      </div>
                    </div>
                    <div className="flex flex-wrap items-center gap-1.5">
                      <Badge variant={isHealthy ? "success" : "destructive"} className="capitalize">
                        {isHealthy ? "✓ Healthy" : "⚠ " + volume.status}
                      </Badge>
                      <Badge variant="outline">{volume.raidType}</Badge>
                      <Badge variant="secondary">{volume.fsType}</Badge>
                    </div>
                  </div>
                  {/* Body */}
                  <div className="px-4 py-3 space-y-3">
                    <div>
                      <div className="flex justify-between text-[12px] mb-1.5">
                        <span className="font-medium text-foreground">Storage usage</span>
                        <span className="text-muted-foreground font-mono">
                          {formatBytes(volume.usedBytes)} / {formatBytes(volume.totalBytes)} ({usagePercent.toFixed(1)}%)
                        </span>
                      </div>
                      <Progress value={usagePercent} className={usagePercent > 80 ? "[&>div]:bg-amber-500" : ""} />
                    </div>
                    <div className="grid grid-cols-3 gap-4 pt-1">
                      <div className="text-center">
                        <div className="text-[11px] text-muted-foreground uppercase tracking-wide mb-0.5">Free Space</div>
                        <div className="text-[13px] font-semibold text-foreground">{formatBytes(volume.freeBytes)}</div>
                      </div>
                      <div className="text-center border-x border-border/60">
                        <div className="text-[11px] text-muted-foreground uppercase tracking-wide mb-0.5">Drives</div>
                        <div className="text-[13px] font-semibold text-foreground">{volume.diskCount} drives</div>
                      </div>
                      <div className="text-center">
                        <div className="text-[11px] text-muted-foreground uppercase tracking-wide mb-0.5">Temperature</div>
                        <div className="text-[13px] font-semibold text-foreground flex items-center justify-center gap-1">
                          <Thermometer className="h-3 w-3 text-muted-foreground" />
                          {volume.temperature ? `${volume.temperature}°C` : "N/A"}
                        </div>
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
