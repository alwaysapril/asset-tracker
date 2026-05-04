import { useState } from "react";
import { 
  useListUsers, 
  getListUsersQueryKey, 
  useGetUserAssets, 
  getGetUserAssetsQueryKey,
  useGetUserAlerts,
  getGetUserAlertsQueryKey
} from "@workspace/api-client-react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { Box, AlertTriangle, CheckCircle2, User as UserIcon, Link as LinkIcon } from "lucide-react";
import { Skeleton } from "@/components/ui/skeleton";
import { Link } from "wouter";

export default function AccountTracking() {
  const [selectedUserId, setSelectedUserId] = useState<number | undefined>(undefined);

  const { data: users, isLoading: loadingUsers } = useListUsers(
    { query: { queryKey: getListUsersQueryKey() } }
  );

  const { data: assets, isLoading: loadingAssets } = useGetUserAssets(
    selectedUserId as number,
    { query: { enabled: !!selectedUserId, queryKey: getGetUserAssetsQueryKey(selectedUserId as number) } }
  );

  const { data: alerts, isLoading: loadingAlerts } = useGetUserAlerts(
    selectedUserId as number,
    { query: { enabled: !!selectedUserId, queryKey: getGetUserAlertsQueryKey(selectedUserId as number) } }
  );

  const activeAssetsCount = assets?.filter(a => a.status === 'active').length || 0;
  const unresolvedAlertsCount = alerts?.filter(a => !a.resolved).length || 0;

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold tracking-tight">Account Tracking</h2>
        <p className="text-muted-foreground text-sm mt-1">Audit asset assignments and incidents by personnel.</p>
      </div>

      <Card className="shadow-sm border-border bg-card">
        <CardContent className="p-6">
          <div className="max-w-md">
            <label className="text-sm font-semibold uppercase tracking-wider text-muted-foreground mb-2 block">Select User Account</label>
            <Select 
              value={selectedUserId?.toString()} 
              onValueChange={(val) => setSelectedUserId(Number(val))}
              disabled={loadingUsers}
            >
              <SelectTrigger className="w-full bg-background border-border shadow-sm h-12">
                <SelectValue placeholder="Search and select a user..." />
              </SelectTrigger>
              <SelectContent>
                {users?.map(user => (
                  <SelectItem key={user.id} value={user.id.toString()}>
                    <div className="flex items-center">
                      <div className="h-6 w-6 rounded-full bg-primary/10 text-primary flex items-center justify-center text-[10px] font-bold mr-2">
                        {user.name.substring(0,2).toUpperCase()}
                      </div>
                      <span className="font-medium">{user.name}</span>
                      <span className="text-muted-foreground ml-2 text-xs">({user.email})</span>
                    </div>
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        </CardContent>
      </Card>

      {selectedUserId && (
        <>
          <div className="grid gap-4 md:grid-cols-3">
            <Card className="shadow-sm border-border">
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2 bg-muted/20">
                <CardTitle className="text-xs font-medium text-muted-foreground uppercase tracking-wider">Total Assigned</CardTitle>
                <Box className="h-4 w-4 text-muted-foreground" />
              </CardHeader>
              <CardContent className="pt-4">
                {loadingAssets ? <Skeleton className="h-8 w-16" /> : <div className="text-3xl font-bold">{assets?.length || 0}</div>}
              </CardContent>
            </Card>
            <Card className="shadow-sm border-border">
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2 bg-muted/20">
                <CardTitle className="text-xs font-medium text-muted-foreground uppercase tracking-wider">Active Assets</CardTitle>
                <CheckCircle2 className="h-4 w-4 text-muted-foreground" />
              </CardHeader>
              <CardContent className="pt-4">
                {loadingAssets ? <Skeleton className="h-8 w-16" /> : <div className="text-3xl font-bold text-blue-600">{activeAssetsCount}</div>}
              </CardContent>
            </Card>
            <Card className="shadow-sm border-border">
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2 bg-muted/20">
                <CardTitle className="text-xs font-medium text-muted-foreground uppercase tracking-wider">Unresolved Alerts</CardTitle>
                <AlertTriangle className="h-4 w-4 text-muted-foreground" />
              </CardHeader>
              <CardContent className="pt-4">
                {loadingAlerts ? <Skeleton className="h-8 w-16" /> : <div className="text-3xl font-bold text-red-600">{unresolvedAlertsCount}</div>}
              </CardContent>
            </Card>
          </div>

          <div className="grid gap-6 lg:grid-cols-2">
            <Card className="shadow-sm border-border">
              <CardHeader className="border-b border-border pb-4 bg-muted/20">
                <CardTitle className="text-lg">Assigned Inventory</CardTitle>
                <CardDescription>All physical assets tied to this account.</CardDescription>
              </CardHeader>
              <CardContent className="p-0">
                {loadingAssets ? (
                  <div className="p-6 space-y-4">
                    <Skeleton className="h-10 w-full" />
                    <Skeleton className="h-10 w-full" />
                  </div>
                ) : assets && assets.length > 0 ? (
                  <div className="overflow-x-auto">
                    <Table>
                      <TableHeader>
                        <TableRow className="hover:bg-transparent">
                          <TableHead className="pl-6">Asset</TableHead>
                          <TableHead>Category</TableHead>
                          <TableHead className="text-right pr-6">Status</TableHead>
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {assets.map(asset => (
                          <TableRow key={asset.id}>
                            <TableCell className="pl-6">
                              <Link href={`/assets/${asset.id}`} className="font-medium hover:text-primary transition-colors flex items-center">
                                <LinkIcon className="h-3 w-3 mr-1.5 opacity-50" />
                                {asset.name}
                              </Link>
                              <div className="text-xs text-muted-foreground mt-0.5 font-mono">{asset.tagId}</div>
                            </TableCell>
                            <TableCell className="capitalize text-sm">{asset.category}</TableCell>
                            <TableCell className="text-right pr-6">
                              <Badge variant="outline" className="capitalize font-normal text-xs">{asset.status.replace('_', ' ')}</Badge>
                            </TableCell>
                          </TableRow>
                        ))}
                      </TableBody>
                    </Table>
                  </div>
                ) : (
                  <div className="p-12 text-center text-muted-foreground">
                    <Box className="h-8 w-8 mx-auto mb-2 opacity-20" />
                    <p>No assigned assets.</p>
                  </div>
                )}
              </CardContent>
            </Card>

            <Card className="shadow-sm border-border">
              <CardHeader className="border-b border-border pb-4 bg-muted/20">
                <CardTitle className="text-lg">Recent Incidents</CardTitle>
                <CardDescription>Alerts generated by assets assigned to this user.</CardDescription>
              </CardHeader>
              <CardContent className="p-0">
                {loadingAlerts ? (
                  <div className="p-6 space-y-4">
                    <Skeleton className="h-10 w-full" />
                    <Skeleton className="h-10 w-full" />
                  </div>
                ) : alerts && alerts.length > 0 ? (
                  <div className="overflow-x-auto">
                    <Table>
                      <TableHeader>
                        <TableRow className="hover:bg-transparent">
                          <TableHead className="pl-6">Alert Type</TableHead>
                          <TableHead>Asset</TableHead>
                          <TableHead className="text-right pr-6">Status</TableHead>
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {alerts.slice(0, 10).map(alert => (
                          <TableRow key={alert.id} className={!alert.resolved ? "bg-red-50/30" : ""}>
                            <TableCell className="pl-6">
                              <div className="font-medium text-sm capitalize">{alert.type.replace(/_/g, ' ')}</div>
                              <div className="text-xs text-muted-foreground mt-0.5 truncate max-w-[150px]">{alert.message}</div>
                            </TableCell>
                            <TableCell className="text-sm">
                              <Link href={`/assets/${alert.assetId}`} className="hover:underline">{alert.assetName}</Link>
                            </TableCell>
                            <TableCell className="text-right pr-6">
                              {alert.resolved ? (
                                <span className="text-xs font-medium text-green-600 flex items-center justify-end"><CheckCircle2 className="h-3 w-3 mr-1" /> Resolved</span>
                              ) : (
                                <span className="text-xs font-bold text-red-600 flex items-center justify-end"><AlertTriangle className="h-3 w-3 mr-1" /> Active</span>
                              )}
                            </TableCell>
                          </TableRow>
                        ))}
                      </TableBody>
                    </Table>
                  </div>
                ) : (
                  <div className="p-12 text-center text-muted-foreground">
                    <AlertTriangle className="h-8 w-8 mx-auto mb-2 opacity-20" />
                    <p>No recent alerts.</p>
                  </div>
                )}
              </CardContent>
            </Card>
          </div>
        </>
      )}
    </div>
  );
}
