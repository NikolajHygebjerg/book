/**
 * Giv en bruger aktivt KAMPAGNE (ansat) abonnement med ubegrænset timer i booking-appen.
 *
 * Usage:
 *   DATABASE_URL="$DATABASE_URL_UNPOOLED" npx tsx scripts/grant-employee-subscription.ts user@firma.dk
 */
import "dotenv/config";
import { neonConfig } from "@neondatabase/serverless";
import { PrismaNeon } from "@prisma/adapter-neon";
import { PrismaClient, SubscriptionStatus } from "../src/generated/prisma/client";
import { PROMO_PLAN } from "../src/lib/promo-subscription";

neonConfig.webSocketConstructor = require("ws");

const [emailArg, nameArg] = process.argv.slice(2);

if (!emailArg) {
  console.error(
    "Usage: npx tsx scripts/grant-employee-subscription.ts <email> [fulde navn]"
  );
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

  const email = emailArg.trim().toLowerCase();
  let user = await db.user.findFirst({
    where: { email: { equals: email, mode: "insensitive" } },
    select: { id: true, email: true, name: true },
  });

  if (!user) {
    const name = nameArg?.trim() || email.split("@")[0] || "Bruger";
    user = await db.user.create({
      data: { email, name },
      select: { id: true, email: true, name: true },
    });
    console.log(
      `Bruger oprettet (${user.email}). Brug «Glemt adgangskode» på book.begejstring.dk for at sætte login.`
    );
  }

  await db.subscription.updateMany({
    where: { userId: user.id, status: SubscriptionStatus.ACTIVE },
    data: { status: SubscriptionStatus.CANCELLED, cancelAtPeriodEnd: false },
  });

  const periodEnd = new Date();
  periodEnd.setMonth(periodEnd.getMonth() + 1);

  await db.subscription.create({
    data: {
      userId: user.id,
      plan: PROMO_PLAN,
      status: SubscriptionStatus.ACTIVE,
      currentPeriodStart: new Date(),
      currentPeriodEnd: periodEnd,
    },
  });

  console.log(`KAMPAGNE (ubegrænset) aktiveret for ${user.email} (${user.name})`);
  await db.$disconnect();
}

main();