import { useState } from "react";
import { useAddAssetLocation, useAddAssetTemperature, getGetAssetLocationsQueryKey, getGetAssetTemperaturesQueryKey, getGetAssetQueryKey, CreateLocationBodyStage } from "@workspace/api-client-react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger, DialogFooter } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useToast } from "@/hooks/use-toast";
import { useQueryClient } from "@tanstack/react-query";
import { MapPin, Thermometer } from "lucide-react";

export function SimulateReadingDialog({ assetId }: { assetId: number }) {
  const [openLoc, setOpenLoc] = useState(false);
  const [openTemp, setOpenTemp] = useState(false);

  const [location, setLocation] = useState("");
  const [stage, setStage] = useState<CreateLocationBodyStage>("warehouse");
  
  const [temperature, setTemperature] = useState("");

  const addLocation = useAddAssetLocation();
  const addTemp = useAddAssetTemperature();
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const handleAddLocation = (e: React.FormEvent) => {
    e.preventDefault();
    if (!location) return;

    addLocation.mutate({
      id: assetId,
      data: { location, stage }
    }, {
      onSuccess: () => {
        toast({ title: "Location updated" });
        queryClient.invalidateQueries({ queryKey: getGetAssetLocationsQueryKey(assetId) });
        queryClient.invalidateQueries({ queryKey: getGetAssetQueryKey(assetId) });
        setOpenLoc(false);
        setLocation("");
      }
    });
  };

  const handleAddTemp = (e: React.FormEvent) => {
    e.preventDefault();
    if (!temperature) return;

    addTemp.mutate({
      id: assetId,
      data: { temperature: Number(temperature) }
    }, {
      onSuccess: () => {
        toast({ title: "Temperature logged" });
        queryClient.invalidateQueries({ queryKey: getGetAssetTemperaturesQueryKey(assetId) });
        queryClient.invalidateQueries({ queryKey: getGetAssetQueryKey(assetId) });
        setOpenTemp(false);
        setTemperature("");
      }
    });
  };

  return (
    <div className="flex space-x-2">
      <Dialog open={openLoc} onOpenChange={setOpenLoc}>
        <DialogTrigger asChild>
          <Button variant="outline" size="sm">
            <MapPin className="mr-2 h-4 w-4" /> Simulate Move
          </Button>
        </DialogTrigger>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Update Location</DialogTitle>
          </DialogHeader>
          <form onSubmit={handleAddLocation} className="space-y-4 pt-4">
            <div className="space-y-2">
              <Label>Location Name</Label>
              <Input value={location} onChange={e => setLocation(e.target.value)} required placeholder="e.g. Loading Dock B" />
            </div>
            <div className="space-y-2">
              <Label>Stage</Label>
              <Select value={stage} onValueChange={(v: any) => setStage(v)}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="factory">Factory</SelectItem>
                  <SelectItem value="transport">Transport</SelectItem>
                  <SelectItem value="warehouse">Warehouse</SelectItem>
                  <SelectItem value="hospital">Hospital</SelectItem>
                  <SelectItem value="other">Other</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <DialogFooter>
              <Button type="submit" disabled={addLocation.isPending || !location}>Save</Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      <Dialog open={openTemp} onOpenChange={setOpenTemp}>
        <DialogTrigger asChild>
          <Button variant="outline" size="sm">
            <Thermometer className="mr-2 h-4 w-4" /> Log Temp
          </Button>
        </DialogTrigger>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Log Temperature Reading</DialogTitle>
          </DialogHeader>
          <form onSubmit={handleAddTemp} className="space-y-4 pt-4">
            <div className="space-y-2">
              <Label>Temperature (°C)</Label>
              <Input type="number" step="0.1" value={temperature} onChange={e => setTemperature(e.target.value)} required />
            </div>
            <DialogFooter>
              <Button type="submit" disabled={addTemp.isPending || !temperature}>Save</Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
