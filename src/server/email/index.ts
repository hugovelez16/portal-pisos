import { getConfig } from "@/server/config";
import { createNodemailerTransport, createSmtpSender, type MailTransport, type SmtpSettings } from "./smtp";

export type EmailMessage = { to: string; subject: string; text: string };

export interface EmailSender {
  send(message: EmailMessage): Promise<void>;
}

/** Sin proveedor configurado no se envia nada y se avisa en el log, sin volcar el contenido (lleva enlaces de un solo uso). */
const unconfiguredSender: EmailSender = {
  async send(message) {
    console.warn(`[WARNING] proveedor de email sin configurar: no se envia "${message.subject}"`);
  },
};

type SenderConfig = Partial<SmtpSettings>;

export function createEmailSender(
  config: SenderConfig,
  createTransport: (settings: SmtpSettings) => MailTransport = createNodemailerTransport,
): EmailSender {
  const { SMTP_HOST, SMTP_PORT, SMTP_USER, SMTP_PASSWORD, SMTP_FROM } = config;
  if (!SMTP_HOST || !SMTP_PORT || !SMTP_USER || !SMTP_PASSWORD || !SMTP_FROM) return unconfiguredSender;
  const settings = { SMTP_HOST, SMTP_PORT, SMTP_USER, SMTP_PASSWORD, SMTP_FROM };
  return createSmtpSender(createTransport(settings), SMTP_FROM);
}

let cached: EmailSender | undefined;

export async function sendEmail(message: EmailMessage): Promise<void> {
  cached ??= createEmailSender(getConfig());
  await cached.send(message);
}
