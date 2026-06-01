import { ThemeToggle } from "@/components/theme/theme-toggle";

export default function AuthLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div className="relative min-h-screen">
      <div className="absolute right-3 top-3 z-50 sm:right-4 sm:top-4">
        <ThemeToggle />
      </div>
      {children}
    </div>
  );
}
