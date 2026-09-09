"use client";

import { LogOut, Menu } from "lucide-react";
import { usePathname } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Separator } from "@/components/ui/separator";
import { SidebarTrigger } from "@/components/ui/sidebar";
import { ThemeToggle } from "@/components/theme/theme-toggle";
import { useAuth } from "@/components/providers/auth-provider";
import { getNavigationForRole } from "@/lib/navigation";

function getPageTitle(pathname: string, role: string) {
  const nav = getNavigationForRole(
    role as "requester" | "manager" | "operator" | "admin"
  );
  for (const group of nav) {
    for (const item of group.items) {
      if (pathname === item.href) return item.title;
      if (item.items) {
        const sub = item.items.find((s) => pathname === s.href);
        if (sub) return sub.title;
      }
      if (item.href !== `/${role}` && pathname.startsWith(item.href)) {
        return item.title;
      }
    }
  }
  return "Tec Service";
}

export function AppHeader() {
  const pathname = usePathname();
  const { user, logout } = useAuth();
  const title = user ? getPageTitle(pathname, user.role) : "Tec Service";

  return (
    <header className="bg-background/80 backdrop-blur-md sticky top-0 z-30 flex h-14 shrink-0 items-center gap-2 border-b px-3 sm:px-4">
      <SidebarTrigger className="-ml-1">
        <Menu className="size-5 lg:hidden" />
      </SidebarTrigger>
      <Separator orientation="vertical" className="mr-1 h-6" />
      <h1 className="min-w-0 flex-1 truncate text-base font-semibold sm:text-lg">
        {title}
      </h1>
      <ThemeToggle />
      <Button variant="ghost" size="sm" onClick={logout} className="gap-1.5">
        <LogOut className="size-4" />
        <span className="hidden sm:inline">Sair</span>
      </Button>
    </header>
  );
}
