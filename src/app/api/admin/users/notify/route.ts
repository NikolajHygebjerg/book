import { NextResponse } from "next/server";
import { z } from "zod";
import { requireAdminSession } from "@/lib/admin";
import { db } from "@/lib/db";
import { escapeHtml } from "@/lib/admin-users";
import { sendEmail } from "@/lib/email";

const notifySchema = z.object({
  userId: z.string().min(1).optional(),
  allUsers: z.boolean().optional(),
  subject: z.string().trim().min(1, "Emne er påkrævet").max(200),
  message: z.string().trim().min(1, "Besked er påkrævet").max(5000),
});

export async function POST(request: Request) {
  const session = await requireAdminSession();
  if (!session) {
    return NextResponse.json({ error: "Ingen adgang" }, { status: 403 });
  }

  try {
    const body = await request.json();
    const parsed = notifySchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Ugyldige data" },
        { status: 400 }
      );
    }

    const { userId, allUsers, subject, message } = parsed.data;
    if (!allUsers && !userId) {
      return NextResponse.json(
        { error: "Vælg en bruger eller send til alle" },
        { status: 400 }
      );
    }

    const recipients = allUsers
      ? await db.user.findMany({
          select: { email: true, name: true },
          orderBy: { email: "asc" },
        })
      : await db.user.findMany({
          where: { id: userId },
          select: { email: true, name: true },
        });

    if (recipients.length === 0) {
      return NextResponse.json({ error: "Ingen modtagere fundet" }, { status: 404 });
    }

    const htmlMessage = escapeHtml(message).replace(/\n/g, "<br>");
    let sent = 0;
    const failed: string[] = [];

    for (const recipient of recipients) {
      try {
        await sendEmail({
          to: recipient.email,
          subject,
          text: `Hej ${recipient.name}\n\n${message}\n\nVenlig hilsen\nBegejstring`,
          html: `<p>Hej ${escapeHtml(recipient.name)}</p><p>${htmlMessage}</p><p>Venlig hilsen<br>Begejstring</p>`,
        });
        sent += 1;
      } catch {
        failed.push(recipient.email);
      }
    }

    return NextResponse.json({
      sent,
      failed,
      total: recipients.length,
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Kunne ikke sende besked";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
