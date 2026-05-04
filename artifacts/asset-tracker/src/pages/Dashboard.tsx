import { 
  useGetDashboardSummary, 
  getGetDashboardSummaryQueryKey, 
  useGetCategoryBreakdown, 
  getGetCategoryBreakdownQueryKey, 
  useGetRecentActivity, 
  getGetRecentActivityQueryKey,
  useGetUserAssetSummary,
  getGetUserAssetSummaryQueryKey
} from "@workspace/api-client-react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Box, AlertTriangle, Truck, CheckCircle2, Activity, Info } from "lucide-react";
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, Cell } from "recharts";
import { Skeleton } from "@/components/ui/skeleton";
import { useAuth } from "@/contexts/AuthContext";

export default function Dashboard() {
  const { isAdmin } = useAuth();
  const { data: summary, isLoading: loadingSummary } = useGetDashboardSummary({ query: { queryKey: getGetDashboardSummaryQueryKey() } });
  const { data: categories, isLoading: loadingCategories } = useGetCategoryBreakdown({ query: { queryKey: getGetCategoryBreakdownQueryKey() } });
  const { data: activity, isLoading: loadingActivity } = useGetRecentActivity({ limit: 10 }, { query: { queryKey: getGetRecentActivityQueryKey({ limit: 10 }) } });
  const { data: userSummary, isLoading: loadingUserSummary } = useGetUserAssetSummary({ query: { enabled: isAdmin, queryKey: getGetUserAssetSummaryQueryKey() } });

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold tracking-tight text-foreground">Dashboard</h2>
        <p className="text-muted-foreground text-sm mt-1">Real-time status of all tracked assets and alerts.</p>
      </div>

      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6">
        <KpiCard title="Total Assets" value={summary?.totalAssets} icon={Box} loading={loadingSummary} />
        <KpiCard title="Active" value={summary?.activeAssets} icon={CheckCircle2} loading={loadingSummary} />
        <KpiCard title="In Transit" value={summary?.inTransitAssets} icon={Truck} loading={loadingSummary} />
        <KpiCard title="Lost" value={summary?.lostAssets} icon={Info} loading={loadingSummary} valueClass="text-destructive" />
        <KpiCard title="Unresolved Alerts" value={summary?.unresolvedAlerts} icon={Activity} loading={loadingSummary} valueClass="text-orange-500" />
        <KpiCard title="Critical Alerts" value={summary?.criticalAlerts} icon={AlertTriangle} loading={loadingSummary} valueClass="text-destructive" />
      </div>

      <div className="grid gap-6 md:grid-cols-2">
        <Card className="col-span-1 shadow-sm border-border">
          <CardHeader>
            <CardTitle className="text-lg">Asset Distribution</CardTitle>
            <CardDescription>Breakdown of assets by category.</CardDescription>
          </CardHeader>
          <CardContent className="pl-2">
            {loadingCategories ? (
              <Skeleton className="h-[300px] w-full" />
            ) : (
              <div className="h-[300px] w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={categories}>
                    <XAxis dataKey="category" stroke="hsl(var(--muted-foreground))" fontSize={12} tickLine={false} axisLine={false} tickFormatter={(val) => val.charAt(0).toUpperCase() + val.slice(1)} />
                    <YAxis stroke="hsl(var(--muted-foreground))" fontSize={12} tickLine={false} axisLine={false} />
                    <Tooltip cursor={{ fill: 'rgba(0,0,0,0.05)' }} contentStyle={{ backgroundColor: 'hsl(var(--card))', borderColor: 'hsl(var(--border))', borderRadius: 'var(--radius)', fontSize: '13px', color: 'hsl(var(--foreground))' }} />
                    <Bar dataKey="count" radius={[4, 4, 0, 0]}>
                      {categories?.map((_entry, index) => (
                        <Cell key={`cell-${index}`} fill="hsl(var(--primary))" />
                      ))}
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              </div>
            )}
          </CardContent>
        </Card>

        <Card className="col-span-1 shadow-sm border-border">
          <CardHeader>
            <CardTitle className="text-lg">Recent Activity</CardTitle>
            <CardDescription>Latest updates across the system.</CardDescription>
          </CardHeader>
          <CardContent>
            {loadingActivity ? (
              <div className="space-y-4">
                {[1, 2, 3, 4, 5].map(i => <Skeleton key={i} className="h-12 w-full" />)}
              </div>
            ) : (
              <div className="space-y-4 h-[300px] overflow-y-auto pr-2">
                {activity?.map((item) => (
                  <div key={item.id} className="flex items-start space-x-3 border-b border-border pb-3 last:border-0 last:pb-0">
                    <div className="bg-primary/10 p-2 rounded-full mt-0.5 shrink-0">
                      <Activity className="h-4 w-4 text-primary" />
                    </div>
                    <div className="flex-1 space-y-1">
                      <p className="text-sm font-medium leading-snug">{item.description}</p>
                      <p className="text-xs text-muted-foreground">{new Date(item.createdAt).toLocaleString()}</p>
                    </div>
                  </div>
                ))}
                {(!activity || activity.length === 0) && (
                  <div className="flex flex-col items-center justify-center h-full text-muted-foreground">
                    <Activity className="h-8 w-8 mb-2 opacity-50" />
                    <p className="text-sm">No recent activity.</p>
                  </div>
                )}
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      {isAdmin && (
        <Card className="shadow-sm border-border">
          <CardHeader>
            <CardTitle className="text-lg">User Asset Summary</CardTitle>
            <CardDescription>Overview of assets assigned to each user.</CardDescription>
          </CardHeader>
          <CardContent>
            {loadingUserSummary ? (
              <Skeleton className="h-[200px] w-full" />
            ) : (
              <div className="border rounded-md overflow-hidden">
                <Table>
                  <TableHeader className="bg-muted/50">
                    <TableRow>
                      <TableHead>User</TableHead>
                      <TableHead className="text-right">Total Assets</TableHead>
                      <TableHead className="text-right">Active</TableHead>
                      <TableHead className="text-right">Alerts</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {userSummary?.map((user) => (
                      <TableRow key={user.userId}>
                        <TableCell className="font-medium">{user.userName}</TableCell>
                        <TableCell className="text-right">{user.totalAssets}</TableCell>
                        <TableCell className="text-right">{user.activeAssets}</TableCell>
                        <TableCell className="text-right">
                          <span className={user.alertCount > 0 ? "text-orange-500 font-medium" : ""}>
                            {user.alertCount}
                          </span>
                        </TableCell>
                      </TableRow>
                    ))}
                    {(!userSummary || userSummary.length === 0) && (
                      <TableRow>
                        <TableCell colSpan={4} className="text-center py-6 text-muted-foreground">
                          No user assignment data found.
                        </TableCell>
                      </TableRow>
                    )}
                  </TableBody>
                </Table>
              </div>
            )}
          </CardContent>
        </Card>
      )}
    </div>
  );
}

function KpiCard({ title, value, icon: Icon, loading, valueClass = "text-foreground" }: any) {
  return (
    <Card className="shadow-sm border-border overflow-hidden">
      <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2 bg-muted/20">
        <CardTitle className="text-xs font-medium text-muted-foreground">{title}</CardTitle>
        <Icon className="h-4 w-4 text-muted-foreground" />
      </CardHeader>
      <CardContent className="pt-4">
        {loading ? (
          <Skeleton className="h-8 w-16" />
        ) : (
          <div className={`text-2xl font-bold ${valueClass}`}>{value ?? 0}</div>
        )}
      </CardContent>
    </Card>
  );
}
