export type EmailMessage = { to: string; subject: string; text: string };

/**
 * Envio de email. El proveedor real llega con ADR-0004; hasta entonces no se
 * envia nada y se avisa en el log (sin volcar el contenido, que lleva enlaces
 * de un solo uso).
 */
export async function sendEmail(message: EmailMessage): Promise<void> {
  console.warn(`[WARNING] proveedor de email sin configurar: no se envia "${message.subject}"`);
}
