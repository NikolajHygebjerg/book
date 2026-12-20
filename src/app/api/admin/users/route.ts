import { NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { z } from "zod";
import { requireAdminSession } from "@/lib/admin";
import { isAdminEmail } from "@/lib/admin-access";
import { db } from "@/lib/db";
import { listAdminUsers, parseActivityFilter } from "@/lib/admin-users";

const updateSchema = z.object({
  userId: z.string().min(1),
  isAdmin: z.boolean(),
});

const createSchema = z.object({
  name: z.string().trim().min(2, "Navn skal være mindst 2 tegn"),
  email: z.string().trim().email("Ugyldig email"),
  password: z.string().min(6, "Adgangskode skal være mindst 6 tegn"),
  phone: z.string().trim().optional(),
  isAdmin: z.boolean().optional(),
});

export async function GET(request: Request) {
  const session = await requireAdminSession();
  if (!session) {
    return NextResponse.json({ error: "Ingen adgang" }, { status: 403 });
  }

  const { searchParams } = new URL(request.url);
  const users = await listAdminUsers({
    filter: parseActivityFilter(searchParams.get("status")),
    query: searchParams.get("q") ?? undefined,
  });

  return NextResponse.json({ users });
}

export async function POST(request: Request) {
  const session = await requireAdminSession();
  if (!session) {
    return NextResponse.json({ error: "Ingen adgang" }, { status: 403 });
  }

  try {
    const body = await request.json();
    const parsed = createSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Ugyldige data" },
        { status: 400 }
      );
    }

    const email = parsed.data.email.toLowerCase();
    const existing = await db.user.findUnique({ where: { email } });
    if (existing) {
      return NextResponse.json(
        { error: "Der findes allerede en bruger med denne email" },
        { status: 409 }
      );
    }

    const now = new Date();
    const user = await db.user.create({
      data: {
        name: parsed.data.name,
        email,
        phone: parsed.data.phone || null,
        passwordHash: await bcrypt.hash(parsed.data.password, 12),
        isAdmin: Boolean(parsed.data.isAdmin) || isAdminEmail(email),
        membershipAcceptedAt: now,
        courseRequirementConfirmedAt: now,
        welcomeSeenAt: now,
      },
      select: {
        id: true,
        name: true,
        email: true,
        isAdmin: true,
      },
    });

    return NextResponse.json({ user }, { status: 201 });
  } catch {
    return NextResponse.json({ error: "Kunne ikke oprette bruger" }, { status: 500 });
  }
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

export async function DELETE(request: Request) {
  const session = await requireAdminSession();
  if (!session) {
    return NextResponse.json({ error: "Ingen adgang" }, { status: 403 });
  }

  const { searchParams } = new URL(request.url);
  const userId = searchParams.get("id");
  if (!userId) {
    return NextResponse.json({ error: "id påkrævet" }, { status: 400 });
  }

  if (userId === session.user.id) {
    return NextResponse.json({ error: "Du kan ikke slette din egen bruger" }, { status: 400 });
  }

  const targetUser = await db.user.findUnique({
    where: { id: userId },
    select: { id: true, isAdmin: true, email: true },
  });

  if (!targetUser) {
    return NextResponse.json({ error: "Bruger ikke fundet" }, { status: 404 });
  }

  if (targetUser.isAdmin || isAdminEmail(targetUser.email)) {
    const adminCount = await db.user.count({ where: { isAdmin: true } });
    if (adminCount <= 1) {
      return NextResponse.json(
        { error: "Du kan ikke slette den eneste administrator" },
        { status: 400 }
      );
    }
  }

  await db.user.delete({ where: { id: userId } });
  return NextResponse.json({ ok: true });
}
