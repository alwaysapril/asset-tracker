import { useState } from "react";
import { useListAlerts, getListAlertsQueryKey, useResolveAlert } from "@workspace/api-client-react";
import { Card, CardContent } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { Label } from "@/components/ui/label";
import { AlertTriangle, CheckCircle2, Link as LinkIcon } from "lucide-react";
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

  const getSeverityColor = (sev: string) => {
    switch (sev) {
      case 'critical': return 'destructive';
      case 'high': return 'destructive';
      case 'medium': return 'default';
      case 'low': return 'secondary';
      default: return 'outline';
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold tracking-tight">Alerts & Incidents</h2>
        <p className="text-muted-foreground">Monitor and resolve asset tracking anomalies.</p>
      </div>

      <Card>
        <CardContent className="p-6">
          <div className="flex items-center justify-between mb-6">
            <div className="flex items-center space-x-4">
              <Select value={severity || "all"} onValueChange={(val) => setSeverity(val === "all" ? undefined : val)}>
                <SelectTrigger className="w-[180px]">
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
            <div className="flex items-center space-x-2">
              <Switch id="show-resolved" checked={resolved} onCheckedChange={setResolved} />
              <Label htmlFor="show-resolved">Show Resolved</Label>
            </div>
          </div>

          <div className="border rounded-md">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Time</TableHead>
                  <TableHead>Asset</TableHead>
                  <TableHead>Type</TableHead>
                  <TableHead>Severity</TableHead>
                  <TableHead>Message</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead className="text-right">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {isLoading ? (
                  <TableRow>
                    <TableCell colSpan={7} className="text-center py-8">Loading alerts...</TableCell>
                  </TableRow>
                ) : alerts?.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={7} className="text-center py-8 text-muted-foreground">No alerts found.</TableCell>
                  </TableRow>
                ) : (
                  alerts?.map((alert) => (
                    <TableRow key={alert.id} className={!alert.resolved ? "bg-destructive/5" : ""}>
                      <TableCell className="text-xs whitespace-nowrap">{new Date(alert.createdAt).toLocaleString()}</TableCell>
                      <TableCell>
                        <Link href={`/assets/${alert.assetId}`} className="flex items-center font-medium hover:underline">
                          <LinkIcon className="h-3 w-3 mr-1" />
                          {alert.assetName}
                        </Link>
                      </TableCell>
                      <TableCell className="capitalize">{alert.type.replace('_', ' ')}</TableCell>
                      <TableCell>
                        <Badge variant={getSeverityColor(alert.severity) as any} className="capitalize">
                          {alert.severity}
                        </Badge>
                      </TableCell>
                      <TableCell className="max-w-md truncate" title={alert.message}>{alert.message}</TableCell>
                      <TableCell>
                        {alert.resolved ? (
                          <Badge variant="outline" className="text-green-600 border-green-600/20 bg-green-50">Resolved</Badge>
                        ) : (
                          <Badge variant="outline" className="text-orange-600 border-orange-600/20 bg-orange-50">Active</Badge>
                        )}
                      </TableCell>
                      <TableCell className="text-right">
                        {!alert.resolved && (
                          <Button size="sm" variant="outline" onClick={() => handleResolve(alert.id)}>
                            <CheckCircle2 className="h-4 w-4 mr-2" />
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
