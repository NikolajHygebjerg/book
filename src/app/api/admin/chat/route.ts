import { NextResponse } from "next/server";
import { z } from "zod";
import { requireAdminSession } from "@/lib/admin";
import { db } from "@/lib/db";
import { getChatSettings } from "@/lib/chat";

export const runtime = "nodejs";

const updateSchema = z.object({
  chatEnabled: z.boolean(),
});

export async function GET() {
  const session = await requireAdminSession();
  if (!session) {
    return NextResponse.json({ error: "Ingen adgang" }, { status: 403 });
  }

  const settings = await getChatSettings();
  return NextResponse.json(settings);
}

export async function PATCH(request: Request) {
  const session = await requireAdminSession();
  if (!session) {
    return NextResponse.json({ error: "Ingen adgang" }, { status: 403 });
  }

  try {
    const parsed = updateSchema.safeParse(await request.json());
    if (!parsed.success) {
      return NextResponse.json({ error: "Ugyldige data" }, { status: 400 });
    }

    const settings = await db.appSettings.upsert({
      where: { id: "default" },
      create: { id: "default", chatEnabled: parsed.data.chatEnabled },
      update: { chatEnabled: parsed.data.chatEnabled },
    });

    return NextResponse.json({ chatEnabled: settings.chatEnabled });
  } catch {
    return NextResponse.json({ error: "Kunne ikke gemme chat-indstilling" }, { status: 500 });
  }
}
