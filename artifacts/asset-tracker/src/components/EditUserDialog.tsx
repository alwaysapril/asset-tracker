import { useState, useEffect } from "react";
import { useUpdateUser, getListUsersQueryKey, User } from "@workspace/api-client-react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger, DialogFooter } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useToast } from "@/hooks/use-toast";
import { useQueryClient } from "@tanstack/react-query";

export function EditUserDialog({ user, trigger }: { user: User, trigger?: React.ReactNode }) {
  const [open, setOpen] = useState(false);
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const updateUser = useUpdateUser();

  const [formData, setFormData] = useState<any>({
    name: "",
    email: "",
    password: "",
    role: "user",
    company: "",
    department: "",
    phone: "",
    status: "active",
  });

  useEffect(() => {
    if (open && user) {
      setFormData({
        name: user.name,
        email: user.email,
        password: "", // Keep password empty
        role: user.role,
        company: user.company || "",
        department: user.department || "",
        phone: user.phone || "",
        status: user.status,
      });
    }
  }, [open, user]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    
    const payload: any = {
      name: formData.name,
      email: formData.email,
      role: formData.role,
      status: formData.status,
      company: formData.company || null,
      department: formData.department || null,
      phone: formData.phone || null,
    };

    if (formData.password) {
      payload.password = formData.password;
    }

    updateUser.mutate({ id: user.id, data: payload }, {
      onSuccess: () => {
        toast({ title: "User updated successfully" });
        queryClient.invalidateQueries({ queryKey: getListUsersQueryKey() });
        setOpen(false);
      },
      onError: (err: any) => {
        toast({ title: "Failed to update user", description: err.message, variant: "destructive" });
      }
    });
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        {trigger || <Button variant="outline" size="sm">Edit User</Button>}
      </DialogTrigger>
      <DialogContent className="sm:max-w-[500px]">
        <DialogHeader>
          <DialogTitle>Edit User Details</DialogTitle>
        </DialogHeader>
        <form onSubmit={handleSubmit} className="space-y-4 py-4">
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="edit-userName" className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">Full Name *</Label>
              <Input id="edit-userName" required value={formData.name} onChange={(e) => setFormData({...formData, name: e.target.value})} />
            </div>
            <div className="space-y-2">
              <Label htmlFor="edit-userEmail" className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">Email Address *</Label>
              <Input id="edit-userEmail" type="email" required value={formData.email} onChange={(e) => setFormData({...formData, email: e.target.value})} />
            </div>
            <div className="space-y-2">
              <Label htmlFor="edit-userPassword" className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">New Password</Label>
              <Input id="edit-userPassword" type="password" value={formData.password} onChange={(e) => setFormData({...formData, password: e.target.value})} placeholder="Leave blank to keep current" />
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
              <Label htmlFor="edit-userCompany" className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">Company</Label>
              <Input id="edit-userCompany" value={formData.company} onChange={(e) => setFormData({...formData, company: e.target.value})} />
            </div>
            <div className="space-y-2">
              <Label htmlFor="edit-userDept" className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">Department</Label>
              <Input id="edit-userDept" value={formData.department} onChange={(e) => setFormData({...formData, department: e.target.value})} />
            </div>
            <div className="space-y-2">
              <Label className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">Status *</Label>
              <Select value={formData.status} onValueChange={(v) => setFormData({...formData, status: v})}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="active">Active</SelectItem>
                  <SelectItem value="inactive">Inactive</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label htmlFor="edit-userPhone" className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">Phone Number</Label>
              <Input id="edit-userPhone" type="tel" value={formData.phone} onChange={(e) => setFormData({...formData, phone: e.target.value})} />
            </div>
          </div>
          <DialogFooter className="mt-6">
            <Button type="button" variant="outline" onClick={() => setOpen(false)}>Cancel</Button>
            <Button type="submit" disabled={updateUser.isPending}>{updateUser.isPending ? "Saving..." : "Save Changes"}</Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
