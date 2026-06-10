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
  Activity,
  ArrowDown,
  ArrowUp,
  Thermometer,
} from "lucide-react";
import {
  PageLoading,
  DataPanel,
  KpiBox,
  ActivityRow,
  DetailRow,
  HealthBadge,
} from "@/components/wac";
import { cn } from "@/lib/utils";

function RingGauge({ value, size = 80, label, color = "#0073EC" }: { value: number; size?: number; label: string; color?: string }) {
  const r = (size - 12) / 2;
  const circ = 2 * Math.PI * r;
  const dash = (value / 100) * circ;
  const pct = Math.min(100, Math.max(0, value));
  const ringColor = pct > 85 ? "#ef4444" : pct > 70 ? "#f59e0b" : color;

  return (
    <div className="flex flex-col items-center gap-1.5">
      <div className="relative" style={{ width: size, height: size }}>
        <svg width={size} height={size} className="-rotate-90">
          <circle
            cx={size / 2}
            cy={size / 2}
            r={r}
            fill="none"
            stroke="currentColor"
            strokeWidth={6}
            className="text-muted/60"
          />
          <circle
            cx={size / 2}
            cy={size / 2}
            r={r}
            fill="none"
            stroke={ringColor}
            strokeWidth={6}
            strokeDasharray={`${dash} ${circ - dash}`}
            strokeLinecap="round"
            style={{ transition: "stroke-dasharray 0.5s ease" }}
          />
        </svg>
        <div className="absolute inset-0 flex items-center justify-center">
          <span className="text-[13px] font-bold text-foreground">{pct}%</span>
        </div>
      </div>
      <span className="text-[11px] text-muted-foreground font-medium">{label}</span>
    </div>
  );
}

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
  const memPct = stats.memoryPercent ?? 0;
  const cpuPct = stats.cpuPercent ?? 0;

  const healthStatus =
    storagePct > 90 || memPct > 90 ? "error" : storagePct > 75 || memPct > 80 || cpuPct > 85 ? "warn" : "ok";

  const severityIcon = (severity: string) => {
    switch (severity) {
      case "warn": return { Icon: AlertCircle, className: "nas-icon-orange" };
      case "error": return { Icon: AlertCircle, className: "nas-icon-red" };
      case "success": return { Icon: ShieldCheck, className: "nas-icon-green" };
      default: return { Icon: Info, className: "nas-icon-blue" };
    }
  };

  return (
    <div className="space-y-4">
      {/* ── Status Strip ── */}
      <div className="nas-card p-4">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-4">
            <HealthBadge status={healthStatus} />
            <div className="h-4 w-px bg-border hidden sm:block" />
            <div className="flex items-center gap-2 text-[13px] text-muted-foreground">
              <Clock className="h-3.5 w-3.5" />
              Uptime: <span className="font-semibold text-foreground">{stats.uptime}</span>
            </div>
            <div className="h-4 w-px bg-border hidden sm:block" />
          </div>
          <div className="flex flex-wrap gap-2">
            <Badge variant="outline" className="text-[11px]">{stats.totalShares} shares</Badge>
            <Badge variant="outline" className="text-[11px]">{stats.activeConnections} SMB sessions</Badge>
            <Badge variant="outline" className="text-[11px]">{stats.totalUsers} users</Badge>
          </div>
        </div>
      </div>

      {/* ── Top Metrics Row ── */}
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {/* CPU */}
        <div className="nas-card p-4">
          <div className="flex items-center justify-between mb-3">
            <div className="flex items-center gap-2">
              <span className="nas-icon nas-icon-blue h-8 w-8 rounded-lg"><Cpu className="h-4 w-4" /></span>
              <div>
                <div className="text-[12px] font-semibold text-foreground">CPU</div>
                <div className="text-[10px] text-muted-foreground">Usage</div>
              </div>
            </div>
            <RingGauge value={cpuPct} size={64} label="" color="#0073EC" />
          </div>
          <div className="text-[11px] text-muted-foreground font-mono">
            {cpuPct.toFixed(1)}% utilization
          </div>
        </div>

        {/* Memory */}
        <div className="nas-card p-4">
          <div className="flex items-center justify-between mb-3">
            <div className="flex items-center gap-2">
              <span className="nas-icon nas-icon-purple h-8 w-8 rounded-lg"><MemoryStick className="h-4 w-4" /></span>
              <div>
                <div className="text-[12px] font-semibold text-foreground">Memory</div>
                <div className="text-[10px] text-muted-foreground">Usage</div>
              </div>
            </div>
            <RingGauge value={memPct} size={64} label="" color="#8b5cf6" />
          </div>
          <div className="text-[11px] text-muted-foreground font-mono">
            {memPct.toFixed(1)}% utilized
          </div>
        </div>

        {/* Storage */}
        <div className="nas-card p-4">
          <div className="flex items-center justify-between mb-3">
            <div className="flex items-center gap-2">
              <span className="nas-icon nas-icon-orange h-8 w-8 rounded-lg"><HardDrive className="h-4 w-4" /></span>
              <div>
                <div className="text-[12px] font-semibold text-foreground">Storage</div>
                <div className="text-[10px] text-muted-foreground">{stats.totalShares} share(s)</div>
              </div>
            </div>
            <RingGauge value={Math.round(storagePct)} size={64} label="" color="#f59e0b" />
          </div>
          <div className="text-[11px] text-muted-foreground font-mono">
            {formatBytes(stats.usedStorage)} / {formatBytes(stats.totalStorage)}
          </div>
        </div>

        {/* Network */}
        <div className="nas-card p-4">
          <div className="flex items-center gap-2 mb-3">
            <span className="nas-icon nas-icon-green h-8 w-8 rounded-lg"><Network className="h-4 w-4" /></span>
            <div>
              <div className="text-[12px] font-semibold text-foreground">Network</div>
              <div className="text-[10px] text-muted-foreground">{interfaces?.filter(i => i.status === "up").length ?? 0} active</div>
            </div>
          </div>
          {interfaces && interfaces.length > 0 ? (
            <div className="space-y-1.5">
              {interfaces.slice(0, 2).map((iface) => (
                <div key={iface.id} className="flex items-center justify-between">
                  <span className="text-[11px] font-mono text-muted-foreground">{iface.name}</span>
                  <div className="flex items-center gap-2 text-[10px]">
                    <span className="flex items-center gap-0.5 text-emerald-600"><ArrowDown className="h-2.5 w-2.5" />{formatBytes(iface.rxBytes)}</span>
                    <span className="flex items-center gap-0.5 text-sky-600"><ArrowUp className="h-2.5 w-2.5" />{formatBytes(iface.txBytes)}</span>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <p className="text-[11px] text-muted-foreground">No interfaces detected</p>
          )}
        </div>
      </div>

      {/* ── Storage Volumes ── */}
      <DataPanel title="Storage volumes" icon={HardDrive}>
        <div className="space-y-3">
          {sysVolumes && sysVolumes.length > 0 ? (
            sysVolumes.map((vol, i) => {
              const pct = vol.totalBytes > 0 ? (vol.usedBytes / vol.totalBytes) * 100 : 0;
              const isWarn = pct > 80;
              return (
                <div key={i} className="flex items-center gap-4 p-3 rounded-lg bg-muted/30 hover:bg-muted/50 transition-colors">
                  <div className="nas-icon nas-icon-slate h-10 w-10 rounded-xl flex-shrink-0">
                    <HardDrive className="h-5 w-5" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center justify-between mb-1.5">
                      <div className="min-w-0">
                        <span className="text-[13px] font-semibold text-foreground">{vol.label || vol.mountPoint}</span>
                        <span className="ml-2 text-[11px] font-mono text-muted-foreground">{vol.device}</span>
                      </div>
                      <div className="flex items-center gap-2 flex-shrink-0 ml-3">
                        <Badge variant="outline" className="text-[10px]">{vol.fsType}</Badge>
                        <span className={cn("text-[12px] font-semibold font-mono", isWarn ? "text-amber-600" : "text-muted-foreground")}>
                          {pct.toFixed(1)}%
                        </span>
                      </div>
                    </div>
                    <Progress value={pct} className={cn("h-1.5", isWarn && "[&>div]:bg-amber-500")} />
                    <div className="flex justify-between mt-1">
                      <span className="text-[10px] text-muted-foreground">{formatBytes(vol.usedBytes)} used</span>
                      <span className="text-[10px] text-muted-foreground">{formatBytes(vol.freeBytes)} free of {formatBytes(vol.totalBytes)}</span>
                    </div>
                  </div>
                </div>
              );
            })
          ) : (
            <p className="text-[13px] text-muted-foreground py-4">No disk information available.</p>
          )}
        </div>
      </DataPanel>

      <div className="grid gap-4 lg:grid-cols-2">
        {/* Server Information */}
        <DataPanel title="Server information" icon={Server}>
          <div className="grid sm:grid-cols-2 gap-x-6">
            <DetailRow label="Total storage" value={formatBytes(stats.totalStorage)} />
            <DetailRow label="Used storage" value={formatBytes(stats.usedStorage)} />
            <DetailRow label="Free storage" value={formatBytes(stats.freeStorage)} />
            <DetailRow label="Active connections" value={String(stats.activeConnections)} />
            <DetailRow label="Total users" value={String(stats.totalUsers)} />
            <DetailRow label="Total shares" value={String(stats.totalShares)} />
            <DetailRow label="Uptime" value={stats.uptime} />
            <DetailRow label="Backup jobs" value={String(stats.totalBackupJobs)} />
          </div>
        </DataPanel>

        {/* Services + Backup */}
        <div className="space-y-4">
          <DataPanel title="Services overview" icon={FolderGit2}>
            <div className="grid grid-cols-2 gap-3">
              <KpiBox label="Shares" value={stats.totalShares} variant="info" />
              <KpiBox label="Users" value={stats.totalUsers} variant="neutral" />
              <KpiBox label="Backup jobs" value={stats.totalBackupJobs} variant="neutral" />
              <KpiBox label="SMB sessions" value={stats.activeConnections} variant="info" />
            </div>
          </DataPanel>

          {backupSummary && (
            <DataPanel title="Backup status" icon={History}>
              <div className="grid grid-cols-4 gap-2">
                <KpiBox label="OK" value={backupSummary.success} variant="success" />
                <KpiBox label="Failed" value={backupSummary.failed} variant="danger" />
                <KpiBox label="Running" value={backupSummary.running} variant="info" />
                <KpiBox label="Scheduled" value={backupSummary.scheduled} variant="neutral" />
              </div>
              {backupSummary.totalBytesLastRun > 0 && (
                <div className="mt-3 text-[12px] text-muted-foreground">
                  Last run total: <span className="font-medium text-foreground">{formatBytes(backupSummary.totalBytesLastRun)}</span>
                </div>
              )}
            </DataPanel>
          )}
        </div>
      </div>

      {/* Recent Events */}
      <DataPanel title="Recent events" icon={Users} noPadding>
        <div>
          {activities?.length === 0 && (
            <p className="text-[13px] text-muted-foreground py-8 text-center">No recent events</p>
          )}
          {activities?.slice(0, 10).map((activity) => {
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
