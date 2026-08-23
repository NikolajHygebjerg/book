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

export async function sendEmail(params: SendEmailParams): Promise<void> {
  const apiKey = process.env.RESEND_API_KEY;

  if (!apiKey) {
    if (process.env.NODE_ENV === "production") {
      throw new Error("RESEND_API_KEY mangler");
    }
    console.info("[email dev]", params.to, params.subject, params.text);
    return;
  }

  const resend = new Resend(apiKey);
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
