"use client";

import { useEffect } from "react";
import { usePathname, useRouter } from "next/navigation";
import { useAuth } from "@/components/providers/auth-provider";
import { getPostLoginPath, profileCompletePath } from "@/lib/mock/data";

export function AuthGuard({ children }: { children: React.ReactNode }) {
  const { user, isLoading } = useAuth();
  const router = useRouter();
  const pathname = usePathname();

  useEffect(() => {
    if (isLoading) return;
    if (!user) {
      router.replace("/login");
      return;
    }
    if (!user.profileComplete && pathname !== profileCompletePath) {
      router.replace(profileCompletePath);
      return;
    }
  }, [user, isLoading, router, pathname]);

  if (isLoading) {
    return (
      <div className="flex min-h-screen items-center justify-center">
        <p className="text-muted-foreground text-sm">A carregar…</p>
      </div>
    );
  }

  if (!user) return null;
  if (
    !user.profileComplete &&
    pathname !== profileCompletePath &&
    !pathname.startsWith("/profile")
  ) {
    return null;
  }

  return <>{children}</>;
}

export function RoleGuard({
  allowed,
  children,
}: {
  allowed: Array<"requester" | "manager" | "operator" | "admin">;
  children: React.ReactNode;
}) {
  const { user, isLoading } = useAuth();
  const router = useRouter();

  useEffect(() => {
    if (!isLoading && user && !allowed.includes(user.role)) {
      router.replace(getPostLoginPath(user));
    }
  }, [user, isLoading, allowed, router]);

  if (isLoading || !user || !allowed.includes(user.role)) return null;

  return <>{children}</>;
}
