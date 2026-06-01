import { TicketsList } from "@/components/tickets/tickets-list";
import { PageShell } from "@/components/layout/page-shell";

export default function RequesterTicketsPage() {
  return (
    <PageShell>
      <TicketsList filter="mine" />
    </PageShell>
  );
}
