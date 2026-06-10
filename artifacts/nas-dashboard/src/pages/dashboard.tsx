import {
  useGetDashboardStats,
  useGetDashboardActivity,
  useGetBackupSummary,
  useGetSystemVolumes,
  useListNetworkInterfaces,
} from "@workspace/api-client-react";
import { formatBytes, formatDate } from "@/lib/format";
import { Progress } from "@/components/ui/progress";
import { Badge } from "@/components/ui/badge";
import {
  Activity,
  AlertCircle,
  HardDrive,
  Network,
  Clock,
  ShieldCheck,
  Info,
  History,
  Server,
  Cpu,
  MemoryStick,
  FolderGit2,
  Users,
} from "lucide-react";
import {
  PageLoading,
  DataPanel,
  KpiBox,
  ActivityRow,
  DetailRow,
  HealthBadge,
} from "@/components/wac";

export default function Dashboard() {
  const { data: stats, isLoading: statsLoading } = useGetDashboardStats();
  const { data: activities, isLoading: activityLoading } = useGetDashboardActivity();
  const { data: backupSummary, isLoading: summaryLoading } = useGetBackupSummary();
  const { data: sysVolumes } = useGetSystemVolumes();
  const { data: interfaces } = useListNetworkInterfaces();

  if (statsLoading || activityLoading || summaryLoading) {
    return <PageLoading message="Loading server overview…" />;
  }

  if (!stats) return null;

  const storagePct = stats.totalStorage > 0 ? (stats.usedStorage / stats.totalStorage) * 100 : 0;
  const memPct = stats.memoryPercent;
  const cpuPct = stats.cpuPercent;

  const healthStatus =
    storagePct > 90 || memPct > 90 ? "error" : storagePct > 75 || memPct > 80 || cpuPct > 85 ? "warn" : "ok";

  const severityIcon = (severity: string) => {
    switch (severity) {
      case "warn": return { Icon: AlertCircle, className: "ds-icon-orange" };
      case "error": return { Icon: AlertCircle, className: "ds-icon-red" };
      case "success": return { Icon: ShieldCheck, className: "ds-icon-green" };
      default: return { Icon: Info, className: "ds-icon-blue" };
    }
  };

  return (
    <div className="space-y-4">
      {/* Status strip */}
      <div className="flex flex-wrap items-center justify-between gap-3 p-4 rounded-xl border border-border bg-card shadow-sm">
        <div className="flex items-center gap-4">
          <HealthBadge status={healthStatus} />
          <div className="h-4 w-px bg-border hidden sm:block" />
          <div className="flex items-center gap-2 text-[13px] text-muted-foreground">
            <Clock className="h-4 w-4" />
            Uptime: <span className="font-semibold text-foreground">{stats.uptime}</span>
          </div>
        </div>
        <div className="flex flex-wrap gap-2">
          <Badge variant="outline">{stats.diskCount ?? 0} volumes</Badge>
          <Badge variant="outline">{stats.enabledShares ?? stats.totalShares} shares</Badge>
          <Badge variant="outline">{stats.activeConnections} SMB sessions</Badge>
        </div>
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        {/* Server information — WAC style */}
        <DataPanel title="Server information" icon={Server}>
          <div className="ds-detail-grid">
            <DetailRow label="Computer name" value={stats.hostname ?? "—"} />
            <DetailRow label="Operating system" value={stats.osName ?? "—"} />
            <DetailRow label="OS version" value={stats.osVersion ?? "—"} />
            <DetailRow label="Architecture" value={stats.architecture ?? "—"} />
            <DetailRow label="Primary IP" value={stats.primaryIp ?? "—"} />
            <DetailRow label="Platform" value={stats.platform ?? "—"} />
            <DetailRow label="Processor" value={stats.cpuModel ?? "—"} />
            <DetailRow label="Logical processors" value={stats.cpuCount ?? "—"} />
          </div>
        </DataPanel>

        {/* Performance */}
        <DataPanel title="Performance" icon={Activity}>
          <div className="space-y-5">
            <div>
              <div className="flex items-center justify-between mb-2">
                <div className="flex items-center gap-2 text-[13px] font-medium">
                  <Cpu className="h-4 w-4 text-primary" />
                  CPU utilization
                </div>
                <span className="text-[13px] font-mono font-semibold">{cpuPct}%</span>
              </div>
              <Progress value={cpuPct} className={cpuPct > 85 ? "[&>div]:bg-amber-500" : ""} />
              <p className="text-[11px] text-muted-foreground mt-1">{stats.cpuCount} cores · {stats.cpuModel}</p>
            </div>
            <div>
              <div className="flex items-center justify-between mb-2">
                <div className="flex items-center gap-2 text-[13px] font-medium">
                  <MemoryStick className="h-4 w-4 text-primary" />
                  Memory
                </div>
                <span className="text-[13px] font-mono font-semibold">{memPct}%</span>
              </div>
              <Progress value={memPct} className={memPct > 80 ? "[&>div]:bg-amber-500" : ""} />
              <p className="text-[11px] text-muted-foreground mt-1">
                {formatBytes(stats.usedMemoryBytes ?? 0)} used / {formatBytes(stats.totalMemoryBytes ?? 0)} total
                {" · "}
                {formatBytes(stats.freeMemoryBytes ?? 0)} available
              </p>
            </div>
          </div>
        </DataPanel>
      </div>

      {/* Storage volumes */}
      <DataPanel title="Storage" icon={HardDrive}>
        <div className="mb-4 p-3 rounded-lg bg-muted/40 border border-border/50">
          <div className="flex justify-between text-[13px] mb-2">
            <span className="font-medium">Total capacity</span>
            <span className="font-mono">
              {formatBytes(stats.usedStorage)} / {formatBytes(stats.totalStorage)} ({storagePct.toFixed(1)}%)
            </span>
          </div>
          <Progress value={storagePct} />
          <p className="text-[11px] text-muted-foreground mt-1.5">{formatBytes(stats.freeStorage)} free across {stats.diskCount} disk(s)</p>
        </div>
        {sysVolumes && sysVolumes.length > 0 ? (
          <div className="overflow-x-auto">
            <table className="w-full text-[13px]">
              <thead>
                <tr className="border-b border-border text-left text-[11px] uppercase tracking-wide text-muted-foreground">
                  <th className="pb-2 pr-4 font-semibold">Volume</th>
                  <th className="pb-2 pr-4 font-semibold">File system</th>
                  <th className="pb-2 pr-4 font-semibold">Used</th>
                  <th className="pb-2 pr-4 font-semibold">Free</th>
                  <th className="pb-2 font-semibold">Usage</th>
                </tr>
              </thead>
              <tbody>
                {sysVolumes.map((vol, i) => {
                  const pct = vol.totalBytes > 0 ? (vol.usedBytes / vol.totalBytes) * 100 : 0;
                  return (
                    <tr key={i} className="border-b border-border/40 last:border-0">
                      <td className="py-2.5 pr-4 font-medium">
                        {vol.label || vol.mountPoint}
                        <div className="text-[11px] text-muted-foreground font-mono">{vol.device}</div>
                      </td>
                      <td className="py-2.5 pr-4">
                        <Badge variant="outline">{vol.fsType}</Badge>
                      </td>
                      <td className="py-2.5 pr-4 font-mono text-muted-foreground">{formatBytes(vol.usedBytes)}</td>
                      <td className="py-2.5 pr-4 font-mono text-muted-foreground">{formatBytes(vol.freeBytes)}</td>
                      <td className="py-2.5 min-w-[120px]">
                        <div className="flex items-center gap-2">
                          <Progress value={pct} className="flex-1 h-1.5" />
                          <span className="text-[11px] font-mono w-10">{pct.toFixed(0)}%</span>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        ) : (
          <p className="text-[13px] text-muted-foreground">No disk information available.</p>
        )}
      </DataPanel>

      <div className="grid gap-4 lg:grid-cols-3">
        {/* Network */}
        <DataPanel title="Network" icon={Network}>
          {interfaces && interfaces.length > 0 ? (
            <div className="space-y-3">
              {interfaces.slice(0, 4).map((iface) => (
                <div key={iface.id} className="flex items-start justify-between gap-2 py-2 border-b border-border/40 last:border-0">
                  <div>
                    <div className="text-[13px] font-medium font-mono">{iface.name}</div>
                    <div className="text-[12px] text-muted-foreground font-mono">{iface.ipAddress}</div>
                  </div>
                  <Badge variant={iface.status === "up" ? "success" : "secondary"}>{iface.status}</Badge>
                </div>
              ))}
            </div>
          ) : (
            <p className="text-[13px] text-muted-foreground">No interfaces detected.</p>
          )}
        </DataPanel>

        {/* Services */}
        <DataPanel title="Services" icon={FolderGit2}>
          <div className="ds-detail-grid">
            <DetailRow label="Shared folders" value={`${stats.enabledShares ?? 0} enabled / ${stats.totalShares} total`} />
            <DetailRow label="User accounts" value={stats.totalUsers} />
            <DetailRow label="Backup jobs" value={`${stats.totalBackupJobs} (${stats.runningBackups} running)`} />
            <DetailRow label="SMB sessions" value={stats.activeConnections} />
          </div>
        </DataPanel>

        {/* Backup summary */}
        <DataPanel title="Backup status" icon={History}>
          {backupSummary ? (
            <div className="space-y-3">
              <div className="grid grid-cols-2 gap-2">
                <KpiBox label="OK" value={backupSummary.successfulJobs} variant="success" />
                <KpiBox label="Failed" value={backupSummary.failedJobs} variant="danger" />
                <KpiBox label="Running" value={backupSummary.runningJobs} variant="info" />
                <KpiBox label="Scheduled" value={backupSummary.scheduledJobs} variant="neutral" />
              </div>
              <DetailRow
                label="Last successful"
                value={backupSummary.lastSuccessfulRun ? formatDate(backupSummary.lastSuccessfulRun) : "None"}
              />
            </div>
          ) : (
            <p className="text-[13px] text-muted-foreground">No backup data.</p>
          )}
        </DataPanel>
      </div>

      {/* Recent activity */}
      <DataPanel title="Recent events" icon={Users}>
        <div className="space-y-2">
          {activities?.length === 0 && (
            <p className="text-[13px] text-muted-foreground py-4 text-center">No recent events</p>
          )}
          {activities?.slice(0, 8).map((activity) => {
            const { Icon, className } = severityIcon(activity.severity);
            return (
              <ActivityRow
                key={activity.id}
                icon={Icon}
                iconClassName={className}
                title={activity.message}
                meta={
                  <>
                    <span>{formatDate(activity.timestamp)}</span>
                    <span>·</span>
                    <span className="capitalize">{activity.type}</span>
                    {activity.user && (
                      <>
                        <span>·</span>
                        <span>{activity.user}</span>
                      </>
                    )}
                  </>
                }
              />
            );
          })}
        </div>
      </DataPanel>
    </div>
  );
}
