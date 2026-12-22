import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { isAdminSession } from "@/lib/admin";
import { db } from "@/lib/db";
import { isChatEnabled } from "@/lib/chat";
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
    select: { imageBytes: true, imageMimeType: true },
  });

  if (!message?.imageBytes || !message.imageMimeType) {
    return NextResponse.json({ error: "Billedet blev ikke fundet" }, { status: 404 });
  }

  return new NextResponse(Buffer.from(message.imageBytes), {
    headers: {
      "Content-Type": message.imageMimeType,
      "Cache-Control": "private, max-age=3600",
    },
  });
}
