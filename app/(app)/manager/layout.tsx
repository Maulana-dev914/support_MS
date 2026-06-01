import { RoleGuard } from "@/components/layout/auth-guard";

export default function ManagerLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return <RoleGuard allowed={["manager"]}>{children}</RoleGuard>;
}
