"use client";

import { ThemeProvider } from "next-themes";
import { TooltipProvider } from "@/components/ui/tooltip";
import { AuthProvider } from "@/components/providers/auth-provider";
import { TicketProvider } from "@/components/providers/ticket-provider";

export function Providers({ children }: { children: React.ReactNode }) {
  return (
    <ThemeProvider attribute="class" defaultTheme="system" enableSystem>
      <TooltipProvider>
        <AuthProvider><TicketProvider>{children}</TicketProvider></AuthProvider>
      </TooltipProvider>
    </ThemeProvider>
  );
}
