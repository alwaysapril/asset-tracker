import { useRoute, Link } from "wouter";
import { 
  useGetAsset, 
  getGetAssetQueryKey, 
  useGetAssetTracking, 
  getGetAssetTrackingQueryKey, 
  useGetAssetAlerts, 
  getGetAssetAlertsQueryKey,
  useResolveAlert
} from "@workspace/api-client-react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { LineChart, Line, XAxis, YAxis, Tooltip as RechartsTooltip, ResponsiveContainer, CartesianGrid, ReferenceLine } from "recharts";
import { MapPin, Thermometer, Activity, AlertTriangle, ArrowLeft, Battery, User, Info, CheckCircle2, Clock } from "lucide-react";
import { EditAssetDialog } from "@/components/EditAssetDialog";
import { useAuth } from "@/contexts/AuthContext";
import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useToast } from "@/hooks/use-toast";
import { useQueryClient } from "@tanstack/react-query";

export default function AssetDetail() {
  const [, params] = useRoute("/assets/:id");
  const id = Number(params?.id);
  const { isAdmin } = useAuth();
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const { data: asset, isLoading: loadingAsset } = useGetAsset(id, { query: { enabled: !!id, queryKey: getGetAssetQueryKey(id) } });
  const { data: trackingLogs, isLoading: loadingTracking } = useGetAssetTracking(id, {}, { query: { enabled: !!id, queryKey: getGetAssetTrackingQueryKey(id, {}) } });
  const { data: alerts, isLoading: loadingAlerts } = useGetAssetAlerts(id, { query: { enabled: !!id, queryKey: getGetAssetAlertsQueryKey(id) } });
  const resolveAlert = useResolveAlert();

  if (loadingAsset) return <div className="space-y-6"><Skeleton className="h-12 w-64 mb-8" /><Skeleton className="h-64 w-full" /></div>;
  if (!asset) return <div className="p-8 text-center text-muted-foreground border rounded-md bg-card">Asset not found.</div>;

  const handleResolve = (alertId: number) => {
    resolveAlert.mutate({ id: alertId }, {
      onSuccess: () => {
        toast({ title: "Alert marked as resolved" });
        queryClient.invalidateQueries({ queryKey: getGetAssetAlertsQueryKey(id) });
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

  // Only take logs with valid temperatures for the chart
  const tempLogs = trackingLogs?.filter(log => log.temperature !== null).reverse() || [];
  const unresolvedAlerts = alerts?.filter(a => !a.resolved) || [];

  return (
    <div className="space-y-6">
      <div className="flex items-center text-sm text-muted-foreground mb-4 hover:text-foreground w-fit transition-colors">
        <Link href="/assets" className="flex items-center">
          <ArrowLeft className="h-4 w-4 mr-1" /> Back to Assets
        </Link>
      </div>

      <div className="flex flex-col md:flex-row md:justify-between md:items-start gap-4">
        <div>
          <div className="flex items-center gap-3">
            <h2 className="text-3xl font-bold tracking-tight text-foreground">{asset.name}</h2>
            <Badge 
              variant="outline" 
              className={`capitalize text-xs font-medium px-2 py-0.5 ${
                asset.status === 'active' ? 'bg-blue-100 text-blue-700 border-transparent' : 
                asset.status === 'lost' ? 'bg-red-100 text-red-700 border-transparent' : 
                asset.status === 'warning' ? 'bg-orange-100 text-orange-700 border-transparent' : 
                asset.status === 'in_transit' ? 'bg-sky-100 text-sky-700 border-transparent' : 
                'bg-slate-100 text-slate-700 border-transparent'
              }`}
            >
              {asset.status.replace('_', ' ')}
            </Badge>
          </div>
          <p className="text-muted-foreground text-sm font-mono mt-1 bg-muted/50 inline-block px-2 rounded border border-border">
            TAG: {asset.tagId}
          </p>
        </div>
        <div className="flex items-center space-x-2">
          {isAdmin && (
            <EditAssetDialog asset={asset} trigger={
              <Button variant="outline" className="font-medium shadow-sm">
                <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="mr-2"><path d="M17 3a2.85 2.83 0 1 1 4 4L7.5 20.5 2 22l1.5-5.5Z"/></svg>
                Edit Details
              </Button>
            } />
          )}
        </div>
      </div>

      {unresolvedAlerts.length > 0 && (
        <div className="bg-red-50 border border-red-200 rounded-md p-4 flex items-start gap-3">
          <AlertTriangle className="h-5 w-5 text-red-600 shrink-0 mt-0.5" />
          <div className="space-y-1 w-full">
            <h4 className="text-sm font-semibold text-red-800">Critical Attention Required</h4>
            <p className="text-sm text-red-700">This asset has {unresolvedAlerts.length} unresolved alert{unresolvedAlerts.length !== 1 ? 's' : ''}. Check the Alert History tab.</p>
          </div>
        </div>
      )}

      <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-4">
        <Card className="shadow-sm border-border col-span-1 lg:col-span-2">
          <CardHeader className="pb-3 bg-muted/20">
            <CardTitle className="text-sm font-medium text-muted-foreground flex items-center">
              <Info className="mr-2 h-4 w-4" /> Asset Profile
            </CardTitle>
          </CardHeader>
          <CardContent className="pt-4 grid grid-cols-2 gap-4 text-sm">
            <div>
              <p className="text-muted-foreground mb-1 text-xs uppercase tracking-wider font-semibold">Category</p>
              <p className="font-medium capitalize">{asset.category}</p>
            </div>
            <div>
              <p className="text-muted-foreground mb-1 text-xs uppercase tracking-wider font-semibold">Assigned To</p>
              <p className="font-medium flex items-center">
                <User className="h-3 w-3 mr-1 text-muted-foreground" />
                {asset.assignedUserName || 'Unassigned'}
              </p>
            </div>
            <div className="col-span-2">
              <p className="text-muted-foreground mb-1 text-xs uppercase tracking-wider font-semibold">Description</p>
              <p className="text-foreground/90">{asset.description || 'No description provided.'}</p>
            </div>
          </CardContent>
        </Card>

        <Card className="shadow-sm border-border">
          <CardHeader className="pb-3 bg-muted/20">
            <CardTitle className="text-sm font-medium text-muted-foreground flex items-center">
              <MapPin className="mr-2 h-4 w-4" /> Current Location
            </CardTitle>
          </CardHeader>
          <CardContent className="pt-4 flex flex-col justify-between h-[calc(100%-44px)]">
            <div className="text-2xl font-bold break-words">{asset.location || 'Unknown'}</div>
            <div className="flex items-center text-xs text-muted-foreground mt-4">
              <Clock className="h-3 w-3 mr-1" /> Last synced: {new Date(asset.updatedAt).toLocaleString()}
            </div>
          </CardContent>
        </Card>

        <Card className="shadow-sm border-border">
          <CardHeader className="pb-3 bg-muted/20">
            <CardTitle className="text-sm font-medium text-muted-foreground flex items-center">
              <Activity className="mr-2 h-4 w-4" /> Telemetry
            </CardTitle>
          </CardHeader>
          <CardContent className="pt-4 space-y-4">
            <div>
              <div className="flex items-center justify-between mb-1">
                <span className="text-sm font-medium text-muted-foreground flex items-center">
                  <Thermometer className="h-3.5 w-3.5 mr-1" /> Temp
                </span>
                <span className="font-bold">{asset.temperature !== null ? `${asset.temperature}°C` : '--'}</span>
              </div>
              {asset.minTemperature !== null && asset.maxTemperature !== null && (
                <div className="text-xs text-muted-foreground text-right">
                  Range: {asset.minTemperature}°C to {asset.maxTemperature}°C
                </div>
              )}
            </div>
            <div className="h-px bg-border w-full"></div>
            <div>
              <div className="flex items-center justify-between mb-1">
                <span className="text-sm font-medium text-muted-foreground flex items-center">
                  <Battery className="h-3.5 w-3.5 mr-1" /> Battery
                </span>
                <span className={`font-bold ${asset.batteryLevel && asset.batteryLevel <= 20 ? 'text-red-500' : ''}`}>
                  {asset.batteryLevel !== null ? `${asset.batteryLevel}%` : '--'}
                </span>
              </div>
              <div className="w-full bg-muted rounded-full h-1.5 mt-1 overflow-hidden">
                <div 
                  className={`h-1.5 rounded-full ${asset.batteryLevel && asset.batteryLevel <= 20 ? 'bg-red-500' : 'bg-green-500'}`} 
                  style={{ width: `${asset.batteryLevel || 0}%` }}
                ></div>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      <Card className="shadow-sm border-border overflow-hidden">
        <Tabs defaultValue="movement" className="w-full">
          <div className="border-b border-border bg-card px-2 pt-2">
            <TabsList className="bg-transparent h-auto p-0">
              <TabsTrigger value="movement" className="data-[state=active]:bg-muted/50 data-[state=active]:border-b-2 data-[state=active]:border-primary rounded-none px-4 py-3 font-medium">
                Movement History
              </TabsTrigger>
              <TabsTrigger value="temperature" className="data-[state=active]:bg-muted/50 data-[state=active]:border-b-2 data-[state=active]:border-primary rounded-none px-4 py-3 font-medium">
                Temperature Logs
              </TabsTrigger>
              <TabsTrigger value="alerts" className="data-[state=active]:bg-muted/50 data-[state=active]:border-b-2 data-[state=active]:border-primary rounded-none px-4 py-3 font-medium flex items-center">
                Alert History 
                {unresolvedAlerts.length > 0 && (
                  <span className="ml-2 bg-red-100 text-red-700 text-[10px] font-bold px-1.5 py-0.5 rounded-full">{unresolvedAlerts.length}</span>
                )}
              </TabsTrigger>
            </TabsList>
          </div>
          
          <CardContent className="p-0">
            <TabsContent value="movement" className="m-0 p-6">
              {loadingTracking ? (
                <div className="space-y-4">
                  {[1, 2, 3].map(i => <Skeleton key={i} className="h-16 w-full" />)}
                </div>
              ) : trackingLogs && trackingLogs.length > 0 ? (
                <div className="relative pl-6 before:absolute before:inset-0 before:left-3 before:h-full before:w-px before:bg-border">
                  <div className="space-y-6">
                    {trackingLogs.filter(log => log.location).map((log, index) => (
                      <div key={log.id} className="relative">
                        <div className="absolute -left-6 top-1 h-3 w-3 rounded-full border-2 border-primary bg-background ring-4 ring-background"></div>
                        <div className="bg-muted/20 border border-border rounded-md p-4">
                          <div className="flex justify-between items-start mb-2">
                            <span className="font-semibold flex items-center text-sm">
                              <MapPin className="h-4 w-4 mr-1 text-primary" /> 
                              {log.location}
                            </span>
                            <span className="text-xs font-mono text-muted-foreground bg-card px-2 py-1 border rounded">
                              {new Date(log.timestamp).toLocaleString()}
                            </span>
                          </div>
                          {log.message && <p className="text-sm text-muted-foreground mt-1">{log.message}</p>}
                          {log.status && (
                            <Badge variant="secondary" className="mt-2 text-[10px] uppercase">{log.status.replace('_', ' ')}</Badge>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              ) : (
                <div className="text-center py-12 text-muted-foreground">
                  <MapPin className="mx-auto h-8 w-8 opacity-20 mb-2" />
                  <p>No movement history available.</p>
                </div>
              )}
            </TabsContent>
            
            <TabsContent value="temperature" className="m-0 p-6">
              {loadingTracking ? (
                <Skeleton className="h-[350px] w-full" />
              ) : tempLogs.length > 0 ? (
                <div className="h-[350px] w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <LineChart data={tempLogs}>
                      <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="hsl(var(--border))" />
                      <XAxis 
                        dataKey="timestamp" 
                        tickFormatter={(val) => new Date(val).toLocaleTimeString([], {hour: '2-digit', minute:'2-digit'})} 
                        stroke="hsl(var(--muted-foreground))" 
                        fontSize={12} 
                        tickLine={false} 
                        axisLine={false} 
                        minTickGap={30}
                      />
                      <YAxis 
                        stroke="hsl(var(--muted-foreground))" 
                        fontSize={12} 
                        tickLine={false} 
                        axisLine={false} 
                        domain={['auto', 'auto']} 
                        unit="°C"
                      />
                      <RechartsTooltip 
                        contentStyle={{ backgroundColor: 'hsl(var(--card))', borderColor: 'hsl(var(--border))', borderRadius: 'var(--radius)', fontSize: '13px' }} 
                        labelFormatter={(val) => new Date(val).toLocaleString()}
                        formatter={(value: any) => [`${value}°C`, 'Temperature']}
                      />
                      {asset.maxTemperature !== null && (
                        <ReferenceLine y={asset.maxTemperature} stroke="rgb(239,68,68)" strokeDasharray="5 5" label={{ position: 'insideTopLeft', value: 'Max', fill: 'rgb(239,68,68)', fontSize: 10 }} />
                      )}
                      {asset.minTemperature !== null && (
                        <ReferenceLine y={asset.minTemperature} stroke="rgb(59,130,246)" strokeDasharray="5 5" label={{ position: 'insideBottomLeft', value: 'Min', fill: 'rgb(59,130,246)', fontSize: 10 }} />
                      )}
                      <Line 
                        type="monotone" 
                        dataKey="temperature" 
                        stroke="hsl(var(--primary))" 
                        strokeWidth={2} 
                        dot={{ r: 3, fill: "hsl(var(--background))", strokeWidth: 2 }} 
                        activeDot={{ r: 5, strokeWidth: 0, fill: "hsl(var(--primary))" }}
                      />
                    </LineChart>
                  </ResponsiveContainer>
                </div>
              ) : (
                <div className="text-center py-12 text-muted-foreground">
                  <Thermometer className="mx-auto h-8 w-8 opacity-20 mb-2" />
                  <p>No temperature history available.</p>
                </div>
              )}
            </TabsContent>
            
            <TabsContent value="alerts" className="m-0 p-0">
              {loadingAlerts ? (
                <div className="p-6 text-center">Loading alerts...</div>
              ) : alerts && alerts.length > 0 ? (
                <Table>
                  <TableHeader className="bg-muted/30">
                    <TableRow>
                      <TableHead className="pl-6">Status</TableHead>
                      <TableHead>Type</TableHead>
                      <TableHead>Severity</TableHead>
                      <TableHead>Message</TableHead>
                      <TableHead>Time</TableHead>
                      <TableHead className="text-right pr-6">Action</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {alerts.map(alert => (
                      <TableRow key={alert.id} className={!alert.resolved ? "bg-red-50/30" : ""}>
                        <TableCell className="pl-6">
                          {alert.resolved ? (
                            <span className="flex items-center text-xs font-medium text-green-600"><CheckCircle2 className="h-3.5 w-3.5 mr-1" /> Resolved</span>
                          ) : (
                            <span className="flex items-center text-xs font-bold text-red-600"><AlertTriangle className="h-3.5 w-3.5 mr-1" /> Active</span>
                          )}
                        </TableCell>
                        <TableCell className="font-medium capitalize text-sm">{alert.type.replace(/_/g, ' ')}</TableCell>
                        <TableCell>
                          <Badge variant="outline" className={`capitalize ${getSeverityBadgeClass(alert.severity)}`}>
                            {alert.severity}
                          </Badge>
                        </TableCell>
                        <TableCell className="text-sm max-w-xs truncate" title={alert.message}>{alert.message}</TableCell>
                        <TableCell className="text-xs text-muted-foreground whitespace-nowrap">{new Date(alert.createdAt).toLocaleString()}</TableCell>
                        <TableCell className="text-right pr-6">
                          {!alert.resolved && (
                            <Button 
                              size="sm" 
                              variant="outline" 
                              className="h-7 text-xs" 
                              onClick={() => handleResolve(alert.id)}
                              disabled={resolveAlert.isPending}
                            >
                              Resolve
                            </Button>
                          )}
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              ) : (
                <div className="text-center py-12 text-muted-foreground p-6">
                  <CheckCircle2 className="mx-auto h-8 w-8 text-green-500 opacity-50 mb-2" />
                  <p>No alerts recorded for this asset.</p>
                </div>
              )}
            </TabsContent>
          </CardContent>
        </Tabs>
      </Card>
    </div>
  );
}
