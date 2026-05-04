import { useState } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger, DialogFooter } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { MapPin, Thermometer } from "lucide-react";

export function SimulateReadingDialog({ assetId }: { assetId: number }) {
  const [openLoc, setOpenLoc] = useState(false);
  const [openTemp, setOpenTemp] = useState(false);

  const [location, setLocation] = useState("");
  const [stage, setStage] = useState<string>("warehouse");
  
  const [temperature, setTemperature] = useState("");

  const handleAddLocation = (e: React.FormEvent) => {
    e.preventDefault();
    if (!location) return;
    setOpenLoc(false);
    setLocation("");
  };

  const handleAddTemp = (e: React.FormEvent) => {
    e.preventDefault();
    if (!temperature) return;
    setOpenTemp(false);
    setTemperature("");
  };

  return (
    <div className="flex space-x-2">
      <Dialog open={openLoc} onOpenChange={setOpenLoc}>
        <DialogTrigger asChild>
          <Button variant="outline" className="shadow-sm font-medium border-border">
            <MapPin className="mr-2 h-4 w-4" /> Move Asset
          </Button>
        </DialogTrigger>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Update Asset Location</DialogTitle>
          </DialogHeader>
          <form onSubmit={handleAddLocation} className="space-y-4 pt-4">
            <div className="space-y-2">
              <Label className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">Location Name</Label>
              <Input value={location} onChange={e => setLocation(e.target.value)} required placeholder="e.g. Loading Dock B" />
            </div>
            <div className="space-y-2">
              <Label className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">Stage</Label>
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
              <Button type="button" variant="outline" onClick={() => setOpenLoc(false)}>Cancel</Button>
              <Button type="submit" disabled={!location}>Update Location</Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      <Dialog open={openTemp} onOpenChange={setOpenTemp}>
        <DialogTrigger asChild>
          <Button variant="outline" className="shadow-sm font-medium border-border">
            <Thermometer className="mr-2 h-4 w-4" /> Log Temp
          </Button>
        </DialogTrigger>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Log Temperature Reading</DialogTitle>
          </DialogHeader>
          <form onSubmit={handleAddTemp} className="space-y-4 pt-4">
            <div className="space-y-2">
              <Label className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">Temperature (°C)</Label>
              <Input type="number" step="0.1" value={temperature} onChange={e => setTemperature(e.target.value)} required />
            </div>
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setOpenTemp(false)}>Cancel</Button>
              <Button type="submit" disabled={!temperature}>Save Reading</Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
