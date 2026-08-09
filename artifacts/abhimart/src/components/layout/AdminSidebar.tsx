import { Link, useLocation } from "wouter";
import { 
  LayoutDashboard, 
  Package, 
  Tags, 
  ShoppingCart, 
  Users, 
  TicketPercent,
  LogOut,
  ArrowLeft,
  Image,
  Boxes,
  BarChart3,
  MessageSquareQuote,
  Bell,
  Settings2,
  Menu,
  X,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/context/AuthContext";
import { useState } from "react";

const NAV_ITEMS = [
  { href: "/admin", label: "Dashboard", icon: LayoutDashboard },
  { href: "/admin/products", label: "Products", icon: Package },
  { href: "/admin/categories", label: "Categories", icon: Tags },
  { href: "/admin/orders", label: "Orders", icon: ShoppingCart },
  { href: "/admin/users", label: "Users", icon: Users },
  { href: "/admin/coupons", label: "Coupons", icon: TicketPercent },
  { href: "/admin/banners", label: "Banners", icon: Image },
  { href: "/admin/inventory", label: "Inventory", icon: Boxes },
  { href: "/admin/analytics", label: "Analytics", icon: BarChart3 },
  { href: "/admin/reviews", label: "Reviews", icon: MessageSquareQuote },
  { href: "/admin/notifications", label: "Notifications", icon: Bell },
  { href: "/admin/settings", label: "Settings", icon: Settings2 },
];

export function AdminSidebar() {
  const [location] = useLocation();
  const { logout } = useAuth();
  const [open, setOpen] = useState(false);

  return (
    <>
      <Button variant="outline" size="icon" className="fixed left-4 top-4 z-40 lg:hidden" onClick={() => setOpen(!open)} aria-label="Toggle admin navigation">
        {open ? <X /> : <Menu />}
      </Button>
      <aside className={cn("fixed inset-y-0 left-0 z-30 flex w-72 flex-col border-r border-sidebar-border bg-sidebar shadow-xl transition-transform lg:sticky lg:top-0 lg:h-[100dvh] lg:translate-x-0 lg:shadow-none", open ? "translate-x-0" : "-translate-x-full")}>
      <div className="flex items-center gap-3 border-b border-sidebar-border p-5">
        <div className="rounded-xl bg-primary p-2 text-primary-foreground shadow-sm">
          <ShoppingCart className="w-5 h-5" />
        </div>
        <div><p className="font-serif text-xl font-semibold tracking-tight text-foreground">AbhiMart</p><p className="text-[10px] font-bold uppercase tracking-[0.18em] text-primary">Operations desk</p></div>
      </div>
      
      <div className="flex-1 overflow-y-auto py-5">
        <p className="px-5 pb-2 text-[10px] font-bold uppercase tracking-[0.18em] text-muted-foreground">Workspace</p>
        <nav className="space-y-1 px-3">
          {NAV_ITEMS.map((item) => {
            const isActive = item.href === "/admin" ? location === item.href : location.startsWith(item.href);
            return (
              <Link key={item.href} href={item.href} onClick={() => setOpen(false)} data-testid={`link-admin-${item.label.toLowerCase()}`}>
                <span className={cn(
                  "flex cursor-pointer items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-colors",
                  isActive 
                    ? "bg-primary text-primary-foreground shadow-sm" 
                    : "text-sidebar-foreground hover:bg-sidebar-accent/60 hover:text-sidebar-foreground"
                )}>
                  <item.icon className={cn("h-4 w-4", isActive ? "text-primary-foreground" : "text-muted-foreground")} />
                  {item.label}
                </span>
              </Link>
            );
          })}
        </nav>
      </div>

      <div className="space-y-2 border-t border-sidebar-border p-4">
        <Link href="/" onClick={() => setOpen(false)}>
          <Button variant="outline" className="h-10 w-full justify-start gap-2">
            <ArrowLeft className="w-4 h-4" />
            Back to Store
          </Button>
        </Link>
        <Button 
          variant="ghost" 
           className="h-10 w-full justify-start gap-2 text-destructive hover:bg-destructive/10 hover:text-destructive"
          onClick={logout}
        >
          <LogOut className="w-4 h-4" />
          Logout
        </Button>
      </div>
      </aside>
      {open && <button aria-label="Close navigation" className="fixed inset-0 z-20 bg-foreground/20 lg:hidden" onClick={() => setOpen(false)} />}
    </>
  );
}
