import { SidebarInset, SidebarProvider } from "@/components/ui/sidebar";
import { AppSidebar } from "@/components/layout/app-sidebar";
import { AppHeader } from "@/components/layout/app-header";
import { AuthGuard } from "@/components/layout/auth-guard";

export function DashboardShell({ children }: { children: React.ReactNode }) {
  return (
    <AuthGuard>
      <SidebarProvider>
        <AppSidebar />
        <SidebarInset className="min-w-0 overflow-x-clip bg-background">
          <AppHeader />
          <main className="flex min-w-0 flex-1 flex-col px-3 py-4 sm:px-5 sm:py-6 lg:px-7 lg:py-7 xl:px-8">
            <div className="mx-auto w-full min-w-0 max-w-[1680px]">
              {children}
            </div>
          </main>
        </SidebarInset>
      </SidebarProvider>
    </AuthGuard>
  );
}
