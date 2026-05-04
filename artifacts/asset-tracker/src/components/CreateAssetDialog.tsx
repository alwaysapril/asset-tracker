import { useState } from "react";
import { useCreateAsset, getListAssetsQueryKey, useListUsers, getListUsersQueryKey } from "@workspace/api-client-react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger, DialogFooter } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Plus } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { useQueryClient } from "@tanstack/react-query";

export function CreateAssetDialog() {
  const [open, setOpen] = useState(false);
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const createAsset = useCreateAsset();

  const { data: users } = useListUsers({ query: { queryKey: getListUsersQueryKey() } });

  const [formData, setFormData] = useState<any>({
    tagId: "",
    name: "",
    category: "equipment",
    status: "active",
    location: "",
    description: "",
    minTemperature: "",
    maxTemperature: "",
    batteryLevel: "100",
    assignedUserId: "none",
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    
    const payload: any = {
      tagId: formData.tagId,
      name: formData.name,
      category: formData.category,
      status: formData.status,
    };

    if (formData.location) payload.location = formData.location;
    if (formData.description) payload.description = formData.description;
    if (formData.minTemperature !== "") payload.minTemperature = Number(formData.minTemperature);
    if (formData.maxTemperature !== "") payload.maxTemperature = Number(formData.maxTemperature);
    if (formData.batteryLevel !== "") payload.batteryLevel = Number(formData.batteryLevel);
    if (formData.assignedUserId !== "none") payload.assignedUserId = Number(formData.assignedUserId);

    createAsset.mutate({ data: payload }, {
      onSuccess: () => {
        toast({ title: "Asset created successfully" });
        queryClient.invalidateQueries({ queryKey: getListAssetsQueryKey() });
        setOpen(false);
        setFormData({
          tagId: "", name: "", category: "equipment", status: "active",
          location: "", description: "", minTemperature: "", maxTemperature: "", batteryLevel: "100", assignedUserId: "none"
        });
      },
      onError: (err: any) => {
        toast({ title: "Failed to create asset", description: err.message, variant: "destructive" });
      }
    });
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button className="shadow-sm">
          <Plus className="mr-2 h-4 w-4" /> Add Asset
        </Button>
      </DialogTrigger>
      <DialogContent className="sm:max-w-[600px]">
        <DialogHeader>
          <DialogTitle>Register New Asset</DialogTitle>
        </DialogHeader>
        <form onSubmit={handleSubmit} className="space-y-4 py-4">
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="tagId" className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">Intelligent Tag ID *</Label>
              <Input id="tagId" required value={formData.tagId} onChange={(e) => setFormData({...formData, tagId: e.target.value})} placeholder="e.g. TAG-8492" />
            </div>
            <div className="space-y-2">
              <Label htmlFor="name" className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">Asset Name *</Label>
              <Input id="name" required value={formData.name} onChange={(e) => setFormData({...formData, name: e.target.value})} placeholder="e.g. Centrifuge Beta" />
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
              <Label className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">Initial Status *</Label>
              <Select value={formData.status} onValueChange={(v) => setFormData({...formData, status: v})}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="active">Active</SelectItem>
                  <SelectItem value="in_storage">In Storage</SelectItem>
                  <SelectItem value="in_transit">In Transit</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label htmlFor="location" className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">Location</Label>
              <Input id="location" value={formData.location} onChange={(e) => setFormData({...formData, location: e.target.value})} placeholder="e.g. Warehouse A" />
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
              <Label htmlFor="minTemp" className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">Min Temp (°C)</Label>
              <Input id="minTemp" type="number" step="0.1" value={formData.minTemperature} onChange={(e) => setFormData({...formData, minTemperature: e.target.value})} />
            </div>
            <div className="space-y-2">
              <Label htmlFor="maxTemp" className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">Max Temp (°C)</Label>
              <Input id="maxTemp" type="number" step="0.1" value={formData.maxTemperature} onChange={(e) => setFormData({...formData, maxTemperature: e.target.value})} />
            </div>
          </div>
          <div className="space-y-2">
            <Label htmlFor="description" className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">Description</Label>
            <Textarea id="description" value={formData.description} onChange={(e) => setFormData({...formData, description: e.target.value})} />
          </div>
          <DialogFooter className="mt-6">
            <Button type="button" variant="outline" onClick={() => setOpen(false)}>Cancel</Button>
            <Button type="submit" disabled={createAsset.isPending}>{createAsset.isPending ? "Creating..." : "Register Asset"}</Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
