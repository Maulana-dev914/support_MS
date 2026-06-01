"use client";

import { ProfileCard } from "@/components/profile/profile-card";
import { useAuth } from "@/components/providers/auth-provider";

export function ProfilePage() {
  const { user } = useAuth();
  const required = user ? !user.profileComplete : false;

  return (
    <div className="flex min-h-[calc(100vh-5rem)] items-start justify-center py-6">
      <ProfileCard required={required} />
    </div>
  );
}
