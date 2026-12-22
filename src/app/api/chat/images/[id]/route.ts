import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { isAdminSession } from "@/lib/admin";
import { db } from "@/lib/db";
import { canAccessChatImage, isChatEnabled, isWorkshopStaffUser } from "@/lib/chat";
import { resolveSessionUserId } from "@/lib/session-user";

export const runtime = "nodejs";

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const session = await auth();
  if (!session) {
    return NextResponse.json({ error: "Du skal være logget ind" }, { status: 401 });
  }

  const userId = await resolveSessionUserId(session);
  if (!userId) {
    return NextResponse.json({ error: "Du skal være logget ind" }, { status: 401 });
  }

  const enabled = await isChatEnabled();
  if (!enabled && !isAdminSession(session)) {
    return NextResponse.json({ error: "Chat er slået fra" }, { status: 403 });
  }

  const { id } = await params;
  const message = await db.chatMessage.findUnique({
    where: { id },
    select: {
      imageBytes: true,
      imageMimeType: true,
      thread: true,
      conversationUserId: true,
    },
  });

  if (!message?.imageBytes || !message.imageMimeType) {
    return NextResponse.json({ error: "Billedet blev ikke fundet" }, { status: 404 });
  }

  const staff = await isWorkshopStaffUser(userId);
  const allowed = await canAccessChatImage({
    userId,
    isStaff: staff,
    thread: message.thread,
    conversationUserId: message.conversationUserId,
  });
  if (!allowed) {
    return NextResponse.json({ error: "Ingen adgang" }, { status: 403 });
  }

  return new NextResponse(Buffer.from(message.imageBytes), {
    headers: {
      "Content-Type": message.imageMimeType,
      "Cache-Control": "private, max-age=3600",
    },
  });
}
