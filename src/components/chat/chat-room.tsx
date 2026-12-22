"use client";

import { FormEvent, useCallback, useEffect, useMemo, useRef, useState } from "react";
import { ImagePlus, Send } from "lucide-react";
import { ChatImageLightbox } from "@/components/chat/chat-image-lightbox";

type ChatThreadOption = {
  slug: string;
  name: string;
  kind: "public" | "workshop";
};

type ChatMessage = {
  id: string;
  thread: string;
  body: string;
  imageUrl: string | null;
  createdAt: string;
  user: { id: string; name: string };
};

type WorkshopConversation = {
  userId: string;
  name: string;
  email: string;
  preview: string;
  lastAt: string;
};

type ChatRoomProps = {
  currentUserId: string;
  currentUserName: string;
  initialThread: string;
  initialConversationUserId: string | null;
  threads: ChatThreadOption[];
  chatEnabled: boolean;
  isWorkshopStaff: boolean;
};

async function compressImage(file: File): Promise<File> {
  if (!file.type.startsWith("image/") || file.type === "image/gif") return file;

  const bitmap = await createImageBitmap(file);
  const maxSide = 1600;
  const scale = Math.min(1, maxSide / Math.max(bitmap.width, bitmap.height));
  const width = Math.max(1, Math.round(bitmap.width * scale));
  const height = Math.max(1, Math.round(bitmap.height * scale));
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const context = canvas.getContext("2d");
  if (!context) return file;
  context.drawImage(bitmap, 0, 0, width, height);

  const blob = await new Promise<Blob | null>((resolve) => {
    canvas.toBlob(resolve, "image/jpeg", 0.82);
  });
  if (!blob) return file;
  return new File([blob], file.name.replace(/\.\w+$/, ".jpg"), { type: "image/jpeg" });
}

function formatTime(value: string) {
  return new Intl.DateTimeFormat("da-DK", {
    hour: "2-digit",
    minute: "2-digit",
  }).format(new Date(value));
}

export function ChatRoom({
  currentUserId,
  currentUserName,
  initialThread,
  initialConversationUserId,
  threads,
  chatEnabled,
  isWorkshopStaff,
}: ChatRoomProps) {
  const [thread, setThread] = useState(initialThread);
  const [conversationUserId, setConversationUserId] = useState<string | null>(
    initialConversationUserId
  );
  const [conversations, setConversations] = useState<WorkshopConversation[]>([]);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [body, setBody] = useState("");
  const [image, setImage] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState("");
  const [lightbox, setLightbox] = useState<{ src: string; alt: string } | null>(null);
  const bottomRef = useRef<HTMLDivElement>(null);
  const fileRef = useRef<HTMLInputElement>(null);
  const latestCreatedAt = messages.at(-1)?.createdAt;

  const activeThread = useMemo(
    () => threads.find((item) => item.slug === thread) ?? threads[0],
    [thread, threads]
  );
  const workshopInbox = activeThread.kind === "workshop" && isWorkshopStaff && !conversationUserId;
  const selectedConversation = conversations.find((item) => item.userId === conversationUserId);

  const syncUrl = (nextThread: string, nextUserId: string | null) => {
    const url = new URL(window.location.href);
    url.searchParams.set("thread", nextThread);
    if (nextUserId) url.searchParams.set("user", nextUserId);
    else url.searchParams.delete("user");
    window.history.replaceState(null, "", url.toString());
  };

  const loadConversations = useCallback(async () => {
    const res = await fetch("/api/chat/workshop", { credentials: "include" });
    const data = await res.json();
    if (!res.ok) {
      throw new Error(data.error ?? "Kunne ikke hente samtaler");
    }
    setConversations(Array.isArray(data.conversations) ? data.conversations : []);
  }, []);

  const loadMessages = useCallback(
    async (mode: "replace" | "append") => {
      const params = new URLSearchParams({ thread });
      if (activeThread.kind === "workshop" && isWorkshopStaff && conversationUserId) {
        params.set("userId", conversationUserId);
      }
      if (mode === "append" && latestCreatedAt) params.set("after", latestCreatedAt);
      const res = await fetch(`/api/chat/messages?${params.toString()}`, {
        credentials: "include",
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error ?? "Kunne ikke hente beskeder");
      }
      const nextMessages = Array.isArray(data.messages) ? (data.messages as ChatMessage[]) : [];
      setMessages((current) => {
        if (mode === "replace") return nextMessages;
        const seen = new Set(current.map((message) => message.id));
        return [...current, ...nextMessages.filter((message) => !seen.has(message.id))];
      });
    },
    [activeThread.kind, conversationUserId, isWorkshopStaff, latestCreatedAt, thread]
  );

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setError("");
    const load = workshopInbox
      ? loadConversations()
      : loadMessages("replace");
    void load
      .catch((err: unknown) => {
        if (!cancelled) setError(err instanceof Error ? err.message : "Kunne ikke hente beskeder");
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
    // Reload the selected thread or conversation from scratch.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [thread, conversationUserId, workshopInbox]);

  useEffect(() => {
    const timer = window.setInterval(() => {
      if (document.visibilityState !== "visible") return;
      if (workshopInbox) {
        void loadConversations().catch(() => undefined);
        return;
      }
      void loadMessages("append").catch(() => undefined);
    }, 2500);
    return () => window.clearInterval(timer);
  }, [loadConversations, loadMessages, workshopInbox]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages.length, thread, conversationUserId]);

  useEffect(() => {
    return () => {
      if (previewUrl) URL.revokeObjectURL(previewUrl);
    };
  }, [previewUrl]);

  const handleImage = async (file: File | undefined) => {
    if (!file) return;
    const compressed = await compressImage(file);
    setImage(compressed);
    setPreviewUrl((current) => {
      if (current) URL.revokeObjectURL(current);
      return URL.createObjectURL(compressed);
    });
  };

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();
    if (!chatEnabled || sending || workshopInbox) return;
    if (!body.trim() && !image) return;

    setSending(true);
    setError("");
    try {
      const formData = new FormData();
      formData.set("thread", thread);
      formData.set("body", body.trim());
      if (image) formData.set("image", image);
      if (activeThread.kind === "workshop" && isWorkshopStaff && conversationUserId) {
        formData.set("userId", conversationUserId);
      }

      const res = await fetch("/api/chat/messages", {
        method: "POST",
        credentials: "include",
        body: formData,
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error ?? "Kunne ikke sende beskeden");
        return;
      }

      setBody("");
      setImage(null);
      setPreviewUrl((current) => {
        if (current) URL.revokeObjectURL(current);
        return null;
      });
      if (fileRef.current) fileRef.current.value = "";
      if (data.message) {
        setMessages((current) =>
          current.some((message) => message.id === data.message.id)
            ? current
            : [...current, data.message as ChatMessage]
        );
      }
    } finally {
      setSending(false);
    }
  };

  return (
    <div className="flex h-[calc(100dvh-4.25rem)] flex-col bg-stone-50">
      <div className="border-b border-stone-200 bg-white px-4 py-3">
        <div className="mx-auto flex max-w-2xl flex-col gap-3">
          <div>
            <h1 className="text-xl font-bold text-stone-900">Chat</h1>
            <p className="text-sm text-stone-500">
              {activeThread.kind === "workshop"
                ? isWorkshopStaff
                  ? "Beskeder mellem brugerne og værkstedet"
                  : "Skriv direkte til værkstedet"
                : "Fælles tråde for alle brugere"}
            </p>
          </div>
          <div className="grid grid-cols-2 gap-2">
            {threads.map((item) => (
              <button
                key={item.slug}
                type="button"
                onClick={() => {
                  setThread(item.slug);
                  const nextUserId =
                    item.kind === "workshop" && isWorkshopStaff ? conversationUserId : null;
                  if (item.kind !== "workshop") setConversationUserId(null);
                  syncUrl(item.slug, item.kind === "workshop" ? nextUserId : null);
                }}
                className={`rounded-xl px-3 py-2 text-sm font-medium ${
                  item.slug === activeThread.slug
                    ? "bg-brand text-white"
                    : "bg-stone-100 text-stone-700"
                } ${item.kind === "workshop" ? "col-span-2" : ""}`}
              >
                {item.name}
              </button>
            ))}
          </div>
          {activeThread.kind === "workshop" && isWorkshopStaff && conversationUserId && (
            <button
              type="button"
              onClick={() => {
                setConversationUserId(null);
                syncUrl(thread, null);
              }}
              className="self-start text-sm text-stone-500"
            >
              Tilbage til samtaler
              {selectedConversation ? ` · ${selectedConversation.name}` : ""}
            </button>
          )}
        </div>
      </div>

      <div className="mx-auto flex w-full max-w-2xl flex-1 flex-col overflow-hidden">
        <div className="flex-1 space-y-3 overflow-y-auto px-4 py-4">
          {loading && <p className="text-sm text-stone-500">Henter beskeder…</p>}
          {error && <p className="text-sm text-red-700">{error}</p>}
          {workshopInbox && !loading && conversations.length === 0 && (
            <p className="text-sm text-stone-500">Ingen beskeder til værkstedet endnu.</p>
          )}
          {workshopInbox &&
            conversations.map((conversation) => (
              <button
                key={conversation.userId}
                type="button"
                onClick={() => {
                  setConversationUserId(conversation.userId);
                  syncUrl(thread, conversation.userId);
                }}
                className="block w-full rounded-2xl bg-white px-4 py-3 text-left shadow-sm"
              >
                <div className="flex items-center justify-between gap-3">
                  <p className="font-medium text-stone-900">{conversation.name}</p>
                  <p className="text-[11px] text-stone-400">{formatTime(conversation.lastAt)}</p>
                </div>
                <p className="mt-1 truncate text-sm text-stone-500">{conversation.preview}</p>
              </button>
            ))}
          {!workshopInbox && !loading && messages.length === 0 && (
            <p className="text-sm text-stone-500">Ingen beskeder endnu. Skriv den første.</p>
          )}
          {!workshopInbox &&
            messages.map((message) => {
              const mine = message.user.id === currentUserId;
              return (
                <div key={message.id} className={`flex ${mine ? "justify-end" : "justify-start"}`}>
                  <div
                    className={`max-w-[85%] rounded-2xl px-3 py-2 shadow-sm ${
                      mine ? "bg-brand text-white" : "bg-white text-stone-900"
                    }`}
                  >
                    <p className={`text-xs font-medium ${mine ? "text-white/80" : "text-stone-500"}`}>
                      {mine ? currentUserName : message.user.name}
                    </p>
                    {message.body && <p className="mt-1 whitespace-pre-wrap text-sm">{message.body}</p>}
                    {message.imageUrl && (
                      <button
                        type="button"
                        onClick={() =>
                          setLightbox({
                            src: message.imageUrl!,
                            alt: `Billede fra ${message.user.name}`,
                          })
                        }
                        className="mt-2 block overflow-hidden rounded-xl"
                      >
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img
                          src={message.imageUrl}
                          alt={`Billede fra ${message.user.name}`}
                          className="max-h-56 w-full object-cover"
                        />
                      </button>
                    )}
                    <p className={`mt-1 text-[11px] ${mine ? "text-white/70" : "text-stone-400"}`}>
                      {formatTime(message.createdAt)}
                    </p>
                  </div>
                </div>
              );
            })}
          <div ref={bottomRef} />
        </div>

        {!workshopInbox && (
          <form onSubmit={handleSubmit} className="border-t border-stone-200 bg-white px-4 py-3">
            {!chatEnabled && (
              <p className="mb-2 text-sm text-stone-500">Chat er slået fra for brugerne.</p>
            )}
            {previewUrl && (
              <div className="mb-2 flex items-center gap-3">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={previewUrl} alt="Valgt billede" className="h-16 w-16 rounded-lg object-cover" />
                <button
                  type="button"
                  onClick={() => {
                    setImage(null);
                    setPreviewUrl((current) => {
                      if (current) URL.revokeObjectURL(current);
                      return null;
                    });
                    if (fileRef.current) fileRef.current.value = "";
                  }}
                  className="text-sm text-stone-500"
                >
                  Fjern billede
                </button>
              </div>
            )}
            {error && <p className="mb-2 text-sm text-red-700">{error}</p>}
            <div className="flex items-end gap-2">
              <input
                ref={fileRef}
                type="file"
                accept="image/*"
                className="hidden"
                onChange={(event) => {
                  void handleImage(event.target.files?.[0]);
                }}
              />
              <button
                type="button"
                disabled={!chatEnabled || sending}
                onClick={() => fileRef.current?.click()}
                className="flex h-11 w-11 items-center justify-center rounded-xl border border-stone-200 text-stone-600 disabled:opacity-50"
                aria-label="Indsæt billede"
              >
                <ImagePlus className="h-5 w-5" />
              </button>
              <textarea
                value={body}
                onChange={(event) => setBody(event.target.value)}
                disabled={!chatEnabled || sending}
                rows={1}
                placeholder={`Skriv som ${currentUserName}`}
                className="max-h-28 min-h-11 flex-1 resize-none rounded-xl border border-stone-200 px-3 py-2.5 text-sm"
              />
              <button
                type="submit"
                disabled={!chatEnabled || sending || (!body.trim() && !image)}
                className="flex h-11 w-11 items-center justify-center rounded-xl bg-brand text-white disabled:opacity-50"
                aria-label="Send"
              >
                <Send className="h-5 w-5" />
              </button>
            </div>
          </form>
        )}
      </div>

      {lightbox && (
        <ChatImageLightbox src={lightbox.src} alt={lightbox.alt} onClose={() => setLightbox(null)} />
      )}
    </div>
  );
}
