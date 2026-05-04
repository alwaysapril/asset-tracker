import { useState, useEffect } from "react";
import { useUpdateAsset, getGetAssetQueryKey, UpdateAssetBodyCategory, UpdateAssetBodyStatus, Asset } from "@workspace/api-client-react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger, DialogFooter } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useToast } from "@/hooks/use-toast";
import { useQueryClient } from "@tanstack/react-query";
import { Edit } from "lucide-react";

export function EditAssetDialog({ asset }: { asset: Asset }) {
  const [open, setOpen] = useState(false);
  const [name, setName] = useState(asset.name);
  const [category, setCategory] = useState<UpdateAssetBodyCategory>(asset.category);
  const [status, setStatus] = useState<UpdateAssetBodyStatus>(asset.status);
  const [location, setLocation] = useState(asset.location || "");
  const [minTemp, setMinTemp] = useState(asset.minTemperature?.toString() || "");
  const [maxTemp, setMaxTemp] = useState(asset.maxTemperature?.toString() || "");
  
  const updateAsset = useUpdateAsset();
  const { toast } = useToast();
  const queryClient = useQueryClient();

  useEffect(() => {
    if (open) {
      setName(asset.name);
      setCategory(asset.category);
      setStatus(asset.status);
      setLocation(asset.location || "");
      setMinTemp(asset.minTemperature?.toString() || "");
      setMaxTemp(asset.maxTemperature?.toString() || "");
    }
  }, [open, asset]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name) return;

    updateAsset.mutate({
      id: asset.id,
      data: {
        name,
        category,
        status,
        location: location || undefined,
        minTemperature: minTemp ? Number(minTemp) : undefined,
        maxTemperature: maxTemp ? Number(maxTemp) : undefined,
      }
    }, {
      onSuccess: () => {
        toast({ title: "Asset updated successfully" });
        queryClient.invalidateQueries({ queryKey: getGetAssetQueryKey(asset.id) });
        setOpen(false);
      }
    });
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button variant="outline" size="sm">
          <Edit className="mr-2 h-4 w-4" /> Edit Asset
        </Button>
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Edit Asset</DialogTitle>
        </DialogHeader>
        <form onSubmit={handleSubmit} className="space-y-4 pt-4">
          <div className="space-y-2">
            <Label htmlFor="edit-name">Asset Name</Label>
            <Input id="edit-name" value={name} onChange={e => setName(e.target.value)} required />
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label>Category</Label>
              <Select value={category} onValueChange={(v: any) => setCategory(v)}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="clothing">Clothing</SelectItem>
                  <SelectItem value="pharmaceutical">Pharmaceutical</SelectItem>
                  <SelectItem value="food">Food</SelectItem>
                  <SelectItem value="equipment">Equipment</SelectItem>
                  <SelectItem value="other">Other</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label>Status</Label>
              <Select value={status} onValueChange={(v: any) => setStatus(v)}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="active">Active</SelectItem>
                  <SelectItem value="inactive">Inactive</SelectItem>
                  <SelectItem value="lost">Lost</SelectItem>
                  <SelectItem value="in_transit">In Transit</SelectItem>
                  <SelectItem value="in_storage">In Storage</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>
          <div className="space-y-2">
            <Label htmlFor="edit-location">Location</Label>
            <Input id="edit-location" value={location} onChange={e => setLocation(e.target.value)} />
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="edit-min-temp">Min Temp (°C)</Label>
              <Input id="edit-min-temp" type="number" step="0.1" value={minTemp} onChange={e => setMinTemp(e.target.value)} />
            </div>
            <div className="space-y-2">
              <Label htmlFor="edit-max-temp">Max Temp (°C)</Label>
              <Input id="edit-max-temp" type="number" step="0.1" value={maxTemp} onChange={e => setMaxTemp(e.target.value)} />
            </div>
          </div>
          <DialogFooter className="mt-6">
            <Button type="submit" disabled={updateAsset.isPending || !name}>
              {updateAsset.isPending ? "Saving..." : "Save Changes"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
