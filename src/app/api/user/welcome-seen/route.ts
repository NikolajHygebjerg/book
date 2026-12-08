import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { db } from "@/lib/db";

export async function POST() {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Du skal være logget ind" }, { status: 401 });
  }

  await db.user.update({
    where: { id: session.user.id },
    data: { welcomeSeenAt: new Date() },
  });

  return NextResponse.json({ ok: true });
}