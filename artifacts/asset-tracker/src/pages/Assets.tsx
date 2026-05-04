import { useState } from "react";
import { useListAssets, getListAssetsQueryKey, useDeleteAsset } from "@workspace/api-client-react";
import { Link } from "wouter";
import { Card, CardContent } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Search, Trash2, Eye, Plus, Box, BoxSelect, Thermometer, ShieldAlert, HeartPulse, ActivitySquare, ShoppingBag, BriefcaseMedical } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { useQueryClient } from "@tanstack/react-query";
import { CreateAssetDialog } from "@/components/CreateAssetDialog";
import { EditAssetDialog } from "@/components/EditAssetDialog";
import { useAuth } from "@/contexts/AuthContext";

export default function Assets() {
  const { isAdmin } = useAuth();
  const [search, setSearch] = useState("");
  const [category, setCategory] = useState<any>(undefined);
  const [status, setStatus] = useState<any>(undefined);

  const { data: assets, isLoading } = useListAssets(
    { search, category, status },
    { query: { queryKey: getListAssetsQueryKey({ search, category, status }) } }
  );

  const { toast } = useToast();
  const queryClient = useQueryClient();
  const deleteAsset = useDeleteAsset();

  const handleDelete = (id: number) => {
    if (confirm("Are you sure you want to delete this asset?")) {
      deleteAsset.mutate({ id }, {
        onSuccess: () => {
          toast({ title: "Asset deleted successfully" });
          queryClient.invalidateQueries({ queryKey: getListAssetsQueryKey() });
        }
      });
    }
  };

  const getCategoryIcon = (cat: string) => {
    switch(cat) {
      case 'clothing': return <ShoppingBag className="h-3.5 w-3.5 mr-1" />;
      case 'pharmaceutical': return <HeartPulse className="h-3.5 w-3.5 mr-1" />;
      case 'food': return <BoxSelect className="h-3.5 w-3.5 mr-1" />;
      case 'equipment': return <ActivitySquare className="h-3.5 w-3.5 mr-1" />;
      case 'hospital': return <BriefcaseMedical className="h-3.5 w-3.5 mr-1" />;
      case 'logistics': return <TruckIcon className="h-3.5 w-3.5 mr-1" />;
      case 'construction': return <Box className="h-3.5 w-3.5 mr-1" />;
      default: return <Box className="h-3.5 w-3.5 mr-1" />;
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <div>
          <h2 className="text-2xl font-bold tracking-tight">Asset Inventory</h2>
          <p className="text-muted-foreground text-sm mt-1">Manage and track all physical assets.</p>
        </div>
        {isAdmin && <CreateAssetDialog />}
      </div>

      <Card className="shadow-sm border-border">
        <CardContent className="p-6">
          <div className="flex flex-col sm:flex-row items-center gap-4 mb-6">
            <div className="relative flex-1 w-full max-w-md">
              <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
              <Input
                type="search"
                placeholder="Search assets by name, tag, or description..."
                className="pl-9 bg-background"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />
            </div>
            <div className="flex gap-2 w-full sm:w-auto">
              <Select value={category || "all"} onValueChange={(val) => setCategory(val === "all" ? undefined : val)}>
                <SelectTrigger className="w-full sm:w-[160px] bg-background">
                  <SelectValue placeholder="Category" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Categories</SelectItem>
                  <SelectItem value="clothing">Clothing</SelectItem>
                  <SelectItem value="pharmaceutical">Pharmaceutical</SelectItem>
                  <SelectItem value="food">Food</SelectItem>
                  <SelectItem value="equipment">Equipment</SelectItem>
                  <SelectItem value="logistics">Logistics</SelectItem>
                  <SelectItem value="hospital">Hospital</SelectItem>
                  <SelectItem value="construction">Construction</SelectItem>
                  <SelectItem value="other">Other</SelectItem>
                </SelectContent>
              </Select>
              <Select value={status || "all"} onValueChange={(val) => setStatus(val === "all" ? undefined : val)}>
                <SelectTrigger className="w-full sm:w-[160px] bg-background">
                  <SelectValue placeholder="Status" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Statuses</SelectItem>
                  <SelectItem value="active">Active</SelectItem>
                  <SelectItem value="in_storage">In Storage</SelectItem>
                  <SelectItem value="in_transit">In Transit</SelectItem>
                  <SelectItem value="warning">Warning</SelectItem>
                  <SelectItem value="lost">Lost</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>

          <div className="border rounded-md overflow-hidden">
            <Table>
              <TableHeader className="bg-muted/50">
                <TableRow>
                  <TableHead className="w-[120px]">Tag ID</TableHead>
                  <TableHead>Name</TableHead>
                  <TableHead>Category</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead>Location</TableHead>
                  <TableHead>Temp.</TableHead>
                  <TableHead>Assigned User</TableHead>
                  <TableHead>Last Updated</TableHead>
                  <TableHead className="text-right">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {isLoading ? (
                  <TableRow>
                    <TableCell colSpan={9} className="text-center py-8">
                      <div className="flex justify-center"><div className="h-6 w-6 rounded-full border-2 border-primary border-t-transparent animate-spin"></div></div>
                    </TableCell>
                  </TableRow>
                ) : assets?.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={9} className="text-center py-12">
                      <Box className="mx-auto h-8 w-8 text-muted-foreground opacity-50 mb-2" />
                      <p className="text-muted-foreground font-medium">No assets found</p>
                      <p className="text-xs text-muted-foreground">Try adjusting your filters or create a new asset.</p>
                    </TableCell>
                  </TableRow>
                ) : (
                  assets?.map((asset) => (
                    <TableRow key={asset.id} className="hover:bg-muted/30">
                      <TableCell>
                        <Badge variant="outline" className="font-mono text-xs bg-background">
                          {asset.tagId}
                        </Badge>
                      </TableCell>
                      <TableCell className="font-medium">{asset.name}</TableCell>
                      <TableCell>
                        <div className="flex items-center text-xs text-muted-foreground">
                          {getCategoryIcon(asset.category)}
                          <span className="capitalize">{asset.category}</span>
                        </div>
                      </TableCell>
                      <TableCell>
                        <Badge 
                          variant="outline" 
                          className={`capitalize border-transparent ${
                            asset.status === 'active' ? 'bg-blue-100 text-blue-700' : 
                            asset.status === 'lost' ? 'bg-red-100 text-red-700' : 
                            asset.status === 'in_storage' ? 'bg-slate-100 text-slate-700' : 
                            asset.status === 'warning' ? 'bg-orange-100 text-orange-700' : 
                            'bg-sky-100 text-sky-700'
                          }`}
                        >
                          {asset.status.replace('_', ' ')}
                        </Badge>
                      </TableCell>
                      <TableCell className="text-sm">{asset.location || '—'}</TableCell>
                      <TableCell className="text-sm whitespace-nowrap">
                        {asset.temperature !== null ? `${asset.temperature}°C` : '—'}
                      </TableCell>
                      <TableCell className="text-sm">{asset.assignedUserName || '—'}</TableCell>
                      <TableCell className="text-xs text-muted-foreground whitespace-nowrap">
                        {new Date(asset.updatedAt).toLocaleDateString()}
                      </TableCell>
                      <TableCell className="text-right">
                        <div className="flex items-center justify-end gap-1">
                          <Link href={`/assets/${asset.id}`}>
                            <Button variant="ghost" size="icon" className="h-8 w-8 text-muted-foreground hover:text-primary">
                              <Eye className="h-4 w-4" />
                            </Button>
                          </Link>
                          {isAdmin && (
                            <>
                              <EditAssetDialog asset={asset} trigger={
                                <Button variant="ghost" size="icon" className="h-8 w-8 text-muted-foreground hover:text-primary">
                                  <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M17 3a2.85 2.83 0 1 1 4 4L7.5 20.5 2 22l1.5-5.5Z"/></svg>
                                </Button>
                              } />
                              <Button variant="ghost" size="icon" className="h-8 w-8 text-muted-foreground hover:text-destructive" onClick={() => handleDelete(asset.id)}>
                                <Trash2 className="h-4 w-4" />
                              </Button>
                            </>
                          )}
                        </div>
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

function TruckIcon(props: any) {
  return <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" {...props}><path d="M10 17h4V5H2v12h3"/><path d="M20 17h2v-3.34a4 4 0 0 0-1.17-2.83L19 9h-5v8h2"/><path d="M14 17h-4"/><circle cx="7.5" cy="17.5" r="2.5"/><circle cx="17.5" cy="17.5" r="2.5"/></svg>;
}
