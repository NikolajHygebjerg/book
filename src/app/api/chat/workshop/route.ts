import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { isAdminSession } from "@/lib/admin";
import { db } from "@/lib/db";
import { isChatEnabled, isWorkshopStaffUser } from "@/lib/chat";
import { resolveSessionUserId } from "@/lib/session-user";

export const runtime = "nodejs";

export async function GET() {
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

  const staff = await isWorkshopStaffUser(userId);
  if (!staff) {
    return NextResponse.json({ error: "Ingen adgang" }, { status: 403 });
  }

  const latest = await db.chatMessage.findMany({
    where: {
      thread: "VAERKSTED",
      conversationUserId: { not: null },
    },
    orderBy: { createdAt: "desc" },
    distinct: ["conversationUserId"],
    select: {
      conversationUserId: true,
      body: true,
      imageMimeType: true,
      createdAt: true,
      conversationUser: { select: { id: true, name: true, email: true } },
    },
  });

  return NextResponse.json({
    conversations: latest
      .filter((item) => item.conversationUser)
      .map((item) => ({
        userId: item.conversationUser!.id,
        name: item.conversationUser!.name,
        email: item.conversationUser!.email,
        preview: item.body || (item.imageMimeType ? "Billede" : ""),
        lastAt: item.createdAt.toISOString(),
      })),
  });
}
