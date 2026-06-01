import { RoleGuard } from "@/components/layout/auth-guard";

export default function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return <RoleGuard allowed={["admin"]}>{children}</RoleGuard>;
}
