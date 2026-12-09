"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { WelcomeScreen } from "@/components/landing/welcome-screen";
import { useAuth } from "@/components/providers/auth-provider";
import { getPostLoginPath } from "@/lib/mock/data";

export default function HomePage() {
  const router = useRouter();
  const { user, isLoading } = useAuth();

  useEffect(() => {
    if (!isLoading && user) router.replace(getPostLoginPath(user));
  }, [user, isLoading, router]);

  if (isLoading || user) {
    return <div className="flex min-h-screen items-center justify-center bg-background"><div className="flex items-center gap-3 text-sm text-muted-foreground"><span className="size-2 animate-pulse rounded-full bg-primary" />A preparar o Support_MS…</div></div>;
  }
  return <WelcomeScreen />;
}
