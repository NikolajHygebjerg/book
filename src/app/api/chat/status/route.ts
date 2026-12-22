import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { isAdminSession } from "@/lib/admin";
import { CHAT_THREADS, getChatSettings } from "@/lib/chat";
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

  const settings = await getChatSettings();
  const isAdmin = isAdminSession(session);

  return NextResponse.json({
    enabled: settings.chatEnabled,
    canAccess: settings.chatEnabled || isAdmin,
    threads: CHAT_THREADS.map((thread) => ({
      slug: thread.slug,
      name: thread.name,
    })),
  });
}
