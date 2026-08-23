import nodemailer from "nodemailer";
import { Resend } from "resend";

type SendEmailParams = {
  to: string;
  subject: string;
  html: string;
  text: string;
};

function getFromAddress(): string {
  return process.env.EMAIL_FROM ?? "Begejstring <booking@begejstring.dk>";
}

function hasResendConfig(): boolean {
  return Boolean(process.env.RESEND_API_KEY);
}

function hasSmtpConfig(): boolean {
  return Boolean(process.env.SMTP_HOST && process.env.SMTP_USER && process.env.SMTP_PASS);
}

function createSmtpTransport() {
  const port = Number(process.env.SMTP_PORT ?? "465");
  const secure = process.env.SMTP_SECURE === "true" || port === 465;

  return nodemailer.createTransport({
    host: process.env.SMTP_HOST,
    port,
    secure,
    auth: {
      user: process.env.SMTP_USER,
      pass: process.env.SMTP_PASS,
    },
  });
}

async function sendViaResend(params: SendEmailParams): Promise<void> {
  const resend = new Resend(process.env.RESEND_API_KEY!);
  const { error } = await resend.emails.send({
    from: getFromAddress(),
    to: params.to,
    subject: params.subject,
    html: params.html,
    text: params.text,
  });

  if (error) {
    throw new Error(error.message);
  }
}

async function sendViaSmtp(params: SendEmailParams): Promise<void> {
  const transport = createSmtpTransport();
  await transport.sendMail({
    from: getFromAddress(),
    to: params.to,
    subject: params.subject,
    html: params.html,
    text: params.text,
  });
}

export async function sendEmail(params: SendEmailParams): Promise<void> {
  // Vercel blokerer udgående SMTP (port 465/587) — brug Resend i produktion.
  if (hasResendConfig()) {
    await sendViaResend(params);
    return;
  }

  if (hasSmtpConfig()) {
    await sendViaSmtp(params);
    return;
  }

  if (process.env.NODE_ENV === "production") {
    throw new Error(
      "Email er ikke konfigureret. Sæt RESEND_API_KEY på Vercel (SMTP virker ikke på Vercel)."
    );
  }

  console.info("[email dev]", params.to, params.subject, params.text);
}

export function buildPasswordResetEmail(resetUrl: string): Pick<
  SendEmailParams,
  "subject" | "html" | "text"
> {
  return {
    subject: "Nulstil adgangskode — Begejstring",
    text: `Du har bedt om at nulstille din adgangskode til Begejstring booking.

Klik linket for at vælge en ny adgangskode (linket udløber om 1 time):
${resetUrl}

Hvis du ikke har bedt om dette, kan du ignorere denne email.

Venlig hilsen
Begejstring`,
    html: `
      <p>Du har bedt om at nulstille din adgangskode til Begejstring booking.</p>
      <p><a href="${resetUrl}">Klik her for at vælge en ny adgangskode</a></p>
      <p>Linket udløber om 1 time.</p>
      <p>Hvis du ikke har bedt om dette, kan du ignorere denne email.</p>
      <p>Venlig hilsen<br>Begejstring</p>
    `,
  };
}
