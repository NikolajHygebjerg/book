import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { isAdminSession } from "@/lib/admin";
import { db } from "@/lib/db";
import {
  getWorkshopContactUsers,
  isChatEnabled,
  isWorkshopStaffUser,
  isWorkshopThread,
  parseChatThread,
  serializeChatMessage,
} from "@/lib/chat";
import { sendPushToUsers } from "@/lib/push";
import { resolveSessionUserId } from "@/lib/session-user";

export const runtime = "nodejs";

const MAX_BODY_LENGTH = 2000;
const MAX_IMAGE_BYTES = 2_500_000;
const ALLOWED_IMAGE_TYPES = new Set(["image/jpeg", "image/png", "image/webp", "image/gif"]);

async function requireChatUser() {
  const session = await auth();
  if (!session) {
    return { error: NextResponse.json({ error: "Du skal være logget ind" }, { status: 401 }) };
  }

  const userId = await resolveSessionUserId(session);
  if (!userId) {
    return { error: NextResponse.json({ error: "Du skal være logget ind" }, { status: 401 }) };
  }

  const enabled = await isChatEnabled();
  if (!enabled && !isAdminSession(session)) {
    return { error: NextResponse.json({ error: "Chat er slået fra" }, { status: 403 }) };
  }

  return { session, userId, enabled };
}

async function resolveWorkshopConversationUserId(params: {
  staff: boolean;
  currentUserId: string;
  requestedUserId: string | null;
}) {
  if (!params.staff) return params.currentUserId;
  if (!params.requestedUserId) return null;
  const conversationUser = await db.user.findUnique({
    where: { id: params.requestedUserId },
    select: { id: true },
  });
  return conversationUser?.id ?? null;
}

export async function GET(request: Request) {
  const access = await requireChatUser();
  if ("error" in access) return access.error;

  const url = new URL(request.url);
  const thread = parseChatThread(url.searchParams.get("thread"));
  if (!thread) {
    return NextResponse.json({ error: "Ukendt tråd" }, { status: 400 });
  }

  const after = url.searchParams.get("after");
  const afterDate = after ? new Date(after) : null;
  if (after && Number.isNaN(afterDate?.getTime())) {
    return NextResponse.json({ error: "Ugyldigt tidspunkt" }, { status: 400 });
  }

  const staff = await isWorkshopStaffUser(access.userId);
  let conversationUserId: string | null = null;
  if (isWorkshopThread(thread)) {
    conversationUserId = await resolveWorkshopConversationUserId({
      staff,
      currentUserId: access.userId,
      requestedUserId: url.searchParams.get("userId"),
    });
    if (!conversationUserId) {
      return NextResponse.json({ error: "Vælg en samtale" }, { status: 400 });
    }
  }

  const messages = await db.chatMessage.findMany({
    where: {
      thread: thread.id,
      ...(isWorkshopThread(thread)
        ? { conversationUserId }
        : { conversationUserId: null }),
      ...(afterDate ? { createdAt: { gt: afterDate } } : {}),
    },
    orderBy: { createdAt: afterDate ? "asc" : "desc" },
    take: afterDate ? 100 : 80,
    select: {
      id: true,
      thread: true,
      body: true,
      imageMimeType: true,
      createdAt: true,
      user: { select: { id: true, name: true } },
    },
  });

  const ordered = afterDate ? messages : messages.reverse();
  return NextResponse.json({
    thread: { slug: thread.slug, name: thread.name },
    conversationUserId,
    messages: ordered.map(serializeChatMessage),
  });
}

export async function POST(request: Request) {
  const access = await requireChatUser();
  if ("error" in access) return access.error;

  if (!access.enabled) {
    return NextResponse.json({ error: "Chat er slået fra" }, { status: 403 });
  }

  try {
    const formData = await request.formData();
    const thread = parseChatThread(String(formData.get("thread") ?? ""));
    const body = String(formData.get("body") ?? "").trim();
    const image = formData.get("image");

    if (!thread) {
      return NextResponse.json({ error: "Ukendt tråd" }, { status: 400 });
    }
    if (body.length > MAX_BODY_LENGTH) {
      return NextResponse.json({ error: "Beskeden er for lang" }, { status: 400 });
    }

    let imageBytes: Uint8Array<ArrayBuffer> | undefined;
    let imageMimeType: string | undefined;

    if (image instanceof File && image.size > 0) {
      if (!ALLOWED_IMAGE_TYPES.has(image.type)) {
        return NextResponse.json({ error: "Billedet skal være JPG, PNG, WEBP eller GIF" }, { status: 400 });
      }
      if (image.size > MAX_IMAGE_BYTES) {
        return NextResponse.json({ error: "Billedet er for stort" }, { status: 400 });
      }
      imageBytes = new Uint8Array(await image.arrayBuffer());
      imageMimeType = image.type;
    }

    if (!body && !imageBytes) {
      return NextResponse.json({ error: "Skriv en besked eller vælg et billede" }, { status: 400 });
    }

    const user = await db.user.findUnique({
      where: { id: access.userId },
      select: { id: true, name: true },
    });
    if (!user) {
      return NextResponse.json({ error: "Du skal være logget ind" }, { status: 401 });
    }

    const staff = await isWorkshopStaffUser(user.id);
    let conversationUserId: string | null = null;
    if (isWorkshopThread(thread)) {
      conversationUserId = await resolveWorkshopConversationUserId({
        staff,
        currentUserId: user.id,
        requestedUserId: String(formData.get("userId") ?? "") || null,
      });
      if (!conversationUserId) {
        return NextResponse.json({ error: "Vælg en samtale" }, { status: 400 });
      }
    }

    const message = await db.chatMessage.create({
      data: {
        thread: thread.id,
        userId: user.id,
        conversationUserId,
        body,
        imageBytes,
        imageMimeType,
      },
      select: {
        id: true,
        thread: true,
        body: true,
        imageMimeType: true,
        createdAt: true,
        user: { select: { id: true, name: true } },
      },
    });

    const preview = body || "Sendte et billede";
    if (isWorkshopThread(thread) && conversationUserId) {
      const recipientIds = staff
        ? [conversationUserId]
        : (await getWorkshopContactUsers())
            .map((contact) => contact.id)
            .filter((id) => id !== user.id);
      if (recipientIds.length > 0) {
        const staffUrl = `/chat?thread=vaerksted&user=${encodeURIComponent(conversationUserId)}`;
        void sendPushToUsers(recipientIds, {
          title: thread.name,
          body: `${user.name}: ${preview}`.slice(0, 180),
          data: {
            thread: thread.slug,
            url: staff ? `/chat?thread=${thread.slug}` : staffUrl,
          },
        }).catch((error) => {
          console.error("Chat push failed", error instanceof Error ? error.message : "unknown");
        });
      }
    } else {
      const recipients = await db.user.findMany({
        where: { id: { not: user.id } },
        select: { id: true },
      });

      if (recipients.length > 0) {
        void sendPushToUsers(
          recipients.map((recipient) => recipient.id),
          {
            title: thread.name,
            body: `${user.name}: ${preview}`.slice(0, 180),
            data: {
              thread: thread.slug,
              url: `/chat?thread=${thread.slug}`,
            },
          }
        ).catch((error) => {
          console.error("Chat push failed", error instanceof Error ? error.message : "unknown");
        });
      }
    }

    return NextResponse.json({ message: serializeChatMessage(message) });
  } catch (error) {
    console.error("POST /api/chat/messages", error);
    return NextResponse.json({ error: "Kunne ikke sende beskeden" }, { status: 500 });
  }
}
