import nodemailer from "nodemailer";
import type { EmailMessage, EmailSender } from "./index";

/** Lo unico que el adaptador necesita de nodemailer; permite probarlo con un transporte falso. */
export type MailTransport = {
  sendMail(mail: { from: string; to: string; subject: string; text: string }): Promise<unknown>;
};

export type SmtpSettings = {
  SMTP_HOST: string;
  SMTP_PORT: number;
  SMTP_USER: string;
  SMTP_PASSWORD: string;
  SMTP_FROM: string;
};

export function createNodemailerTransport(settings: SmtpSettings): MailTransport {
  return nodemailer.createTransport({
    host: settings.SMTP_HOST,
    port: settings.SMTP_PORT,
    secure: settings.SMTP_PORT === 465,
    auth: { user: settings.SMTP_USER, pass: settings.SMTP_PASSWORD },
  });
}

/**
 * Adaptador SMTP (ADR-0004). Un fallo de envio no se propaga: el usuario recibe
 * la misma respuesta exista o no la cuenta (R-USR-07, R-USR-51). El log no
 * lleva el texto ni el error del transporte, que pueden incluir el enlace de un solo uso.
 */
export function createSmtpSender(transport: MailTransport, from: string): EmailSender {
  return {
    async send(message: EmailMessage): Promise<void> {
      try {
        await transport.sendMail({ from, to: message.to, subject: message.subject, text: message.text });
      } catch (error) {
        const code = error instanceof Error && "code" in error ? String(error.code) : "desconocido";
        console.error(`[ERROR] no se pudo enviar "${message.subject}" por SMTP (codigo ${code})`);
      }
    },
  };
}
