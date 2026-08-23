import { NextResponse } from "next/server";
import { z } from "zod";
import { requireAdminSession } from "@/lib/admin";
import { db } from "@/lib/db";

const searchSchema = z.object({
  q: z.string().trim().min(2).max(200),
});

const updateSchema = z.object({
  userId: z.string().min(1),
  isAdmin: z.boolean(),
});

export async function GET(request: Request) {
  const session = await requireAdminSession();
  if (!session) {
    return NextResponse.json({ error: "Ingen adgang" }, { status: 403 });
  }

  const { searchParams } = new URL(request.url);
  const parsed = searchSchema.safeParse({ q: searchParams.get("q") ?? "" });
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Angiv mindst 2 tegn i søgningen (q)" },
      { status: 400 }
    );
  }

  const query = parsed.data.q.toLowerCase();

  const users = await db.user.findMany({
    where: {
      email: { contains: query, mode: "insensitive" },
    },
    select: {
      id: true,
      email: true,
      name: true,
      isAdmin: true,
      createdAt: true,
    },
    orderBy: { email: "asc" },
    take: 20,
  });

  return NextResponse.json({
    users: users.map((user) => ({
      id: user.id,
      email: user.email,
      name: user.name,
      isAdmin: user.isAdmin,
      createdAt: user.createdAt.toISOString(),
    })),
  });
}

export async function PATCH(request: Request) {
  const session = await requireAdminSession();
  if (!session) {
    return NextResponse.json({ error: "Ingen adgang" }, { status: 403 });
  }

  try {
    const body = await request.json();
    const parsed = updateSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Ugyldige data" },
        { status: 400 }
      );
    }

    const { userId, isAdmin } = parsed.data;

    const targetUser = await db.user.findUnique({
      where: { id: userId },
      select: { id: true, isAdmin: true },
    });

    if (!targetUser) {
      return NextResponse.json({ error: "Bruger ikke fundet" }, { status: 404 });
    }

    if (!isAdmin && targetUser.isAdmin) {
      const adminCount = await db.user.count({ where: { isAdmin: true } });
      if (adminCount <= 1) {
        return NextResponse.json(
          { error: "Du kan ikke fjerne den eneste administrator" },
          { status: 400 }
        );
      }
    }

    if (userId === session.user.id && !isAdmin) {
      return NextResponse.json(
        { error: "Du kan ikke fjerne din egen admin-adgang" },
        { status: 400 }
      );
    }

    const user = await db.user.update({
      where: { id: userId },
      data: { isAdmin },
      select: {
        id: true,
        email: true,
        name: true,
        isAdmin: true,
        createdAt: true,
      },
    });

    return NextResponse.json({
      id: user.id,
      email: user.email,
      name: user.name,
      isAdmin: user.isAdmin,
      createdAt: user.createdAt.toISOString(),
    });
  } catch {
    return NextResponse.json({ error: "Bruger ikke fundet" }, { status: 404 });
  }
}
