/**
 * Diagnose login issues for a user email.
 * Usage: npx tsx scripts/diagnose-login.ts nikolaj@idevaerket.dk [password-to-test]
 */
import "dotenv/config";
import bcrypt from "bcryptjs";
import { neonConfig } from "@neondatabase/serverless";
import { PrismaNeon } from "@prisma/adapter-neon";
import { PrismaClient } from "../src/generated/prisma/client";

neonConfig.webSocketConstructor = require("ws");

const emailArg = process.argv[2];
const passwordArg = process.argv[3];

if (!emailArg) {
  console.error("Usage: npx tsx scripts/diagnose-login.ts <email> [password]");
  process.exit(1);
}

async function main() {
  const db = new PrismaClient({
    adapter: new PrismaNeon({ connectionString: process.env.DATABASE_URL! }),
  });

  try {
    const user = await db.user.findFirst({
      where: { email: { equals: emailArg.trim(), mode: "insensitive" } },
      select: {
        id: true,
        email: true,
        name: true,
        passwordHash: true,
        isAdmin: true,
        createdAt: true,
      },
    });

    if (!user) {
      console.log("RESULT: Bruger IKKE fundet i databasen");
      const similar = await db.user.findMany({
        where: { email: { contains: "nikolaj", mode: "insensitive" } },
        select: { email: true, name: true },
        take: 5,
      });
      if (similar.length > 0) {
        console.log("Lignende brugere:", similar);
      }
      return;
    }

    console.log("RESULT: Bruger fundet");
    console.log({
      id: user.id,
      email: user.email,
      name: user.name,
      isAdmin: user.isAdmin,
      hasPassword: Boolean(user.passwordHash),
      passwordHashPrefix: user.passwordHash?.slice(0, 7) ?? null,
      createdAt: user.createdAt.toISOString(),
    });

    if (!user.passwordHash) {
      console.log("PROBLEM: Ingen passwordHash — brugeren kan ikke logge ind med adgangskode");
      return;
    }

    if (passwordArg) {
      const valid = await bcrypt.compare(passwordArg, user.passwordHash);
      console.log(valid ? "PASSWORD: Matcher ✓" : "PASSWORD: Matcher IKKE ✗");
    } else {
      console.log("Tip: Tilføj adgangskode som andet argument for at teste match");
    }
  } finally {
    await db.$disconnect();
  }
}

main().catch((err) => {
  console.error("FEJL:", err.message);
  process.exit(1);
});
