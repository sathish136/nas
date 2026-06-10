import { useListNetworkInterfaces } from "@workspace/api-client-react";
import { Network, ArrowDown, ArrowUp, Wifi, WifiOff } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { formatBytes } from "@/lib/format";
import { PageToolbar, PageLoading, DataPanel } from "@/components/wac";
import { cn } from "@/lib/utils";

export default function NetworkPage() {
  const { data: interfaces, isLoading } = useListNetworkInterfaces();

  return (
    <div className="space-y-4">
      <PageToolbar description="Network adapters, IP addresses, and real-time traffic statistics for this server." />

      <DataPanel title="Network interfaces" icon={Network}>
        {isLoading ? (
          <PageLoading message="Loading interfaces…" />
        ) : !interfaces?.length ? (
          <p className="text-[13px] text-muted-foreground py-8 text-center">No network interfaces found.</p>
        ) : (
          <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
            {interfaces.map((iface) => {
              const isUp = iface.status === "up";
              return (
                <div
                  key={iface.id}
                  className={cn(
                    "rounded-xl border p-4 space-y-3",
                    isUp ? "border-card-border bg-card" : "border-border/60 bg-muted/20"
                  )}
                >
                  {/* Header */}
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2.5">
                      <div className={cn("nas-icon h-9 w-9 rounded-lg", isUp ? "nas-icon-green" : "nas-icon-slate")}>
                        {isUp ? <Wifi className="h-4 w-4" /> : <WifiOff className="h-4 w-4" />}
                      </div>
                      <div>
                        <div className="text-[13px] font-semibold font-mono text-foreground">{iface.name}</div>
                        <div className="text-[11px] text-muted-foreground">{iface.speed || "Unknown speed"}</div>
                      </div>
                    </div>
                    <Badge variant={isUp ? "success" : "secondary"} className="text-[10px] uppercase">
                      {iface.status}
                    </Badge>
                  </div>

                  {/* Details */}
                  <div className="space-y-1.5">
                    <div className="flex justify-between text-[12px]">
                      <span className="text-muted-foreground">IP Address</span>
                      <span className="font-mono font-medium text-foreground">{iface.ipAddress || "—"}</span>
                    </div>
                    <div className="flex justify-between text-[12px]">
                      <span className="text-muted-foreground">MAC Address</span>
                      <span className="font-mono text-muted-foreground">{iface.macAddress || "—"}</span>
                    </div>
                  </div>

                  {/* Traffic */}
                  {isUp && (
                    <div className="flex gap-3 pt-1 border-t border-border/50">
                      <div className="flex-1 flex items-center gap-1.5">
                        <div className="h-6 w-6 rounded-md bg-emerald-100 dark:bg-emerald-900/40 text-emerald-600 dark:text-emerald-400 flex items-center justify-center">
                          <ArrowDown className="h-3 w-3" />
                        </div>
                        <div>
                          <div className="text-[10px] text-muted-foreground">Received</div>
                          <div className="text-[12px] font-semibold text-foreground">{formatBytes(iface.rxBytes)}</div>
                        </div>
                      </div>
                      <div className="flex-1 flex items-center gap-1.5">
                        <div className="h-6 w-6 rounded-md bg-sky-100 dark:bg-sky-900/40 text-sky-600 dark:text-sky-400 flex items-center justify-center">
                          <ArrowUp className="h-3 w-3" />
                        </div>
                        <div>
                          <div className="text-[10px] text-muted-foreground">Sent</div>
                          <div className="text-[12px] font-semibold text-foreground">{formatBytes(iface.txBytes)}</div>
                        </div>
                      </div>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </DataPanel>
    </div>
  );
}
