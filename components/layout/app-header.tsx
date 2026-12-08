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
  return "Support_MS";
}

export function AppHeader() {
  const pathname = usePathname();
  const { user, logout } = useAuth();
  const title = user ? getPageTitle(pathname, user.role) : "Support_MS";

  return (
    <header className="sticky top-0 z-30 flex h-16 shrink-0 items-center gap-3 border-b border-border/80 bg-background/85 px-3 backdrop-blur-xl sm:px-5">
      <SidebarTrigger className="-ml-1 size-9 rounded-xl">
        <Menu className="size-5 lg:hidden" />
      </SidebarTrigger>
      <Separator orientation="vertical" className="mr-1 h-6" />
      <div className="min-w-0 flex-1">
        <p className="truncate text-[10px] font-semibold uppercase tracking-[0.16em] text-muted-foreground">
          Support_MS
        </p>
        <h1 className="truncate text-sm font-semibold tracking-tight sm:text-base">
          {title}
        </h1>
      </div>
      <ThemeToggle />
      <Button variant="ghost" size="sm" onClick={logout} className="h-9 gap-2 rounded-xl px-2.5 sm:px-3">
        <LogOut className="size-4" />
        <span className="hidden sm:inline">Terminar sessão</span>
        <span className="sr-only sm:hidden">Sair</span>
      </Button>
    </header>
  );
}
