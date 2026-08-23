import { NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { z } from "zod";
import { db } from "@/lib/db";
import {
  consumePasswordResetToken,
  validatePasswordResetToken,
} from "@/lib/password-reset";

const schema = z.object({
  token: z.string().min(1, "Token mangler"),
  password: z.string().min(6, "Adgangskode skal være mindst 6 tegn"),
});

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const parsed = schema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Ugyldige data" },
        { status: 400 }
      );
    }

    const { token, password } = parsed.data;
    const valid = await validatePasswordResetToken(token);

    if (!valid) {
      return NextResponse.json(
        { error: "Linket er ugyldigt eller udløbet. Anmod om et nyt." },
        { status: 400 }
      );
    }

    const passwordHash = await bcrypt.hash(password, 12);

    await db.user.update({
      where: { id: valid.userId },
      data: { passwordHash },
    });

    await consumePasswordResetToken(token);

    return NextResponse.json({ message: "Adgangskode opdateret. Du kan nu logge ind." });
  } catch (error) {
    console.error("reset-password", error);
    return NextResponse.json(
      { error: "Kunne ikke nulstille adgangskode. Prøv igen." },
      { status: 500 }
    );
  }
}
