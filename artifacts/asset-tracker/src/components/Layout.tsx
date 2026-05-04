import { Link, useLocation } from "wouter";
import { useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { Activity, AlertCircle, Box, LayoutDashboard, Settings, Users, MapPin, LogOut, Menu, X, ChevronRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/contexts/AuthContext";
import { useLogout, getGetMeQueryKey } from "@workspace/api-client-react";
import { useToast } from "@/hooks/use-toast";

export function Layout({ children }: { children: React.ReactNode }) {
  const [location, setLocation] = useLocation();
  const [mobileOpen, setMobileOpen] = useState(false);
  const { user, isAdmin } = useAuth();
  const queryClient = useQueryClient();
  const { toast } = useToast();

  const logoutMutation = useLogout({
    mutation: {
      onSuccess: () => {
        queryClient.invalidateQueries({ queryKey: getGetMeQueryKey() });
        queryClient.clear();
        setLocation("/login");
      },
      onError: () => {
        toast({ title: "Logout failed", variant: "destructive" });
      },
    },
  });

  const coreNav = [
    { name: "Dashboard", href: "/", icon: LayoutDashboard },
    { name: "Assets", href: "/assets", icon: Box },
    { name: "Alerts", href: "/alerts", icon: AlertCircle },
  ];

  const adminNav = [
    { name: "Users Management", href: "/users", icon: Users },
    { name: "Account Tracking", href: "/account-tracking", icon: MapPin },
  ];

  const bottomNav = [
    { name: "Settings", href: "/settings", icon: Settings },
  ];

  const NavItem = ({ item }: { item: { name: string; href: string; icon: any } }) => {
    const active = item.href === "/"
      ? location === "/"
      : location.startsWith(item.href);
    return (
      <li>
        <Link
          href={item.href}
          onClick={() => setMobileOpen(false)}
          className={`flex items-center px-3 py-2 text-sm font-medium rounded-md transition-colors group ${
            active
              ? "bg-primary/10 text-primary"
              : "text-muted-foreground hover:bg-muted hover:text-foreground"
          }`}
        >
          <item.icon className="w-4 h-4 mr-3 shrink-0" />
          {item.name}
          {active && <ChevronRight className="ml-auto w-3.5 h-3.5 text-primary" />}
        </Link>
      </li>
    );
  };

  const Sidebar = () => (
    <div className="w-60 border-r border-border bg-card flex flex-col h-full">
      <div className="h-14 flex items-center px-5 border-b border-border shrink-0">
        <Activity className="w-5 h-5 text-primary mr-2.5 shrink-0" />
        <span className="font-bold text-base tracking-tight text-foreground uppercase">SKAIChips</span>
      </div>

      <nav className="flex-1 overflow-y-auto py-3">
        <div className="px-3 mb-1">
          <p className="text-[10px] font-semibold uppercase tracking-wider text-muted-foreground/60 px-3 mb-1">Main</p>
          <ul className="space-y-0.5">
            {coreNav.map(item => <NavItem key={item.href} item={item} />)}
          </ul>
        </div>

        {isAdmin && (
          <div className="px-3 mt-4 mb-1">
            <p className="text-[10px] font-semibold uppercase tracking-wider text-muted-foreground/60 px-3 mb-1">Admin</p>
            <ul className="space-y-0.5">
              {adminNav.map(item => <NavItem key={item.href} item={item} />)}
            </ul>
          </div>
        )}

        <div className="px-3 mt-4">
          <ul className="space-y-0.5">
            {bottomNav.map(item => <NavItem key={item.href} item={item} />)}
          </ul>
        </div>
      </nav>

      <div className="p-4 border-t border-border shrink-0">
        <div className="flex items-center justify-between mb-3">
          <div className="flex items-center text-xs text-muted-foreground min-w-0">
            <div className="w-2 h-2 rounded-full bg-green-500 mr-2 shrink-0" />
            <span className="truncate">System Online</span>
          </div>
        </div>
        <div className="flex items-center justify-between">
          <div className="min-w-0 flex-1">
            <p className="text-xs font-medium text-foreground truncate">{user?.name}</p>
            <p className="text-[11px] text-muted-foreground capitalize">{user?.role}</p>
          </div>
          <Button
            variant="ghost"
            size="icon"
            className="h-7 w-7 text-muted-foreground hover:text-destructive shrink-0 ml-2"
            onClick={() => logoutMutation.mutate({})}
            disabled={logoutMutation.isPending}
            title="Sign out"
          >
            <LogOut className="h-3.5 w-3.5" />
          </Button>
        </div>
      </div>
    </div>
  );

  return (
    <div className="flex h-screen w-full bg-background overflow-hidden text-foreground">
      {/* Desktop Sidebar */}
      <div className="hidden md:flex flex-col shrink-0">
        <Sidebar />
      </div>

      {/* Mobile Sidebar Overlay */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 flex md:hidden">
          <div className="absolute inset-0 bg-black/40" onClick={() => setMobileOpen(false)} />
          <div className="relative z-10 flex flex-col w-60">
            <Sidebar />
          </div>
        </div>
      )}

      {/* Main Content */}
      <div className="flex-1 flex flex-col h-full overflow-hidden min-w-0">
        <header className="h-14 border-b border-border bg-card flex items-center justify-between px-6 shrink-0">
          <div className="flex items-center gap-3">
            <Button
              variant="ghost"
              size="icon"
              className="h-8 w-8 md:hidden text-muted-foreground"
              onClick={() => setMobileOpen(true)}
            >
              <Menu className="h-4 w-4" />
            </Button>
            <h1 className="text-sm font-semibold text-foreground tracking-tight hidden sm:block">
              Intelligent Asset Tracker
            </h1>
          </div>
          <div className="flex items-center gap-2">
            <div className="hidden sm:flex items-center gap-2 text-xs text-muted-foreground mr-2">
              <span className="font-medium text-foreground">{user?.name}</span>
              {isAdmin && (
                <span className="bg-purple-100 text-purple-700 text-[10px] font-semibold px-1.5 py-0.5 rounded uppercase tracking-wide">
                  Admin
                </span>
              )}
            </div>
            <Button
              variant="outline"
              size="sm"
              className="h-7 text-xs gap-1.5"
              onClick={() => logoutMutation.mutate({})}
              disabled={logoutMutation.isPending}
            >
              <LogOut className="h-3 w-3" />
              <span className="hidden sm:inline">Sign out</span>
            </Button>
          </div>
        </header>
        <main className="flex-1 overflow-y-auto p-6 md:p-8">
          {children}
        </main>
      </div>
    </div>
  );
}
