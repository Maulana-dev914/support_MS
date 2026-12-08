import { Injectable, Logger } from "@nestjs/common";

@Injectable()
export class MailService {
  private readonly logger = new Logger(MailService.name);
  private warnedMissingConfig = false;

  private async send(to: string, subject: string, text: string, html?: string): Promise<boolean> {
    const apiKey = process.env.RESEND_API_KEY;
    const from = process.env.MAIL_FROM;
    if (!apiKey || !from) {
      if (!this.warnedMissingConfig) {
        this.logger.warn("E-mails não enviados: configure RESEND_API_KEY e MAIL_FROM no alojamento.");
        this.warnedMissingConfig = true;
      }
      return false;
    }

    try {
      const response = await fetch("https://api.resend.com/emails", {
        method: "POST",
        headers: {
          Authorization: `Bearer ${apiKey}`,
          "Content-Type": "application/json",
        },
        signal: AbortSignal.timeout(10_000),
        body: JSON.stringify({ from, to: [to], subject, text, ...(html ? { html } : {}) }),
      });
      if (!response.ok) {
        this.logger.error(`O fornecedor de e-mail recusou o envio (HTTP ${response.status}).`);
        return false;
      }
      return true;
    } catch {
      this.logger.error("Falha de rede ao enviar e-mail.");
      return false;
    }
  }

  sendPasswordReset(to: string, resetUrl: string): Promise<boolean> {
    return this.send(
      to,
      "Recuperação da palavra-passe — Support_MS",
      `Recebemos um pedido para redefinir a palavra-passe da sua conta Support_MS. Abra este endereço nos próximos 30 minutos: ${resetUrl}\n\nSe não fez este pedido, ignore esta mensagem.`,
      `<p>Recebemos um pedido para redefinir a palavra-passe da sua conta Support_MS.</p><p><a href="${resetUrl}">Definir nova palavra-passe</a></p><p>Este link expira em 30 minutos. Se não fez este pedido, ignore esta mensagem.</p>`,
    );
  }

  sendTicketNotification(to: string, subject: string, text: string): Promise<boolean> {
    return this.send(to, subject, text);
  }
}
