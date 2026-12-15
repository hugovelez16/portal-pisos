import { afterEach, describe, expect, it, vi } from "vitest";
import { testPassword } from "@/test/passwords";
import { createEmailSender } from "./index";
import { createSmtpSender, type MailTransport } from "./smtp";

const message = {
  to: "ana@example.test",
  subject: "Verifica tu correo",
  text: "https://pisos.example.test/verificar?token=SECRETO-DE-UN-SOLO-USO",
};
const smtpConfig = {
  SMTP_HOST: "smtp.example.test",
  SMTP_PORT: 587,
  SMTP_USER: "usuario",
  SMTP_PASSWORD: testPassword(),
  SMTP_FROM: "Portal <no-reply@example.test>",
};

afterEach(() => vi.restoreAllMocks());

function logged(spy: ReturnType<typeof vi.spyOn>): string {
  return spy.mock.calls.flat().join(" ");
}

describe("createSmtpSender", () => {
  // R-USR-04, R-USR-07
  it("envia to, subject y text con el remitente configurado", async () => {
    const sendMail = vi.fn().mockResolvedValue({});
    const transport: MailTransport = { sendMail };
    await createSmtpSender(transport, smtpConfig.SMTP_FROM).send(message);
    expect(sendMail).toHaveBeenCalledWith({
      from: smtpConfig.SMTP_FROM,
      to: message.to,
      subject: message.subject,
      text: message.text,
    });
  });

  // R-USR-51: el fallo no cambia la respuesta ni filtra el enlace al log.
  it("no propaga el fallo del transporte ni vuelca el enlace en el log", async () => {
    const error = vi.spyOn(console, "error").mockImplementation(() => {});
    const log = vi.spyOn(console, "log").mockImplementation(() => {});
    const transport: MailTransport = {
      sendMail: vi.fn().mockRejectedValue(new Error(`fallo con ${message.text}`)),
    };
    await expect(createSmtpSender(transport, smtpConfig.SMTP_FROM).send(message)).resolves.toBeUndefined();
    expect(error).toHaveBeenCalled();
    expect(logged(error)).toContain("[ERROR]");
    expect(logged(error)).not.toContain("SECRETO-DE-UN-SOLO-USO");
    expect(logged(log)).not.toContain("SECRETO-DE-UN-SOLO-USO");
  });
});

describe("createEmailSender", () => {
  it("sin SMTP no envia ni falla y avisa en el log sin el enlace", async () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    await expect(createEmailSender({}).send(message)).resolves.toBeUndefined();
    expect(logged(warn)).toContain("[WARNING]");
    expect(logged(warn)).not.toContain("SECRETO-DE-UN-SOLO-USO");
  });

  it("con SMTP completo usa el adaptador SMTP y no avisa de falta de proveedor", async () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    const sendMail = vi.fn().mockResolvedValue({});
    const sender = createEmailSender(smtpConfig, () => ({ sendMail }));
    await sender.send(message);
    expect(sendMail).toHaveBeenCalledOnce();
    expect(warn).not.toHaveBeenCalled();
  });
});
