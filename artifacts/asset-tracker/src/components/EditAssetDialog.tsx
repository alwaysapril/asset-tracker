import { useState, useEffect } from "react";
import { useUpdateAsset, getGetAssetQueryKey, useListUsers, getListUsersQueryKey, Asset } from "@workspace/api-client-react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger, DialogFooter } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useToast } from "@/hooks/use-toast";
import { useQueryClient } from "@tanstack/react-query";

export function EditAssetDialog({ asset, trigger }: { asset: Asset, trigger?: React.ReactNode }) {
  const [open, setOpen] = useState(false);
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const updateAsset = useUpdateAsset();

  const { data: users } = useListUsers({ query: { queryKey: getListUsersQueryKey() } });

  const [formData, setFormData] = useState<any>({
    name: "",
    category: "equipment",
    status: "active",
    location: "",
    description: "",
    minTemperature: "",
    maxTemperature: "",
    batteryLevel: "",
    assignedUserId: "none",
  });

  useEffect(() => {
    if (open && asset) {
      setFormData({
        name: asset.name,
        category: asset.category,
        status: asset.status,
        location: asset.location || "",
        description: asset.description || "",
        minTemperature: asset.minTemperature?.toString() ?? "",
        maxTemperature: asset.maxTemperature?.toString() ?? "",
        batteryLevel: asset.batteryLevel?.toString() ?? "",
        assignedUserId: asset.assignedUserId?.toString() || "none",
      });
    }
  }, [open, asset]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    
    const payload: any = {
      name: formData.name,
      category: formData.category,
      status: formData.status,
      location: formData.location || null,
      description: formData.description || null,
      minTemperature: formData.minTemperature !== "" ? Number(formData.minTemperature) : null,
      maxTemperature: formData.maxTemperature !== "" ? Number(formData.maxTemperature) : null,
      batteryLevel: formData.batteryLevel !== "" ? Number(formData.batteryLevel) : null,
      assignedUserId: formData.assignedUserId !== "none" ? Number(formData.assignedUserId) : null,
    };

    updateAsset.mutate({ id: asset.id, data: payload }, {
      onSuccess: () => {
        toast({ title: "Asset updated successfully" });
        queryClient.invalidateQueries({ queryKey: getGetAssetQueryKey(asset.id) });
        queryClient.invalidateQueries({ queryKey: ['/api/assets'] });
        setOpen(false);
      },
      onError: (err: any) => {
        toast({ title: "Failed to update asset", description: err.message, variant: "destructive" });
      }
    });
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        {trigger || <Button variant="outline" size="sm">Edit Asset</Button>}
      </DialogTrigger>
      <DialogContent className="sm:max-w-[600px]">
        <DialogHeader>
          <DialogTitle>Edit Asset Details</DialogTitle>
        </DialogHeader>
        <form onSubmit={handleSubmit} className="space-y-4 py-4">
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="edit-name" className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">Asset Name *</Label>
              <Input id="edit-name" required value={formData.name} onChange={(e) => setFormData({...formData, name: e.target.value})} />
            </div>
            <div className="space-y-2">
              <Label className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">Category *</Label>
              <Select value={formData.category} onValueChange={(v) => setFormData({...formData, category: v})}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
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
            </div>
            <div className="space-y-2">
              <Label className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">Status *</Label>
              <Select value={formData.status} onValueChange={(v) => setFormData({...formData, status: v})}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="active">Active</SelectItem>
                  <SelectItem value="in_storage">In Storage</SelectItem>
                  <SelectItem value="in_transit">In Transit</SelectItem>
                  <SelectItem value="warning">Warning</SelectItem>
                  <SelectItem value="lost">Lost</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label htmlFor="edit-location" className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">Location</Label>
              <Input id="edit-location" value={formData.location} onChange={(e) => setFormData({...formData, location: e.target.value})} />
            </div>
            <div className="space-y-2">
              <Label className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">Assign To User</Label>
              <Select value={formData.assignedUserId} onValueChange={(v) => setFormData({...formData, assignedUserId: v})}>
                <SelectTrigger><SelectValue placeholder="Unassigned" /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="none">Unassigned</SelectItem>
                  {users?.map(u => <SelectItem key={u.id} value={u.id.toString()}>{u.name}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label htmlFor="edit-battery" className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">Battery Level (%)</Label>
              <Input id="edit-battery" type="number" min="0" max="100" value={formData.batteryLevel} onChange={(e) => setFormData({...formData, batteryLevel: e.target.value})} />
            </div>
            <div className="space-y-2">
              <Label htmlFor="edit-minTemp" className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">Min Temp (°C)</Label>
              <Input id="edit-minTemp" type="number" step="0.1" value={formData.minTemperature} onChange={(e) => setFormData({...formData, minTemperature: e.target.value})} />
            </div>
            <div className="space-y-2">
              <Label htmlFor="edit-maxTemp" className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">Max Temp (°C)</Label>
              <Input id="edit-maxTemp" type="number" step="0.1" value={formData.maxTemperature} onChange={(e) => setFormData({...formData, maxTemperature: e.target.value})} />
            </div>
          </div>
          <div className="space-y-2">
            <Label htmlFor="edit-description" className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">Description</Label>
            <Textarea id="edit-description" value={formData.description} onChange={(e) => setFormData({...formData, description: e.target.value})} />
          </div>
          <DialogFooter className="mt-6">
            <Button type="button" variant="outline" onClick={() => setOpen(false)}>Cancel</Button>
            <Button type="submit" disabled={updateAsset.isPending}>{updateAsset.isPending ? "Saving..." : "Save Changes"}</Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
