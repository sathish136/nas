import { useListLogs } from "@workspace/api-client-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { ScrollText, AlertCircle, Info, Bug } from "lucide-react";
import { formatDate } from "@/lib/format";

export default function Logs() {
  const { data: logs, isLoading } = useListLogs({ limit: 100 });

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">System Logs</h1>
        <p className="text-muted-foreground text-sm mt-1">View system and application logs.</p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <ScrollText className="h-5 w-5" />
            Event Log
          </CardTitle>
        </CardHeader>
        <CardContent className="p-0">
          {isLoading ? (
            <div className="text-center py-8 text-muted-foreground">Loading logs...</div>
          ) : (
            <div className="overflow-auto max-h-[600px]">
              <Table>
                <TableHeader className="sticky top-0 bg-card z-10 border-b">
                  <TableRow>
                    <TableHead className="w-10"></TableHead>
                    <TableHead className="w-48">Timestamp</TableHead>
                    <TableHead className="w-32">Source</TableHead>
                    <TableHead>Message</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {logs?.map((log) => (
                    <TableRow key={log.id} className="font-mono text-sm">
                      <TableCell>
                        {log.level === 'info' && <Info className="h-4 w-4 text-blue-500" />}
                        {log.level === 'warn' && <AlertCircle className="h-4 w-4 text-yellow-500" />}
                        {log.level === 'error' && <AlertCircle className="h-4 w-4 text-destructive" />}
                        {log.level === 'debug' && <Bug className="h-4 w-4 text-muted-foreground" />}
                      </TableCell>
                      <TableCell className="text-muted-foreground whitespace-nowrap">{formatDate(log.timestamp)}</TableCell>
                      <TableCell className="text-muted-foreground">{log.source}</TableCell>
                      <TableCell>{log.message}</TableCell>
                    </TableRow>
                  ))}
                  {logs?.length === 0 && (
                    <TableRow>
                      <TableCell colSpan={4} className="text-center py-8 text-muted-foreground font-sans">
                        No logs found.
                      </TableCell>
                    </TableRow>
                  )}
                </TableBody>
              </Table>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}