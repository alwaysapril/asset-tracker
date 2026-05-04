import { useState } from "react";
import { useCreateUser, getListUsersQueryKey } from "@workspace/api-client-react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger, DialogFooter } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Plus } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { useQueryClient } from "@tanstack/react-query";

export function CreateUserDialog() {
  const [open, setOpen] = useState(false);
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const createUser = useCreateUser();

  const [formData, setFormData] = useState<any>({
    name: "",
    email: "",
    password: "",
    role: "user",
    company: "",
    department: "",
    phone: "",
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    
    createUser.mutate({ data: formData }, {
      onSuccess: () => {
        toast({ title: "User created successfully" });
        queryClient.invalidateQueries({ queryKey: getListUsersQueryKey() });
        setOpen(false);
        setFormData({
          name: "", email: "", password: "", role: "user",
          company: "", department: "", phone: ""
        });
      },
      onError: (err: any) => {
        toast({ title: "Failed to create user", description: err.message, variant: "destructive" });
      }
    });
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button className="shadow-sm">
          <Plus className="mr-2 h-4 w-4" /> Add User
        </Button>
      </DialogTrigger>
      <DialogContent className="sm:max-w-[500px]">
        <DialogHeader>
          <DialogTitle>Add New User</DialogTitle>
        </DialogHeader>
        <form onSubmit={handleSubmit} className="space-y-4 py-4">
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="userName" className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">Full Name *</Label>
              <Input id="userName" required value={formData.name} onChange={(e) => setFormData({...formData, name: e.target.value})} placeholder="e.g. Jane Doe" />
            </div>
            <div className="space-y-2">
              <Label htmlFor="userEmail" className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">Email Address *</Label>
              <Input id="userEmail" type="email" required value={formData.email} onChange={(e) => setFormData({...formData, email: e.target.value})} placeholder="jane@skaichips.com" />
            </div>
            <div className="space-y-2">
              <Label htmlFor="userPassword" className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">Password *</Label>
              <Input id="userPassword" type="password" required value={formData.password} onChange={(e) => setFormData({...formData, password: e.target.value})} />
            </div>
            <div className="space-y-2">
              <Label className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">Role *</Label>
              <Select value={formData.role} onValueChange={(v) => setFormData({...formData, role: v})}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="user">User</SelectItem>
                  <SelectItem value="admin">Administrator</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label htmlFor="userCompany" className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">Company</Label>
              <Input id="userCompany" value={formData.company} onChange={(e) => setFormData({...formData, company: e.target.value})} placeholder="SKAIChips" />
            </div>
            <div className="space-y-2">
              <Label htmlFor="userDept" className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">Department</Label>
              <Input id="userDept" value={formData.department} onChange={(e) => setFormData({...formData, department: e.target.value})} placeholder="Logistics" />
            </div>
          </div>
          <div className="space-y-2">
            <Label htmlFor="userPhone" className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">Phone Number</Label>
            <Input id="userPhone" type="tel" value={formData.phone} onChange={(e) => setFormData({...formData, phone: e.target.value})} placeholder="+1 (555) 000-0000" />
          </div>
          <DialogFooter className="mt-6">
            <Button type="button" variant="outline" onClick={() => setOpen(false)}>Cancel</Button>
            <Button type="submit" disabled={createUser.isPending}>{createUser.isPending ? "Creating..." : "Create User"}</Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
