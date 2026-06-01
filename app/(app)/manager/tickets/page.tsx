import { PageShell } from "@/components/layout/page-shell";
import { ManagerTicketsPanel } from "@/components/tickets/manager-tickets-panel";

export default function ManagerTicketsPage() {
  return (
    <PageShell>
      <ManagerTicketsPanel />
    </PageShell>
  );
}
