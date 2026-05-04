import { useState } from "react";
import { 
  useListAlerts, 
  getListAlertsQueryKey, 
  useResolveAlert 
} from "@workspace/api-client-react";
import { Card, CardContent } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { Label } from "@/components/ui/label";
import { CheckCircle2, Link as LinkIcon, AlertCircle } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { useQueryClient } from "@tanstack/react-query";
import { Link } from "wouter";

export default function Alerts() {
  const [severity, setSeverity] = useState<any>(undefined);
  const [resolved, setResolved] = useState<boolean>(false);

  const { data: alerts, isLoading } = useListAlerts(
    { severity, resolved: resolved ? undefined : false },
    { query: { queryKey: getListAlertsQueryKey({ severity, resolved: resolved ? undefined : false }) } }
  );

  const { toast } = useToast();
  const queryClient = useQueryClient();
  const resolveAlert = useResolveAlert();

  const handleResolve = (id: number) => {
    resolveAlert.mutate({ id }, {
      onSuccess: () => {
        toast({ title: "Alert marked as resolved" });
        queryClient.invalidateQueries({ queryKey: getListAlertsQueryKey() });
        queryClient.invalidateQueries({ queryKey: ["/api/dashboard/summary"] });
      }
    });
  };

  const getSeverityBadgeClass = (sev: string) => {
    switch (sev) {
      case 'critical': return 'bg-red-100 text-red-700 border-red-200';
      case 'high': return 'bg-orange-100 text-orange-700 border-orange-200';
      case 'medium': return 'bg-yellow-100 text-yellow-800 border-yellow-200';
      case 'low': return 'bg-slate-100 text-slate-700 border-slate-200';
      default: return 'bg-slate-100 text-slate-700 border-slate-200';
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold tracking-tight">Alerts & Incidents</h2>
        <p className="text-muted-foreground text-sm mt-1">Monitor and resolve asset tracking anomalies.</p>
      </div>

      <Card className="shadow-sm border-border">
        <CardContent className="p-6">
          <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 mb-6">
            <div className="flex items-center w-full sm:w-auto">
              <Select value={severity || "all"} onValueChange={(val) => setSeverity(val === "all" ? undefined : val)}>
                <SelectTrigger className="w-full sm:w-[200px] bg-background">
                  <SelectValue placeholder="Filter by Severity" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Severities</SelectItem>
                  <SelectItem value="critical">Critical</SelectItem>
                  <SelectItem value="high">High</SelectItem>
                  <SelectItem value="medium">Medium</SelectItem>
                  <SelectItem value="low">Low</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="flex items-center space-x-2 bg-muted/30 p-2 px-3 rounded-md border border-border">
              <Switch id="show-resolved" checked={resolved} onCheckedChange={setResolved} />
              <Label htmlFor="show-resolved" className="cursor-pointer font-medium">Show Resolved Alerts</Label>
            </div>
          </div>

          <div className="border rounded-md overflow-hidden">
            <Table>
              <TableHeader className="bg-muted/50">
                <TableRow>
                  <TableHead className="w-[150px]">Time</TableHead>
                  <TableHead>Asset</TableHead>
                  <TableHead>Tag ID</TableHead>
                  <TableHead>Type</TableHead>
                  <TableHead>Severity</TableHead>
                  <TableHead className="max-w-[300px]">Message</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead className="text-right">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {isLoading ? (
                  <TableRow>
                    <TableCell colSpan={8} className="text-center py-8">
                      <div className="flex justify-center"><div className="h-6 w-6 rounded-full border-2 border-primary border-t-transparent animate-spin"></div></div>
                    </TableCell>
                  </TableRow>
                ) : alerts?.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={8} className="text-center py-12">
                      <AlertCircle className="mx-auto h-8 w-8 text-muted-foreground opacity-50 mb-2" />
                      <p className="text-muted-foreground font-medium">No alerts found</p>
                      <p className="text-xs text-muted-foreground">Everything is operating normally.</p>
                    </TableCell>
                  </TableRow>
                ) : (
                  alerts?.map((alert) => (
                    <TableRow key={alert.id} className={!alert.resolved ? "bg-red-50/30 hover:bg-red-50/50" : "hover:bg-muted/30"}>
                      <TableCell className="text-xs whitespace-nowrap text-muted-foreground">
                        {new Date(alert.createdAt).toLocaleString()}
                      </TableCell>
                      <TableCell className="font-medium">
                        <Link href={`/assets/${alert.assetId}`} className="flex items-center hover:text-primary transition-colors">
                          <LinkIcon className="h-3 w-3 mr-1.5 opacity-50" />
                          {alert.assetName}
                        </Link>
                      </TableCell>
                      <TableCell>
                        <span className="font-mono text-xs text-muted-foreground bg-background px-1.5 py-0.5 rounded border">
                          {alert.tagId}
                        </span>
                      </TableCell>
                      <TableCell>
                        <span className="capitalize text-sm font-medium">
                          {alert.type.replace(/_/g, ' ')}
                        </span>
                      </TableCell>
                      <TableCell>
                        <Badge variant="outline" className={`capitalize ${getSeverityBadgeClass(alert.severity)}`}>
                          {alert.severity}
                        </Badge>
                      </TableCell>
                      <TableCell className="max-w-[300px] truncate text-sm" title={alert.message}>
                        {alert.message}
                      </TableCell>
                      <TableCell>
                        {alert.resolved ? (
                          <Badge variant="outline" className="text-green-700 bg-green-50 border-green-200 gap-1 pr-2">
                            <span className="h-1.5 w-1.5 rounded-full bg-green-500"></span>
                            Resolved
                          </Badge>
                        ) : (
                          <Badge variant="outline" className="text-red-700 bg-red-50 border-red-200 gap-1 pr-2">
                            <span className="h-1.5 w-1.5 rounded-full bg-red-500 animate-pulse"></span>
                            Unresolved
                          </Badge>
                        )}
                      </TableCell>
                      <TableCell className="text-right">
                        {!alert.resolved && (
                          <Button 
                            size="sm" 
                            variant="outline" 
                            className="h-8 text-xs font-medium"
                            onClick={() => handleResolve(alert.id)}
                            disabled={resolveAlert.isPending}
                          >
                            <CheckCircle2 className="h-3.5 w-3.5 mr-1.5" />
                            Resolve
                          </Button>
                        )}
                      </TableCell>
                    </TableRow>
                  ))
                )}
              </TableBody>
            </Table>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
