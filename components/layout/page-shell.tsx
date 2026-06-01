import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";

interface PageShellProps {
  children?: React.ReactNode;
}

export function PageShell({ children }: PageShellProps) {
  return (
    <div className="w-full min-w-0 max-w-full space-y-4 pb-8">
      {children ?? (
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Em desenvolvimento</CardTitle>
            <CardDescription>
              Esta secção faz parte da plataforma centralizada de suporte técnico
              institucional.
            </CardDescription>
          </CardHeader>
          <CardContent className="text-muted-foreground text-sm">
            Conteúdo mockado — pronto para integração com API.
          </CardContent>
        </Card>
      )}
    </div>
  );
}
