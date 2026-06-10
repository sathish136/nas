import { useState } from "react";
import { useListLogs } from "@workspace/api-client-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Button } from "@/components/ui/button";
import { ScrollText, AlertCircle, Info, Bug } from "lucide-react";
import { formatDate } from "@/lib/format";
import { cn } from "@/lib/utils";

type LogLevel = 'info' | 'warn' | 'error' | 'debug' | 'all';

export default function Logs() {
  const [levelFilter, setLevelFilter] = useState<LogLevel>('all');
  
  const { data: logs, isLoading } = useListLogs({ 
    limit: 200,
    ...(levelFilter !== 'all' ? { level: levelFilter as any } : {})
  });

  const getRowClassName = (level: string) => {
    switch (level) {
      case 'error': return 'bg-destructive/5 hover:bg-destructive/10';
      case 'warn': return 'bg-yellow-500/5 hover:bg-yellow-500/10';
      case 'debug': return 'text-muted-foreground/70 hover:bg-muted/50';
      default: return 'hover:bg-muted/50';
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">System Logs</h1>
          <p className="text-muted-foreground text-sm mt-1">View system and application logs.</p>
        </div>
        
        <div className="flex items-center gap-2 overflow-x-auto pb-1 sm:pb-0">
          <Button 
            variant={levelFilter === 'all' ? 'default' : 'outline'} 
            size="sm" 
            onClick={() => setLevelFilter('all')}
          >
            All
          </Button>
          <Button 
            variant={levelFilter === 'info' ? 'default' : 'outline'} 
            size="sm" 
            onClick={() => setLevelFilter('info')}
          >
            INFO
          </Button>
          <Button 
            variant={levelFilter === 'warn' ? 'default' : 'outline'} 
            size="sm" 
            onClick={() => setLevelFilter('warn')}
            className={levelFilter === 'warn' ? 'bg-yellow-600 hover:bg-yellow-700' : ''}
          >
            WARN
          </Button>
          <Button 
            variant={levelFilter === 'error' ? 'default' : 'outline'} 
            size="sm" 
            onClick={() => setLevelFilter('error')}
            className={levelFilter === 'error' ? 'bg-destructive hover:bg-destructive/90' : ''}
          >
            ERROR
          </Button>
          <Button 
            variant={levelFilter === 'debug' ? 'default' : 'outline'} 
            size="sm" 
            onClick={() => setLevelFilter('debug')}
          >
            DEBUG
          </Button>
        </div>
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
                    <TableRow key={log.id} className={cn("font-mono text-sm", getRowClassName(log.level))}>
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
                        No logs found for the selected filter.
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
