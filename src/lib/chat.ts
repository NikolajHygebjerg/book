import { db } from "@/lib/db";

export const WORKSHOP_CONTACT_EMAILS = [
  "nikolaj@idevaerket.dk",
  "laila@begejstring.dk",
] as const;

export const CHAT_THREADS = [
  { slug: "braendinger", id: "BRAENDINGER", name: "Brændinger", kind: "public" },
  { slug: "generel", id: "GENEREL", name: "Generel snak", kind: "public" },
  { slug: "vaerksted", id: "VAERKSTED", name: "Skriv til værkstedet", kind: "workshop" },
] as const;

export type ChatThreadSlug = (typeof CHAT_THREADS)[number]["slug"];
export type ChatThreadId = (typeof CHAT_THREADS)[number]["id"];
export type ChatThreadKind = (typeof CHAT_THREADS)[number]["kind"];

export function parseChatThread(value: string | null | undefined): (typeof CHAT_THREADS)[number] | null {
  if (!value) return null;
  return CHAT_THREADS.find((thread) => thread.slug === value || thread.id === value) ?? null;
}

export function isWorkshopThread(thread: { kind: ChatThreadKind } | null | undefined) {
  return thread?.kind === "workshop";
}

export function isWorkshopContactEmail(email: string | null | undefined) {
  if (!email) return false;
  const normalized = email.trim().toLowerCase();
  return WORKSHOP_CONTACT_EMAILS.some((contact) => contact === normalized);
}

export async function isWorkshopStaffUser(userId: string) {
  const user = await db.user.findUnique({
    where: { id: userId },
    select: { email: true, isAdmin: true },
  });
  if (!user) return false;
  return user.isAdmin || isWorkshopContactEmail(user.email);
}

export async function getWorkshopContactUsers() {
  return db.user.findMany({
    where: {
      OR: WORKSHOP_CONTACT_EMAILS.map((email) => ({
        email: { equals: email, mode: "insensitive" as const },
      })),
    },
    select: { id: true, name: true, email: true },
  });
}

export async function getChatSettings() {
  const settings = await db.appSettings.upsert({
    where: { id: "default" },
    create: { id: "default", chatEnabled: true },
    update: {},
  });
  return { chatEnabled: settings.chatEnabled };
}

export async function isChatEnabled() {
  const settings = await getChatSettings();
  return settings.chatEnabled;
}

export function serializeChatMessage(message: {
  id: string;
  thread: ChatThreadId;
  body: string;
  imageMimeType: string | null;
  createdAt: Date;
  user: { id: string; name: string };
}) {
  return {
    id: message.id,
    thread: message.thread,
    body: message.body,
    imageUrl: message.imageMimeType ? `/api/chat/images/${message.id}` : null,
    createdAt: message.createdAt.toISOString(),
    user: {
      id: message.user.id,
      name: message.user.name,
    },
  };
}

export async function addWorkshopMessagesFromAdmin(params: {
  adminUserId: string;
  recipientIds: string[];
  subject: string;
  message: string;
}) {
  const body = `${params.subject.trim()}\n\n${params.message.trim()}`.trim();
  if (!body || params.recipientIds.length === 0) return;

  await db.chatMessage.createMany({
    data: params.recipientIds.map((recipientId) => ({
      thread: "VAERKSTED" as const,
      userId: params.adminUserId,
      conversationUserId: recipientId,
      body,
    })),
  });
}

export async function canAccessChatImage(params: {
  userId: string;
  isStaff: boolean;
  thread: ChatThreadId;
  conversationUserId: string | null;
}) {
  if (params.thread !== "VAERKSTED") return true;
  if (params.isStaff) return true;
  return params.conversationUserId === params.userId;
}
