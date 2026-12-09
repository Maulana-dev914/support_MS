"use client";

import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { ChevronRight } from "lucide-react";
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from "@/components/ui/collapsible";
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarGroup,
  SidebarGroupLabel,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarMenuSub,
  SidebarMenuSubButton,
  SidebarMenuSubItem,
  SidebarRail,
} from "@/components/ui/sidebar";
import { useAuth } from "@/components/providers/auth-provider";
import { getNavigationForRole } from "@/lib/navigation";
import { getDepartment, getFaculty, roleLabels } from "@/lib/mock/data";
import { Badge } from "@/components/ui/badge";
import { roleBadgeClass } from "@/lib/theme/role-colors";
import { cn } from "@/lib/utils";

export function AppSidebar() {
  const pathname = usePathname();
  const { user } = useAuth();

  if (!user) return null;

  const nav = getNavigationForRole(user.role);
  const faculty = getFaculty(user.facultyId);
  const department = getDepartment(user.departmentId);

  return (
    <Sidebar collapsible="icon" className="border-r border-sidebar-border/80 bg-sidebar">
      <SidebarHeader className="border-b border-sidebar-border/80 px-3 py-4">
        <Link href={nav[0]?.items[0]?.href ?? "/"} className="flex items-center gap-2">
          <div className="relative size-9 shrink-0">
            <Image
              src={`${process.env.NEXT_PUBLIC_BASE_PATH ?? ""}/support-ms-mark.svg`}
              alt="Support_MS"
              fill
              className="object-contain"
            />
          </div>
          <div className="flex min-w-0 flex-col group-data-[collapsible=icon]:hidden">
            <span className="truncate font-semibold">Support_MS</span>
            <span className="text-muted-foreground truncate text-xs">
              Gestão de ocorrências de TI
            </span>
          </div>
        </Link>
      </SidebarHeader>

      <SidebarContent className="px-2 py-3">
        {nav.map((group, gi) => (
          <SidebarGroup key={gi} className="py-1">
            {group.label && (
              <SidebarGroupLabel>{group.label}</SidebarGroupLabel>
            )}
            <SidebarMenu>
              {group.items.map((item) =>
                item.items && item.items.length > 0 ? (
                  <Collapsible
                    key={item.href}
                    defaultOpen={item.items.some((s) => pathname.startsWith(s.href))}
                    className="group/collapsible"
                  >
                    <SidebarMenuItem>
                      <CollapsibleTrigger
                        render={
                          <SidebarMenuButton
                            tooltip={item.title}
                            isActive={pathname.startsWith(item.href)}
                          />
                        }
                      >
                        <item.icon />
                        <span>{item.title}</span>
                        <ChevronRight className="ml-auto transition-transform group-data-open/collapsible:rotate-90" />
                      </CollapsibleTrigger>
                      <CollapsibleContent>
                        <SidebarMenuSub>
                          {item.items.map((sub) => (
                            <SidebarMenuSubItem key={sub.href}>
                              <SidebarMenuSubButton
                                render={<Link href={sub.href} />}
                                isActive={pathname === sub.href}
                              >
                                {sub.title}
                              </SidebarMenuSubButton>
                            </SidebarMenuSubItem>
                          ))}
                        </SidebarMenuSub>
                      </CollapsibleContent>
                    </SidebarMenuItem>
                  </Collapsible>
                ) : (
                  <SidebarMenuItem key={item.href}>
                    <SidebarMenuButton
                      render={<Link href={item.href} />}
                      tooltip={item.title}
                      isActive={
                        pathname === item.href ||
                        (item.href !== `/${user.role}` &&
                          pathname.startsWith(item.href))
                      }
                    >
                      <item.icon />
                      <span>{item.title}</span>
                    </SidebarMenuButton>
                  </SidebarMenuItem>
                )
              )}
            </SidebarMenu>
          </SidebarGroup>
        ))}
      </SidebarContent>

      <SidebarFooter className="border-t border-sidebar-border/80 bg-sidebar/80 p-3 group-data-[collapsible=icon]:p-2">
        <div className="flex flex-col gap-1 group-data-[collapsible=icon]:items-center">
          <p className="truncate text-sm font-medium group-data-[collapsible=icon]:hidden">
            {user.name}
          </p>
          <Badge
            variant="outline"
            className={cn(
              "w-fit border text-xs group-data-[collapsible=icon]:hidden",
              roleBadgeClass[user.role]
            )}
          >
            {roleLabels[user.role]}
          </Badge>
          <p className="text-muted-foreground truncate text-xs group-data-[collapsible=icon]:hidden">
            {department?.name} · {faculty?.acronym}
          </p>
        </div>
      </SidebarFooter>
      <SidebarRail />
    </Sidebar>
  );
}
