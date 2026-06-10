import { useGetDashboardStats, useGetDashboardActivity, useGetBackupSummary } from "@workspace/api-client-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { formatBytes, formatDate } from "@/lib/format";
import { Progress } from "@/components/ui/progress";
import { Activity, AlertCircle, HardDrive, Network, Clock, ShieldCheck, Info, History } from "lucide-react";
import { Badge } from "@/components/ui/badge";

export default function Dashboard() {
  const { data: stats, isLoading: statsLoading } = useGetDashboardStats();
  const { data: activities, isLoading: activityLoading } = useGetDashboardActivity();
  const { data: backupSummary, isLoading: summaryLoading } = useGetBackupSummary();

  if (statsLoading || activityLoading || summaryLoading) {
    return <div className="p-8 text-center text-muted-foreground">Loading dashboard...</div>;
  }

  if (!stats) return null;

  const storagePercentage = stats.totalStorage > 0 ? (stats.usedStorage / stats.totalStorage) * 100 : 0;

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">System Overview</h1>
          <p className="text-muted-foreground text-sm mt-1">Real-time metrics and system status.</p>
        </div>
        <div className="text-sm font-mono text-muted-foreground flex items-center gap-2">
          <Clock className="h-4 w-4" />
          Uptime: {stats.uptime}
        </div>
      </div>

      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-5">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Storage Capacity</CardTitle>
            <HardDrive className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{formatBytes(stats.usedStorage)} <span className="text-sm text-muted-foreground font-normal">/ {formatBytes(stats.totalStorage)}</span></div>
            <Progress value={storagePercentage} className="h-2 mt-3" />
            <p className="text-xs text-muted-foreground mt-2">{formatBytes(stats.freeStorage)} free</p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">CPU & Memory</CardTitle>
            <Activity className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-2 gap-4">
              <div>
                <div className="text-2xl font-bold">{stats.cpuPercent}%</div>
                <p className="text-xs text-muted-foreground">CPU Usage</p>
              </div>
              <div>
                <div className="text-2xl font-bold">{stats.memoryPercent}%</div>
                <p className="text-xs text-muted-foreground">RAM Usage</p>
              </div>
            </div>
            <div className="flex gap-2 mt-3">
              <Progress value={stats.cpuPercent} className="h-1 flex-1" />
              <Progress value={stats.memoryPercent} className="h-1 flex-1" />
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Network & Shares</CardTitle>
            <Network className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{stats.activeConnections} <span className="text-sm text-muted-foreground font-normal">Active</span></div>
            <p className="text-xs text-muted-foreground mt-1">Connected across {stats.totalShares} shares</p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Backup Status</CardTitle>
            <ShieldCheck className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{stats.runningBackups} <span className="text-sm text-muted-foreground font-normal">Running</span></div>
            <p className="text-xs text-muted-foreground mt-1">{stats.totalBackupJobs} configured jobs</p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Last Successful Backup</CardTitle>
            <History className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-sm tracking-normal">
              {backupSummary?.lastSuccessfulRun ? formatDate(backupSummary.lastSuccessfulRun) : "N/A"}
            </div>
            <p className="text-xs text-muted-foreground mt-1">Total Jobs: {backupSummary?.totalJobs || 0}</p>
          </CardContent>
        </Card>
      </div>

      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-7">
        <Card className="col-span-4 lg:col-span-4">
          <CardHeader>
            <CardTitle>Recent Activity</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              {activities?.length === 0 && (
                <div className="text-sm text-muted-foreground py-4 text-center">No recent activity</div>
              )}
              {activities?.map((activity) => (
                <div key={activity.id} className="flex items-start gap-4 p-3 rounded-lg border bg-card">
                  {activity.severity === 'info' && <Info className="h-5 w-5 text-blue-500 shrink-0 mt-0.5" />}
                  {activity.severity === 'warn' && <AlertCircle className="h-5 w-5 text-yellow-500 shrink-0 mt-0.5" />}
                  {activity.severity === 'error' && <AlertCircle className="h-5 w-5 text-destructive shrink-0 mt-0.5" />}
                  {activity.severity === 'success' && <ShieldCheck className="h-5 w-5 text-green-500 shrink-0 mt-0.5" />}
                  
                  <div className="flex-1 space-y-1">
                    <p className="text-sm font-medium leading-none">{activity.message}</p>
                    <div className="flex items-center text-xs text-muted-foreground gap-2">
                      <span>{formatDate(activity.timestamp)}</span>
                      <span>•</span>
                      <span className="capitalize">{activity.type}</span>
                      {activity.user && (
                        <>
                          <span>•</span>
                          <span>{activity.user}</span>
                        </>
                      )}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>

        <Card className="col-span-4 lg:col-span-3">
          <CardHeader>
            <CardTitle>Backup Summary</CardTitle>
          </CardHeader>
          <CardContent>
            {backupSummary ? (
              <div className="space-y-6">
                <div className="grid grid-cols-2 gap-4">
                  <div className="flex flex-col gap-1 p-3 rounded-md bg-green-500/10 border border-green-500/20">
                    <span className="text-sm text-muted-foreground">Successful</span>
                    <span className="text-2xl font-bold text-green-500">{backupSummary.successfulJobs}</span>
                  </div>
                  <div className="flex flex-col gap-1 p-3 rounded-md bg-destructive/10 border border-destructive/20">
                    <span className="text-sm text-muted-foreground">Failed</span>
                    <span className="text-2xl font-bold text-destructive">{backupSummary.failedJobs}</span>
                  </div>
                  <div className="flex flex-col gap-1 p-3 rounded-md bg-blue-500/10 border border-blue-500/20">
                    <span className="text-sm text-muted-foreground">Running</span>
                    <span className="text-2xl font-bold text-blue-500">{backupSummary.runningJobs}</span>
                  </div>
                  <div className="flex flex-col gap-1 p-3 rounded-md bg-muted border">
                    <span className="text-sm text-muted-foreground">Scheduled</span>
                    <span className="text-2xl font-bold">{backupSummary.scheduledJobs}</span>
                  </div>
                </div>
              </div>
            ) : (
              <div className="text-sm text-muted-foreground py-4 text-center">No backup data available</div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
