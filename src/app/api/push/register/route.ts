import { NextResponse } from "next/server";
import { z } from "zod";
import { auth } from "@/lib/auth";
import { db } from "@/lib/db";
import { resolveSessionUserId } from "@/lib/session-user";

export const runtime = "nodejs";

const registerSchema = z.object({
  token: z.string().trim().min(8).max(4096),
  platform: z.enum(["ios", "android"]),
});

const unregisterSchema = z.object({
  token: z.string().trim().min(8).max(4096),
});

export async function POST(request: Request) {
  const session = await auth();
  if (!session) {
    return NextResponse.json({ error: "Du skal være logget ind" }, { status: 401 });
  }

  const userId = await resolveSessionUserId(session);
  if (!userId) {
    return NextResponse.json({ error: "Du skal være logget ind" }, { status: 401 });
  }

  try {
    const parsed = registerSchema.safeParse(await request.json());
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Ugyldige data" },
        { status: 400 }
      );
    }

    const platform = parsed.data.platform === "ios" ? "IOS" : "ANDROID";
    const token =
      platform === "IOS"
        ? parsed.data.token.replace(/[<>\s]/g, "").toLowerCase()
        : parsed.data.token.trim();
    await db.pushDevice.upsert({
      where: { token },
      create: {
        userId,
        token,
        platform,
      },
      update: {
        userId,
        platform,
      },
    });
    console.info("Push device registered", { platform, tokenLength: token.length });

    return NextResponse.json({ success: true });
  } catch {
    return NextResponse.json({ error: "Kunne ikke gemme push-enhed" }, { status: 500 });
  }
}

export async function DELETE(request: Request) {
  const session = await auth();
  if (!session) {
    return NextResponse.json({ error: "Du skal være logget ind" }, { status: 401 });
  }

  const userId = await resolveSessionUserId(session);
  if (!userId) {
    return NextResponse.json({ error: "Du skal være logget ind" }, { status: 401 });
  }

  try {
    const parsed = unregisterSchema.safeParse(await request.json());
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Ugyldige data" },
        { status: 400 }
      );
    }

    const rawToken = parsed.data.token;
    const normalizedIosToken = rawToken.replace(/[<>\s]/g, "").toLowerCase();
    await db.pushDevice.deleteMany({
      where: {
        userId,
        token: { in: [...new Set([rawToken, rawToken.trim(), normalizedIosToken])] },
      },
    });

    return NextResponse.json({ success: true });
  } catch {
    return NextResponse.json({ error: "Kunne ikke fjerne push-enhed" }, { status: 500 });
  }
}
