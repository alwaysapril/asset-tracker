import { useState } from "react";
import { useCreateAsset, getListAssetsQueryKey, CreateAssetBodyCategory, CreateAssetBodyStatus } from "@workspace/api-client-react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger, DialogFooter } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useToast } from "@/hooks/use-toast";
import { useQueryClient } from "@tanstack/react-query";
import { Plus } from "lucide-react";

export function CreateAssetDialog() {
  const [open, setOpen] = useState(false);
  const [name, setName] = useState("");
  const [tagId, setTagId] = useState("");
  const [category, setCategory] = useState<CreateAssetBodyCategory>("equipment");
  const [status, setStatus] = useState<CreateAssetBodyStatus>("active");
  const [location, setLocation] = useState("");
  
  const createAsset = useCreateAsset();
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name || !tagId) return;

    createAsset.mutate({
      data: {
        name,
        tagId,
        category,
        status,
        location: location || undefined
      }
    }, {
      onSuccess: () => {
        toast({ title: "Asset created successfully" });
        queryClient.invalidateQueries({ queryKey: getListAssetsQueryKey() });
        setOpen(false);
        setName("");
        setTagId("");
        setLocation("");
      }
    });
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button>
          <Plus className="mr-2 h-4 w-4" /> Add Asset
        </Button>
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Add New Asset</DialogTitle>
        </DialogHeader>
        <form onSubmit={handleSubmit} className="space-y-4 pt-4">
          <div className="space-y-2">
            <Label htmlFor="name">Asset Name</Label>
            <Input id="name" value={name} onChange={e => setName(e.target.value)} required />
          </div>
          <div className="space-y-2">
            <Label htmlFor="tagId">Tag ID (BLE/NFC)</Label>
            <Input id="tagId" value={tagId} onChange={e => setTagId(e.target.value)} required />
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
                  <SelectItem value="in_transit">In Transit</SelectItem>
                  <SelectItem value="in_storage">In Storage</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>
          <div className="space-y-2">
            <Label htmlFor="location">Initial Location (Optional)</Label>
            <Input id="location" value={location} onChange={e => setLocation(e.target.value)} />
          </div>
          <DialogFooter className="mt-6">
            <Button type="submit" disabled={createAsset.isPending || !name || !tagId}>
              {createAsset.isPending ? "Saving..." : "Save Asset"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
