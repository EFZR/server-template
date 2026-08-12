import nodemailer, { Transporter } from "nodemailer";

import { ENV_VARS } from "../config/env.config";
import { InternalServerError } from "../errors/custom.errors";
import { logger } from "./logger.service";
import { RenderedEmail } from "../email/templates/base.template";

// Servicio de correo con nodemailer (SMTP). El transporte se crea de forma
// perezosa la primera vez que se envía, y solo si SMTP está configurado; así el
// server arranca aunque no uses correo.

let transporter: Transporter | null = null;

function getTransporter(): Transporter {
  if (!ENV_VARS.SMTP_HOST || !ENV_VARS.EMAIL_FROM) {
    throw new InternalServerError({
      message: "El servicio de correo no está configurado (define SMTP_HOST y EMAIL_FROM).",
      error: "email_not_configured",
    });
  }

  if (!transporter) {
    transporter = nodemailer.createTransport({
      host: ENV_VARS.SMTP_HOST,
      port: ENV_VARS.SMTP_PORT,
      secure: ENV_VARS.SMTP_PORT === 465, // 465 = TLS implícito; 587 = STARTTLS
      auth:
        ENV_VARS.SMTP_USER && ENV_VARS.SMTP_PASS
          ? { user: ENV_VARS.SMTP_USER, pass: ENV_VARS.SMTP_PASS }
          : undefined,
    });
  }

  return transporter;
}

export type SendEmailParams = {
  to: string | string[];
  subject: string;
  html: string;
  text?: string;
};

export async function sendEmail(params: SendEmailParams): Promise<void> {
  const tx = getTransporter();
  await tx.sendMail({
    from: ENV_VARS.EMAIL_FROM,
    to: params.to,
    subject: params.subject,
    text: params.text,
    html: params.html,
  });
  logger.success(`Correo enviado a ${Array.isArray(params.to) ? params.to.join(", ") : params.to}`);
}

// Envía una plantilla ya renderizada (ver email/templates/).
export function sendTemplateEmail(to: string | string[], email: RenderedEmail): Promise<void> {
  return sendEmail({ to, subject: email.subject, html: email.html, text: email.text });
}
