import { useState } from "react";
import { useListAssets, getListAssetsQueryKey, useDeleteAsset } from "@workspace/api-client-react";
import { Link } from "wouter";
import { Card, CardContent } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Search, Trash2, Eye } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { useQueryClient } from "@tanstack/react-query";
import { CreateAssetDialog } from "@/components/CreateAssetDialog";

export default function Assets() {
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
          toast({ title: "Asset deleted" });
          queryClient.invalidateQueries({ queryKey: getListAssetsQueryKey() });
        }
      });
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <div>
          <h2 className="text-2xl font-bold tracking-tight">Assets</h2>
          <p className="text-muted-foreground">Manage and track all physical assets.</p>
        </div>
        <CreateAssetDialog />
      </div>

      <Card>
        <CardContent className="p-6">
          <div className="flex items-center space-x-4 mb-6">
            <div className="relative flex-1 max-w-sm">
              <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
              <Input
                type="search"
                placeholder="Search assets..."
                className="pl-8"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />
            </div>
            <Select value={category || "all"} onValueChange={(val) => setCategory(val === "all" ? undefined : val)}>
              <SelectTrigger className="w-[180px]">
                <SelectValue placeholder="Category" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Categories</SelectItem>
                <SelectItem value="clothing">Clothing</SelectItem>
                <SelectItem value="pharmaceutical">Pharmaceutical</SelectItem>
                <SelectItem value="food">Food</SelectItem>
                <SelectItem value="equipment">Equipment</SelectItem>
                <SelectItem value="other">Other</SelectItem>
              </SelectContent>
            </Select>
            <Select value={status || "all"} onValueChange={(val) => setStatus(val === "all" ? undefined : val)}>
              <SelectTrigger className="w-[180px]">
                <SelectValue placeholder="Status" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Statuses</SelectItem>
                <SelectItem value="active">Active</SelectItem>
                <SelectItem value="inactive">Inactive</SelectItem>
                <SelectItem value="lost">Lost</SelectItem>
                <SelectItem value="in_transit">In Transit</SelectItem>
                <SelectItem value="in_storage">In Storage</SelectItem>
              </SelectContent>
            </Select>
          </div>

          <div className="border rounded-md">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Tag ID</TableHead>
                  <TableHead>Name</TableHead>
                  <TableHead>Category</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead>Location</TableHead>
                  <TableHead>Temp.</TableHead>
                  <TableHead className="text-right">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {isLoading ? (
                  <TableRow>
                    <TableCell colSpan={7} className="text-center py-8">Loading assets...</TableCell>
                  </TableRow>
                ) : assets?.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={7} className="text-center py-8 text-muted-foreground">No assets found.</TableCell>
                  </TableRow>
                ) : (
                  assets?.map((asset) => (
                    <TableRow key={asset.id}>
                      <TableCell className="font-mono text-xs">{asset.tagId}</TableCell>
                      <TableCell className="font-medium">{asset.name}</TableCell>
                      <TableCell className="capitalize">{asset.category}</TableCell>
                      <TableCell>
                        <Badge variant={asset.status === 'active' ? 'default' : asset.status === 'lost' ? 'destructive' : 'secondary'}>
                          {asset.status.replace('_', ' ')}
                        </Badge>
                      </TableCell>
                      <TableCell>{asset.location || 'Unknown'}</TableCell>
                      <TableCell>{asset.temperature ? `${asset.temperature}°C` : '--'}</TableCell>
                      <TableCell className="text-right space-x-2">
                        <Link href={`/assets/${asset.id}`}>
                          <Button variant="ghost" size="icon">
                            <Eye className="h-4 w-4" />
                          </Button>
                        </Link>
                        <Button variant="ghost" size="icon" onClick={() => handleDelete(asset.id)}>
                          <Trash2 className="h-4 w-4 text-destructive" />
                        </Button>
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
