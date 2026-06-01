import { RoleGuard } from "@/components/layout/auth-guard";

export default function OperatorLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return <RoleGuard allowed={["operator"]}>{children}</RoleGuard>;
}
