import { redirect } from "next/navigation";
import { auth } from "@/lib/auth";
import { isAdminSession } from "@/lib/admin";
import {
  CHAT_THREADS,
  getChatSettings,
  isWorkshopStaffUser,
  parseChatThread,
} from "@/lib/chat";
import { requireSessionUserId } from "@/lib/session-user";
import { db } from "@/lib/db";
import { ChatRoom } from "@/components/chat/chat-room";

export default async function ChatPage({
  searchParams,
}: {
  searchParams: Promise<{ thread?: string; user?: string }>;
}) {
  const session = await auth();
  if (!session) redirect("/login");

  const userId = await requireSessionUserId(session);
  const [settings, user, params, workshopStaff] = await Promise.all([
    getChatSettings(),
    db.user.findUnique({
      where: { id: userId },
      select: { id: true, name: true },
    }),
    searchParams,
    isWorkshopStaffUser(userId),
  ]);

  if (!user) redirect("/api/session/clear");

  const isAdmin = isAdminSession(session);
  if (!settings.chatEnabled && !isAdmin) {
    return (
      <div className="px-4 py-20 text-center">
        <h1 className="text-xl font-semibold text-stone-900">Chat er slået fra</h1>
        <p className="mt-2 text-stone-500">Administratoren har lukket chatten for brugerne.</p>
      </div>
    );
  }

  const thread = parseChatThread(params.thread) ?? CHAT_THREADS[1];

  return (
    <ChatRoom
      currentUserId={user.id}
      currentUserName={user.name}
      initialThread={thread.slug}
      initialConversationUserId={params.user ?? null}
      threads={CHAT_THREADS.map((item) => ({
        slug: item.slug,
        name: item.name,
        kind: item.kind,
      }))}
      chatEnabled={settings.chatEnabled}
      isWorkshopStaff={workshopStaff}
    />
  );
}
