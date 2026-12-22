import { db } from "@/lib/db";

export const CHAT_THREADS = [
  { slug: "braendinger", id: "BRAENDINGER", name: "Brændinger" },
  { slug: "generel", id: "GENEREL", name: "Generel snak" },
] as const;

export type ChatThreadSlug = (typeof CHAT_THREADS)[number]["slug"];
export type ChatThreadId = (typeof CHAT_THREADS)[number]["id"];

export function parseChatThread(value: string | null | undefined): (typeof CHAT_THREADS)[number] | null {
  if (!value) return null;
  return CHAT_THREADS.find((thread) => thread.slug === value || thread.id === value) ?? null;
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
