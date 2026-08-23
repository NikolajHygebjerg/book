import nodemailer from "nodemailer";

type SendEmailParams = {
  to: string;
  subject: string;
  html: string;
  text: string;
};

function getFromAddress(): string {
  return process.env.EMAIL_FROM ?? "Begejstring <booking@begejstring.dk>";
}

function hasSmtpConfig(): boolean {
  return Boolean(process.env.SMTP_HOST && process.env.SMTP_USER && process.env.SMTP_PASS);
}

function createTransport() {
  const port = Number(process.env.SMTP_PORT ?? "587");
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

export async function sendEmail(params: SendEmailParams): Promise<void> {
  if (!hasSmtpConfig()) {
    if (process.env.NODE_ENV === "production") {
      throw new Error("SMTP_HOST, SMTP_USER og SMTP_PASS mangler");
    }
    console.info("[email dev]", params.to, params.subject, params.text);
    return;
  }

  const transport = createTransport();

  await transport.sendMail({
    from: getFromAddress(),
    to: params.to,
    subject: params.subject,
    html: params.html,
    text: params.text,
  });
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
