import "dotenv/config";
import { neonConfig } from "@neondatabase/serverless";
import { PrismaNeon } from "@prisma/adapter-neon";
import { PrismaClient } from "../src/generated/prisma/client";
import { getPromoPlanMonthlyLimitHours } from "../src/lib/promo-subscription";
import { getAvailableSubscriptionHours } from "../src/lib/subscription";

neonConfig.webSocketConstructor = require("ws");

async function main() {
  const db = new PrismaClient({
    adapter: new PrismaNeon({ connectionString: process.env.DATABASE_URL! }),
  });

  const plan = await db.subscriptionPlanConfig.findUnique({ where: { plan: "KAMPAGNE" } });
  const admin = await db.user.findFirst({
    where: { email: { equals: "nikolaj@idevaerket.dk", mode: "insensitive" } },
    include: {
      subscriptions: { where: { status: "ACTIVE" }, orderBy: { createdAt: "desc" } },
    },
  });

  let available: number | string = "n/a";
  let promoLimit: number | string = "n/a";
  if (admin) {
    available = await getAvailableSubscriptionHours(admin.id);
    promoLimit = await getPromoPlanMonthlyLimitHours();
  }

  console.log(
    JSON.stringify(
      {
        kampagneConfig: plan,
        activeSub: admin?.subscriptions[0] ?? null,
        promoLimitHours: promoLimit === Infinity ? "unlimited" : promoLimit,
        availableHours: available === Infinity ? "unlimited" : available,
      },
      null,
      2
    )
  );

  await db.$disconnect();
}

main();