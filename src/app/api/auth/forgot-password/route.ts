import { NextResponse } from "next/server";
import { z } from "zod";
import { isAdminEmail } from "@/lib/admin-access";
import { db } from "@/lib/db";
import { buildPasswordResetEmail, sendEmail } from "@/lib/email";
import { issuePasswordResetToken } from "@/lib/password-reset";

const schema = z.object({
  email: z.string().email("Ugyldig email"),
});

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const parsed = schema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Ugyldig email" },
        { status: 400 }
      );
    }

    const email = parsed.data.email.trim().toLowerCase();

    let user = await db.user.findFirst({
      where: { email: { equals: email, mode: "insensitive" } },
      select: { id: true, email: true, passwordHash: true },
    });

    // Hoved-admin kan mangle konto eller adgangskode i prod — opret/sæt adgangskode via reset-link.
    if (!user && isAdminEmail(email)) {
      user = await db.user.create({
        data: {
          email,
          name: "Administrator",
          isAdmin: true,
        },
        select: { id: true, email: true, passwordHash: true },
      });
    }

    if (user) {
      const token = await issuePasswordResetToken(user.id);
      const baseUrl = process.env.NEXTAUTH_URL ?? "http://localhost:3000";
      const resetUrl = `${baseUrl}/nulstil-adgangskode?token=${token}`;
      const content = buildPasswordResetEmail(resetUrl);

      await sendEmail({
        to: user.email,
        ...content,
      });
    }

    return NextResponse.json({
      message:
        "Hvis der findes en konto med den email, har vi sendt et link til nulstilling.",
    });
  } catch (error) {
    console.error("forgot-password", error);
    return NextResponse.json(
      { error: "Kunne ikke sende nulstillings-email. Prøv igen senere." },
      { status: 500 }
    );
  }
}
