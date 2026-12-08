/**
 * Reset a user's password (e.g. if login fails).
 *
 * Usage:
 *   npx tsx scripts/reset-user-password.ts nikolaj@idevaerket.dk "NewPassword123"
 */
import "dotenv/config";
import bcrypt from "bcryptjs";
import { neonConfig } from "@neondatabase/serverless";
import { PrismaNeon } from "@prisma/adapter-neon";
import { PrismaClient } from "../src/generated/prisma/client";

neonConfig.webSocketConstructor = require("ws");

const [emailArg, passwordArg] = process.argv.slice(2);

if (!emailArg || !passwordArg) {
  console.error("Usage: npx tsx scripts/reset-user-password.ts <email> <new-password>");
  process.exit(1);
}

if (!process.env.DATABASE_URL) {
  console.error("DATABASE_URL is not set");
  process.exit(1);
}

async function main() {
  const db = new PrismaClient({
    adapter: new PrismaNeon({ connectionString: process.env.DATABASE_URL! }),
  });

  try {
    const user = await db.user.findFirst({
      where: { email: { equals: emailArg.trim(), mode: "insensitive" } },
      select: { id: true, email: true, name: true },
    });

    const passwordHash = await bcrypt.hash(passwordArg, 12);

    const { isAdminEmail } = await import("../src/lib/admin-access");

    if (!user) {
      if (!isAdminEmail(emailArg)) {
        console.error(`Ingen bruger fundet med email: ${emailArg}`);
        process.exit(1);
      }
      const created = await db.user.create({
        data: {
          email: emailArg.trim().toLowerCase(),
          name: "Administrator",
          passwordHash,
          isAdmin: true,
        },
        select: { email: true, name: true },
      });
      console.log(`Admin-bruger oprettet med adgangskode: ${created.email}`);
      return;
    }

    await db.user.update({
      where: { id: user.id },
      data: {
        passwordHash,
        ...(isAdminEmail(user.email) ? { isAdmin: true } : {}),
      },
    });

    console.log(`Adgangskode opdateret for ${user.email} (${user.name})`);
  } finally {
    await db.$disconnect();
  }
}

main();
