import { AdminSidebar } from "./AdminSidebar";
import { Bell, Search } from "lucide-react";
import { Link } from "wouter";

type AdminLayoutProps = {
  children: React.ReactNode;
};

export function AdminLayout({ children }: AdminLayoutProps) {
  return (
    <div className="flex min-h-[100dvh] w-full bg-[#f5f6f2]">
      <AdminSidebar />
      <main className="flex min-h-[100dvh] min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-10 flex h-[72px] items-center justify-between border-b border-border/70 bg-[#f5f6f2]/95 px-5 backdrop-blur md:px-8">
          <div className="ml-12 flex items-center gap-2 text-sm text-muted-foreground lg:ml-0"><span className="hidden sm:inline">AbhiMart</span><span>/</span><span className="font-medium text-foreground">Admin workspace</span></div>
          <div className="flex items-center gap-2"><Link href="/admin/notifications" className="relative rounded-lg p-2 text-muted-foreground transition-colors hover:bg-muted hover:text-foreground" aria-label="Notifications" data-testid="link-admin-notifications-top"><Bell className="h-5 w-5" /></Link><div className="flex h-9 w-9 items-center justify-center rounded-full bg-[#f0c66a] text-sm font-bold text-[#523c16]">A</div></div>
        </header>
        <div className="flex-1 overflow-y-auto p-5 md:p-8">
          {children}
        </div>
      </main>
    </div>
  );
}
