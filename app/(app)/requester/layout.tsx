import { RoleGuard } from "@/components/layout/auth-guard";

export default function RequesterLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return <RoleGuard allowed={["requester"]}>{children}</RoleGuard>;
}
