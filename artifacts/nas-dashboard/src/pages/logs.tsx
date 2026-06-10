import { useState } from "react";
import { useListLogs } from "@workspace/api-client-react";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { ScrollText, AlertCircle, Info, Bug } from "lucide-react";
import { formatDate } from "@/lib/format";
import { cn } from "@/lib/utils";
import { PageToolbar, DataPanel, PageLoading } from "@/components/wac";

type LogLevel = "info" | "warn" | "error" | "debug" | "all";

const filters: { id: LogLevel; label: string }[] = [
  { id: "all", label: "All" },
  { id: "info", label: "Info" },
  { id: "warn", label: "Warning" },
  { id: "error", label: "Error" },
  { id: "debug", label: "Debug" },
];

export default function Logs() {
  const [levelFilter, setLevelFilter] = useState<LogLevel>("all");

  const { data: logs, isLoading } = useListLogs({
    limit: 200,
    ...(levelFilter !== "all" ? { level: levelFilter as "info" | "warn" | "error" | "debug" } : {}),
  });

  const getRowClassName = (level: string) => {
    switch (level) {
      case "error": return "bg-red-50/50 hover:bg-red-50";
      case "warn": return "bg-amber-50/50 hover:bg-amber-50";
      case "debug": return "text-muted-foreground/70";
      default: return "";
    }
  };

  return (
    <div className="space-y-4">
      <PageToolbar description="View system and application event logs.">
        <div className="ds-filter-bar">
          {filters.map((f) => (
            <button
              key={f.id}
              type="button"
              onClick={() => setLevelFilter(f.id)}
              className={cn(
                "ds-filter-btn",
                levelFilter === f.id ? "ds-filter-active" : "ds-filter-inactive"
              )}
            >
              {f.label}
            </button>
          ))}
        </div>
      </PageToolbar>

      <DataPanel title="Event log" icon={ScrollText} noPadding>
        {isLoading ? (
          <PageLoading message="Loading logs…" />
        ) : (
          <div className="overflow-auto max-h-[600px]">
            <Table>
              <TableHeader className="sticky top-0 z-10">
                <TableRow>
                  <TableHead className="w-10" />
                  <TableHead className="w-48">Time</TableHead>
                  <TableHead className="w-32">Source</TableHead>
                  <TableHead>Message</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {logs?.map((log) => (
                  <TableRow key={log.id} className={cn("font-mono text-[12px]", getRowClassName(log.level))}>
                    <TableCell>
                      {log.level === "info" && <Info className="h-4 w-4 text-sky-500" />}
                      {log.level === "warn" && <AlertCircle className="h-4 w-4 text-amber-500" />}
                      {log.level === "error" && <AlertCircle className="h-4 w-4 text-destructive" />}
                      {log.level === "debug" && <Bug className="h-4 w-4 text-muted-foreground" />}
                    </TableCell>
                    <TableCell className="text-muted-foreground whitespace-nowrap">{formatDate(log.timestamp)}</TableCell>
                    <TableCell className="text-muted-foreground">{log.source}</TableCell>
                    <TableCell className="font-sans">{log.message}</TableCell>
                  </TableRow>
                ))}
                {logs?.length === 0 && (
                  <TableRow>
                    <TableCell colSpan={4} className="text-center py-10 text-muted-foreground font-sans">
                      No logs found for the selected filter.
                    </TableCell>
                  </TableRow>
                )}
              </TableBody>
            </Table>
          </div>
        )}
      </DataPanel>
    </div>
  );
}
