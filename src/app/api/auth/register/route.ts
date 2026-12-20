import { NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { z } from "zod";
import { isAdminEmail } from "@/lib/admin-access";
import { db } from "@/lib/db";

const registerSchema = z.object({
  name: z.string().trim().min(2, "Navn skal være mindst 2 tegn"),
  email: z.string().trim().email("Ugyldig email"),
  phone: z
    .string()
    .trim()
    .optional()
    .transform((value) => (value ? value : undefined)),
  password: z.string().min(6, "Adgangskode skal være mindst 6 tegn"),
  hasTakenCourse: z.literal(true, {
    error: "Du skal bekræfte, at du har taget et kursus",
  }),
  acceptsMembership: z.literal(true, {
    error: "Du skal acceptere medlemsvilkårene for at oprette en bruger",
  }),
});

export const runtime = "nodejs";

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const parsed = registerSchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Ugyldige data" },
        { status: 400 }
      );
    }

    const { name, email, phone, password } = parsed.data;
    const normalizedEmail = email.toLowerCase();

    const existing = await db.user.findUnique({
      where: { email: normalizedEmail },
    });

    if (existing) {
      return NextResponse.json(
        { error: "Der findes allerede en bruger med denne email" },
        { status: 409 }
      );
    }

    const passwordHash = await bcrypt.hash(password, 12);
    const now = new Date();

    const user = await db.user.create({
      data: {
        name,
        email: normalizedEmail,
        phone: phone || null,
        passwordHash,
        isAdmin: isAdminEmail(normalizedEmail),
        membershipAcceptedAt: now,
        courseRequirementConfirmedAt: now,
      },
      select: {
        id: true,
        name: true,
        email: true,
      },
    });

    return NextResponse.json({ user }, { status: 201 });
  } catch (error) {
    console.error("Register failed:", error);
    return NextResponse.json(
      { error: "Noget gik galt. Prøv igen." },
      { status: 500 }
    );
  }
}
