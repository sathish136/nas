import { useState } from "react";
import { useListLogs } from "@workspace/api-client-react";
import { ScrollText, AlertCircle, Info, Bug, AlertTriangle, Download } from "lucide-react";
import { formatDate } from "@/lib/format";
import { cn } from "@/lib/utils";
import { PageToolbar, DataPanel, PageLoading } from "@/components/wac";
import { Button } from "@/components/ui/button";

type LogLevel = "info" | "warn" | "error" | "debug" | "all";

const filters: { id: LogLevel; label: string; color: string }[] = [
  { id: "all", label: "All", color: "" },
  { id: "info", label: "Info", color: "text-sky-600" },
  { id: "warn", label: "Warning", color: "text-amber-600" },
  { id: "error", label: "Error", color: "text-red-600" },
  { id: "debug", label: "Debug", color: "text-muted-foreground" },
];

function LogIcon({ level }: { level: string }) {
  switch (level) {
    case "info": return <Info className="h-3.5 w-3.5 text-sky-500" />;
    case "warn": return <AlertTriangle className="h-3.5 w-3.5 text-amber-500" />;
    case "error": return <AlertCircle className="h-3.5 w-3.5 text-red-500" />;
    case "debug": return <Bug className="h-3.5 w-3.5 text-muted-foreground" />;
    default: return <Info className="h-3.5 w-3.5 text-muted-foreground" />;
  }
}

function levelDot(level: string) {
  switch (level) {
    case "error": return "bg-red-500";
    case "warn": return "bg-amber-500";
    case "info": return "bg-sky-500";
    case "debug": return "bg-slate-400";
    default: return "bg-slate-400";
  }
}

export default function Logs() {
  const [levelFilter, setLevelFilter] = useState<LogLevel>("all");

  const { data: logs, isLoading } = useListLogs({
    limit: 300,
    ...(levelFilter !== "all" ? { level: levelFilter as "info" | "warn" | "error" | "debug" } : {}),
  });

  const counts = logs
    ? {
        error: logs.filter((l) => l.level === "error").length,
        warn: logs.filter((l) => l.level === "warn").length,
        info: logs.filter((l) => l.level === "info").length,
      }
    : null;

  return (
    <div className="space-y-4">
      <PageToolbar description="System and application event logs with level filtering.">
        <div className="nas-filter-bar">
          {filters.map((f) => (
            <button
              key={f.id}
              type="button"
              onClick={() => setLevelFilter(f.id)}
              className={cn("nas-filter-btn", levelFilter === f.id ? "nas-filter-active" : "nas-filter-inactive")}
            >
              {f.label}
            </button>
          ))}
        </div>
      </PageToolbar>

      {/* Summary row */}
      {counts && (
        <div className="flex gap-3 flex-wrap">
          {[
            { label: "Errors", count: counts.error, color: "text-red-600 bg-red-50 border-red-200 dark:bg-red-900/20 dark:border-red-800/40" },
            { label: "Warnings", count: counts.warn, color: "text-amber-600 bg-amber-50 border-amber-200 dark:bg-amber-900/20 dark:border-amber-800/40" },
            { label: "Info", count: counts.info, color: "text-sky-600 bg-sky-50 border-sky-200 dark:bg-sky-900/20 dark:border-sky-800/40" },
          ].map(({ label, count, color }) => (
            <div key={label} className={cn("flex items-center gap-2 text-[12px] font-medium border px-3 py-1.5 rounded-lg", color)}>
              <span>{count}</span>
              <span>{label}</span>
            </div>
          ))}
          <div className="flex items-center gap-2 text-[12px] font-medium border border-border bg-muted/40 px-3 py-1.5 rounded-lg text-muted-foreground">
            <span>{logs?.length ?? 0}</span>
            <span>Total</span>
          </div>
        </div>
      )}

      <DataPanel title="Event log" icon={ScrollText} noPadding>
        {isLoading ? (
          <PageLoading message="Loading logs…" />
        ) : (
          <div className="overflow-auto max-h-[600px]">
            {/* Header */}
            <div className="sticky top-0 z-10 flex items-center gap-3 px-4 py-2.5 bg-muted/70 backdrop-blur-sm border-b border-border text-[11px] font-bold uppercase tracking-wider text-muted-foreground">
              <div className="w-5 flex-shrink-0" />
              <div className="w-44 flex-shrink-0">Time</div>
              <div className="w-28 flex-shrink-0">Source</div>
              <div className="flex-1">Message</div>
            </div>
            <div>
              {logs?.map((log) => (
                <div
                  key={log.id}
                  className={cn(
                    "flex items-start gap-3 px-4 py-2.5 border-b border-border/40 last:border-0 hover:bg-muted/30 transition-colors font-mono text-[12px]",
                    log.level === "error" && "bg-red-50/40 dark:bg-red-900/10",
                    log.level === "warn" && "bg-amber-50/40 dark:bg-amber-900/10",
                    log.level === "debug" && "opacity-60"
                  )}
                >
                  <div className="w-5 flex-shrink-0 mt-0.5">
                    <LogIcon level={log.level} />
                  </div>
                  <div className="w-44 flex-shrink-0 text-muted-foreground whitespace-nowrap">
                    {formatDate(log.timestamp)}
                  </div>
                  <div className="w-28 flex-shrink-0">
                    <span className="inline-flex items-center gap-1">
                      <span className={cn("h-1.5 w-1.5 rounded-full flex-shrink-0", levelDot(log.level))} />
                      <span className="text-muted-foreground truncate">{log.source}</span>
                    </span>
                  </div>
                  <div className="flex-1 font-sans text-foreground">{log.message}</div>
                </div>
              ))}
              {logs?.length === 0 && (
                <div className="text-center py-16 text-muted-foreground font-sans text-[13px]">
                  No logs found for the selected filter.
                </div>
              )}
            </div>
          </div>
        )}
      </DataPanel>
    </div>
  );
}
