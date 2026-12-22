import { NextResponse } from "next/server";
import { z } from "zod";
import { requireAdminSession } from "@/lib/admin";
import { db } from "@/lib/db";
import { escapeHtml } from "@/lib/admin-users";
import { addWorkshopMessagesFromAdmin } from "@/lib/chat";
import { sendEmail } from "@/lib/email";
import { sendPushToUsers } from "@/lib/push";
import { resolveSessionUserId } from "@/lib/session-user";

export const runtime = "nodejs";

const notifySchema = z.object({
  userId: z.string().min(1).optional(),
  allUsers: z.boolean().optional(),
  channel: z.enum(["email", "push"]).default("email"),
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

    const { userId, allUsers, channel, subject, message } = parsed.data;
    if (!allUsers && !userId) {
      return NextResponse.json(
        { error: "Vælg en bruger eller send til alle" },
        { status: 400 }
      );
    }

    const recipients = allUsers
      ? await db.user.findMany({
          select: { id: true, email: true, name: true },
          orderBy: { email: "asc" },
        })
      : await db.user.findMany({
          where: { id: userId },
          select: { id: true, email: true, name: true },
        });

    if (recipients.length === 0) {
      return NextResponse.json({ error: "Ingen modtagere fundet" }, { status: 404 });
    }

    const adminUserId = await resolveSessionUserId(session);
    if (adminUserId) {
      await addWorkshopMessagesFromAdmin({
        adminUserId,
        recipientIds: recipients.map((recipient) => recipient.id),
        subject,
        message,
      });
    }

    if (channel === "push") {
      const result = await sendPushToUsers(
        recipients.map((recipient) => recipient.id),
        { title: subject, body: message }
      );
      return NextResponse.json({
        ...result,
        channel,
      });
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
      skipped: [],
      total: recipients.length,
      channel,
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Kunne ikke sende besked";
    const status = message.includes("ikke konfigureret") ? 503 : 500;
    return NextResponse.json({ error: message }, { status });
  }
}
