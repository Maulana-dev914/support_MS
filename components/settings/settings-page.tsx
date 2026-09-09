"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { ChevronRight, UserCircle } from "lucide-react";
import { PageShell } from "@/components/layout/page-shell";
import { PwaStatus } from "@/components/pwa/pwa-status";
import { ThemeToggle } from "@/components/theme/theme-toggle";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { useAuth } from "@/components/providers/auth-provider";
import { getDepartment, getFaculty, roleLabels } from "@/lib/mock/data";
import { roleBadgeClass } from "@/lib/theme/role-colors";
import { cn } from "@/lib/utils";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";

interface SettingsPageProps {
  settingsBackHref: string;
}

export function SettingsPage({ settingsBackHref }: SettingsPageProps) {
  const router = useRouter();
  const { user } = useAuth();
  if (!user) return null;

  const faculty = getFaculty(user.facultyId);
  const department = getDepartment(user.departmentId);
  const initials = user.name
    .split(" ")
    .map((n) => n[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();

  return (
    <PageShell>
      <button
        type="button"
        onClick={() => router.push("/profile")}
        className="group bg-card hover:border-primary/30 w-full rounded-xl border border-border p-4 text-left shadow-sm transition-all hover:shadow-md"
      >
        <div className="flex items-center gap-4">
          <Avatar className="size-14 border-2 border-sky-200 dark:border-sky-700">
            <AvatarFallback className="bg-sky-100 text-lg font-bold text-sky-800 dark:bg-sky-900 dark:text-sky-200">
              {initials}
            </AvatarFallback>
          </Avatar>
          <div className="min-w-0 flex-1">
            <p className="text-foreground font-semibold">{user.name}</p>
            <p className="text-muted-foreground truncate text-sm dark:text-foreground/70">
              {user.email}
            </p>
            <span
              className={cn(
                "mt-1.5 inline-block rounded-full border px-2 py-0.5 text-[10px] font-medium",
                roleBadgeClass[user.role]
              )}
            >
              {roleLabels[user.role]}
            </span>
          </div>
          <div className="flex shrink-0 flex-col items-end gap-1">
            <span className="flex items-center gap-1 text-sm font-medium text-sky-700 dark:text-sky-300">
              <UserCircle className="size-4" />
              O meu perfil
            </span>
            <ChevronRight className="size-5 text-sky-500 transition-transform group-hover:translate-x-0.5" />
          </div>
        </div>
        {(faculty || department) && (
          <p className="text-muted-foreground mt-3 border-t border-border pt-3 text-xs dark:text-foreground/70">
            {faculty?.name}
            {department ? ` · ${department.name}` : ""}
          </p>
        )}
      </button>

      <Card className="mt-4">
        <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
          <div>
            <CardTitle className="text-base">Aparência</CardTitle>
            <CardDescription>Modo claro ou escuro</CardDescription>
          </div>
          <ThemeToggle />
        </CardHeader>
      </Card>

      <Card className="mt-4">
        <CardHeader>
          <CardTitle className="text-base">Instalar no telemóvel (PWA)</CardTitle>
          <CardDescription>Adicione o Tec Service ao ecrã principal</CardDescription>
        </CardHeader>
        <CardContent>
          <PwaStatus />
        </CardContent>
      </Card>

      <p className="text-muted-foreground mt-6 text-center text-xs">
        <Link href={settingsBackHref} className="hover:underline">
          Voltar ao painel
        </Link>
      </p>
    </PageShell>
  );
}
