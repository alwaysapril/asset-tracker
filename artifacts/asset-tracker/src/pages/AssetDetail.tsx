import { useRoute } from "wouter";
import { useGetAsset, getGetAssetQueryKey, useGetAssetLocations, getGetAssetLocationsQueryKey, useGetAssetTemperatures, getGetAssetTemperaturesQueryKey, useListAlerts, getListAlertsQueryKey } from "@workspace/api-client-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { LineChart, Line, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid } from "recharts";
import { MapPin, Thermometer, Activity, AlertTriangle } from "lucide-react";
import { EditAssetDialog } from "@/components/EditAssetDialog";
import { SimulateReadingDialog } from "@/components/SimulateReadingDialog";

export default function AssetDetail() {
  const [, params] = useRoute("/assets/:id");
  const id = Number(params?.id);

  const { data: asset, isLoading: loadingAsset } = useGetAsset(id, { query: { enabled: !!id, queryKey: getGetAssetQueryKey(id) } });
  const { data: locations, isLoading: loadingLocations } = useGetAssetLocations(id, { limit: 20 }, { query: { enabled: !!id, queryKey: getGetAssetLocationsQueryKey(id, { limit: 20 }) } });
  const { data: temperatures, isLoading: loadingTemps } = useGetAssetTemperatures(id, { limit: 50 }, { query: { enabled: !!id, queryKey: getGetAssetTemperaturesQueryKey(id, { limit: 50 }) } });
  
  // We fetch all alerts and filter by assetId on frontend since API doesn't support filtering by assetId
  const { data: allAlerts } = useListAlerts({}, { query: { queryKey: getListAlertsQueryKey({}) } });
  const assetAlerts = allAlerts?.filter(a => a.assetId === id);

  if (loadingAsset) return <div className="p-8"><Skeleton className="h-12 w-64 mb-8" /><Skeleton className="h-64 w-full" /></div>;
  if (!asset) return <div className="p-8 text-center text-muted-foreground">Asset not found.</div>;

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-start">
        <div>
          <h2 className="text-2xl font-bold tracking-tight">{asset.name}</h2>
          <div className="flex items-center space-x-4 mt-2">
            <Badge variant="outline" className="font-mono">{asset.tagId}</Badge>
            <Badge variant={asset.status === 'active' ? 'default' : asset.status === 'lost' ? 'destructive' : 'secondary'} className="capitalize">
              {asset.status.replace('_', ' ')}
            </Badge>
            <Badge variant="outline" className="capitalize">{asset.category}</Badge>
          </div>
        </div>
        <div className="flex items-center space-x-2">
          <SimulateReadingDialog assetId={asset.id} />
          <EditAssetDialog asset={asset} />
        </div>
      </div>

      <div className="grid gap-6 md:grid-cols-3">
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground flex items-center"><MapPin className="mr-2 h-4 w-4" /> Current Location</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{asset.location || 'Unknown'}</div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground flex items-center"><Thermometer className="mr-2 h-4 w-4" /> Current Temperature</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{asset.temperature ? `${asset.temperature}°C` : '--'}</div>
            {asset.minTemperature !== null && asset.maxTemperature !== null && (
              <p className="text-xs text-muted-foreground mt-1">Range: {asset.minTemperature}°C to {asset.maxTemperature}°C</p>
            )}
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground flex items-center"><Activity className="mr-2 h-4 w-4" /> Last Updated</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{new Date(asset.updatedAt).toLocaleTimeString()}</div>
          </CardContent>
        </Card>
      </div>

      {assetAlerts && assetAlerts.length > 0 && (
        <Card className="border-orange-500/50 bg-orange-500/5 dark:bg-orange-500/10">
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium flex items-center text-orange-600 dark:text-orange-400">
              <AlertTriangle className="mr-2 h-4 w-4" /> Associated Alerts ({assetAlerts.length})
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-2">
              {assetAlerts.slice(0, 3).map(alert => (
                <div key={alert.id} className="flex justify-between items-center text-sm">
                  <div className="flex items-center">
                    <Badge variant="outline" className="mr-2 text-xs">{alert.severity}</Badge>
                    <span className="font-medium">{alert.type.replace('_', ' ')}</span>
                    <span className="text-muted-foreground ml-2">- {alert.message}</span>
                  </div>
                  <span className="text-xs text-muted-foreground">{new Date(alert.createdAt).toLocaleDateString()}</span>
                </div>
              ))}
              {assetAlerts.length > 3 && <div className="text-xs text-muted-foreground pt-2">+ {assetAlerts.length - 3} more alerts</div>}
            </div>
          </CardContent>
        </Card>
      )}

      <div className="grid gap-6 md:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>Temperature History</CardTitle>
          </CardHeader>
          <CardContent>
            {loadingTemps ? (
              <Skeleton className="h-[300px] w-full" />
            ) : temperatures && temperatures.length > 0 ? (
              <div className="h-[300px] w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={temperatures.slice().reverse()}>
                    <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="hsl(var(--border))" />
                    <XAxis dataKey="recordedAt" tickFormatter={(val) => new Date(val).toLocaleTimeString([], {hour: '2-digit', minute:'2-digit'})} stroke="#888888" fontSize={12} tickLine={false} axisLine={false} />
                    <YAxis stroke="#888888" fontSize={12} tickLine={false} axisLine={false} domain={['auto', 'auto']} />
                    <Tooltip contentStyle={{ backgroundColor: 'hsl(var(--card))', borderColor: 'hsl(var(--border))' }} labelFormatter={(val) => new Date(val).toLocaleString()} />
                    {asset.minTemperature !== null && asset.maxTemperature !== null && (
                      <>
                        <Line type="monotone" dataKey={() => asset.maxTemperature} stroke="rgba(239,68,68,0.5)" strokeWidth={1} dot={false} strokeDasharray="5 5" />
                        <Line type="monotone" dataKey={() => asset.minTemperature} stroke="rgba(59,130,246,0.5)" strokeWidth={1} dot={false} strokeDasharray="5 5" />
                      </>
                    )}
                    <Line type="monotone" dataKey="temperature" stroke="hsl(var(--primary))" strokeWidth={2} dot={false} />
                  </LineChart>
                </ResponsiveContainer>
              </div>
            ) : (
              <div className="h-[300px] flex items-center justify-center text-muted-foreground border rounded-md">No temperature data available.</div>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Location History</CardTitle>
          </CardHeader>
          <CardContent>
            {loadingLocations ? (
              <div className="space-y-4">
                {[1, 2, 3].map(i => <Skeleton key={i} className="h-16 w-full" />)}
              </div>
            ) : locations && locations.length > 0 ? (
              <div className="space-y-4 relative before:absolute before:inset-0 before:ml-5 before:-translate-x-px md:before:mx-auto md:before:translate-x-0 before:h-full before:w-0.5 before:bg-gradient-to-b before:from-transparent before:via-border before:to-transparent">
                {locations.map((loc, i) => (
                  <div key={loc.id} className="relative flex items-center justify-between md:justify-normal md:odd:flex-row-reverse group is-active">
                    <div className="flex items-center justify-center w-10 h-10 rounded-full border-4 border-background bg-primary text-primary-foreground shadow shrink-0 md:order-1 md:group-odd:-translate-x-1/2 md:group-even:translate-x-1/2 relative z-10">
                      <MapPin className="w-4 h-4" />
                    </div>
                    <div className="w-[calc(100%-4rem)] md:w-[calc(50%-2.5rem)] p-4 rounded border bg-card">
                      <div className="flex items-center justify-between mb-1">
                        <span className="font-bold text-sm">{loc.location}</span>
                        <Badge variant="outline" className="capitalize text-xs">{loc.stage}</Badge>
                      </div>
                      <div className="text-xs text-muted-foreground">
                        {new Date(loc.recordedAt).toLocaleString()}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="h-[300px] flex items-center justify-center text-muted-foreground border rounded-md">No location history available.</div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
